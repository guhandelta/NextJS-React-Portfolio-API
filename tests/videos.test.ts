import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { createTestContext, type TestContext } from './helpers/test-env';

const SAMPLE_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <entry>
    <yt:videoId>vidFullstack1</yt:videoId>
    <title>React &amp; FastAPI &#x26A1; Guide &#33; &apos;Quotes&apos; &lt;tag&gt; &quot;ok&quot;</title>
    <published>2026-11-01T00:00:00+00:00</published>
    <media:description>Building a TypeScript React UI with Python FastAPI</media:description>
    <media:statistics views="1234"/>
  </entry>
  <entry>
    <yt:videoId>vidUiOnly</yt:videoId>
    <title>CSS Layout Tricks</title>
    <published>2026-10-15T00:00:00+00:00</published>
    <media:description>Modern CSS grid and component design</media:description>
  </entry>
  <entry>
    <yt:videoId>vidPyOnly</yt:videoId>
    <title>Python Async Deep Dive</title>
    <published>2026-10-01T00:00:00+00:00</published>
    <media:description>Using pytest and pydantic</media:description>
    <media:statistics views="42"/>
  </entry>
  <entry>
    <yt:videoId>vidGeneral</yt:videoId>
    <title>Career Advice for Engineers</title>
    <published>2026-09-01T00:00:00+00:00</published>
    <media:description>Lessons learned over 10 years</media:description>
  </entry>
  <entry>
    <title>Malformed entry missing videoId</title>
  </entry>
</feed>`;

describe('Videos API integration (/api/v1/videos)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    await ctx.env.CACHE.delete('youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g');
    await ctx.env.CACHE.delete('youtube:channel_id:@guhandelta');
  });

  it('parses RSS, decodes entities, classifies tracks, filters by ?tag=, clamps ?limit=, and caches in KV', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));

    // Cold fetch
    const res1 = await app.fetch(new Request('http://localhost/api/v1/videos'), ctx.env);
    expect(res1.status).toBe(200);
    const body1 = (await res1.json()) as {
      cached: boolean;
      count: number;
      videos: { videoId: string; title: string; views: number | null; tags: string[] }[];
    };
    expect(body1.cached).toBe(false);
    expect(body1.count).toBe(4);
    expect(body1.videos[0].title).toBe(`React & FastAPI ⚡ Guide ! 'Quotes' <tag> "ok"`);
    expect(body1.videos[0].views).toBe(1234);
    expect(body1.videos[0].tags).toEqual(['ui', 'python', 'fullstack']);
    expect(body1.videos[1].views).toBeNull();
    expect(body1.videos[1].tags).toEqual(['ui']);
    expect(body1.videos[2].tags).toEqual(['python']);
    expect(body1.videos[3].tags).toEqual(['general']);

    // Warm KV cache hit + ?tag=python + ?limit=1
    const res2 = await app.fetch(
      new Request('http://localhost/api/v1/videos?tag=python&limit=1'),
      ctx.env
    );
    const body2 = (await res2.json()) as { cached: boolean; count: number; videos: { videoId: string }[] };
    expect(body2.cached).toBe(true);
    expect(body2.count).toBe(1);
    expect(body2.videos[0].videoId).toBe('vidFullstack1');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Invalid/edge limits clamp properly
    const rZero = await app.fetch(new Request('http://localhost/api/v1/videos?limit=0'), ctx.env);
    expect(((await rZero.json()) as { count: number }).count).toBe(1);
    const rNaN = await app.fetch(new Request('http://localhost/api/v1/videos?limit=abc'), ctx.env);
    expect(((await rNaN.json()) as { count: number }).count).toBe(4);

    // Featured returns max 3
    const featRes = await app.fetch(new Request('http://localhost/api/v1/videos/featured'), ctx.env);
    const feat = (await featRes.json()) as { cached: boolean; videos: unknown[] };
    expect(feat.cached).toBe(true);
    expect(feat.videos).toHaveLength(3);
  });

  it('recovers from corrupt KV JSON, KV errors, and RSS failures gracefully', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Corrupt JSON in KV -> refetches cleanly
    await ctx.env.CACHE.put('youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g', '{not-json');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));
    const rCorrupt = await app.fetch(new Request('http://localhost/api/v1/videos'), ctx.env);
    expect(((await rCorrupt.json()) as { count: number }).count).toBe(4);

    // Broken KV get/put does not crash the endpoint
    const brokenKvEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          throw new Error('KV read limit');
        },
        async put() {
          throw 'KV write limit';
        },
      } as unknown as KVNamespace,
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));
    const rBrokenKv = await app.fetch(new Request('http://localhost/api/v1/videos'), brokenKvEnv);
    expect(rBrokenKv.status).toBe(200);
    expect(((await rBrokenKv.json()) as { count: number }).count).toBe(4);
    expect(warnSpy).toHaveBeenCalled();

    // RSS 503 -> Innertube browse JSON fallback (covers lockupViewModel & videoRenderer variants)
    await ctx.env.CACHE.delete('youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g');
    const innertubePayload = {
      contents: {
        items: [
          null,
          'primitive',
          {
            contentId: 'abc12345678',
            metadata: {
              lockupMetadataViewModel: {
                title: { content: '  React   to   FastAPI  ' },
                metadata: {
                  contentMetadataViewModel: {
                    metadataRows: [
                      {
                        metadataParts: [
                          { text: { content: '10 views' } },
                          { text: { content: '2 hours ago' } },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
          // Duplicate lockup contentId skipped
          {
            contentId: 'abc12345678',
            metadata: { lockupMetadataViewModel: { title: { content: 'Dup' } } },
          },
          // Lockup with empty title and single-part metadata skipped
          {
            contentId: 'empty123456',
            metadata: { lockupMetadataViewModel: {} },
          },
          // Lockup with single-part metadata and no rows
          {
            contentId: 'single12345',
            metadata: {
              lockupMetadataViewModel: {
                title: { content: 'Single Metadata Video' },
                metadata: {
                  contentMetadataViewModel: {
                    metadataRows: [{ metadataParts: [{ text: { content: '1 day ago' } }] }],
                  },
                },
              },
            },
          },
          {
            contentId: 'norows12345',
            metadata: { lockupMetadataViewModel: { title: { content: 'No Rows Video' } } },
          },
          // Legacy videoRenderer (runs title)
          {
            videoRenderer: {
              videoId: 'vrRuns12345',
              title: { runs: [{ text: 'Legacy Runs Title' }] },
              publishedTimeText: { simpleText: '3 days ago' },
            },
          },
          // Duplicate videoRenderer skipped
          {
            videoRenderer: {
              videoId: 'vrRuns12345',
              title: { simpleText: 'Duplicate VR' },
            },
          },
          // Legacy videoRenderer (simpleText title, no publishedTimeText)
          {
            videoRenderer: {
              videoId: 'vrSimple123',
              title: { simpleText: 'Simple Text Video' },
            },
          },
          // Empty title videoRenderer skipped
          {
            videoRenderer: {
              videoId: 'vrEmpty1234',
              title: {},
            },
          },
        ],
      },
    };
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('err', { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(innertubePayload), { status: 200 }));
    const rFallback = await app.fetch(new Request('http://localhost/api/v1/videos'), ctx.env);
    const bodyFallback = (await rFallback.json()) as {
      count: number;
      videos: Array<{ videoId: string; title: string; publishedAt: string }>;
    };
    expect(bodyFallback.count).toBe(5);
    expect(bodyFallback.videos[0].title).toBe('React to FastAPI');
    expect(bodyFallback.videos[0].publishedAt).toBe('2 hours ago');
    expect(bodyFallback.videos[1].publishedAt).toBe('1 day ago');
    expect(bodyFallback.videos[2].publishedAt).toBe('');
    expect(bodyFallback.videos[3].title).toBe('Legacy Runs Title');
    expect(bodyFallback.videos[4].title).toBe('Simple Text Video');

    // RSS non-200 + Innertube non-200 -> graceful empty array
    await ctx.env.CACHE.delete('youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('err', { status: 502 }))
      .mockResolvedValueOnce(new Response('err', { status: 502 }));
    const r502 = await app.fetch(new Request('http://localhost/api/v1/videos'), ctx.env);
    expect(((await r502.json()) as { videos: unknown[] }).videos).toEqual([]);

    // RSS network error + Innertube network error -> graceful empty array
    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(new Error('innertube down'));
    const rTimeout = await app.fetch(new Request('http://localhost/api/v1/videos'), ctx.env);
    expect(((await rTimeout.json()) as { videos: unknown[] }).videos).toEqual([]);
  });

  it('resolves channel ID from handle when YOUTUBE_CHANNEL_ID is unset', async () => {
    const noIdEnv = {
      ...ctx.env,
      YOUTUBE_CHANNEL_ID: '' as unknown as typeof ctx.env.YOUTUBE_CHANNEL_ID,
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch');

    // 1. Handle page HTTP error -> empty videos
    fetchMock.mockResolvedValueOnce(new Response('blocked', { status: 403 }));
    const r403 = await app.fetch(new Request('http://localhost/api/v1/videos'), noIdEnv);
    expect(((await r403.json()) as { channel: { channelId: string | null } }).channel.channelId).toBeNull();

    // 2. Handle page throws -> empty videos
    fetchMock.mockRejectedValueOnce(new Error('dns fail'));
    const rErr = await app.fetch(new Request('http://localhost/api/v1/videos'), noIdEnv);
    expect(((await rErr.json()) as { videos: unknown[] }).videos).toEqual([]);

    // 3. Handle page returns channelId -> caches ID & fetches RSS
    fetchMock
      .mockResolvedValueOnce(new Response('<html>"channelId":"UC_RESOLVED_123"</html>', { status: 200 }))
      .mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));
    const rOk = await app.fetch(new Request('http://localhost/api/v1/videos'), noIdEnv);
    const bodyOk = (await rOk.json()) as { channel: { channelId: string }; count: number };
    expect(bodyOk.channel.channelId).toBe('UC_RESOLVED_123');
    expect(bodyOk.count).toBe(4);

    // 4. Subsequent call reads cached channelId from KV
    const rCached = await app.fetch(new Request('http://localhost/api/v1/videos'), noIdEnv);
    expect(((await rCached.json()) as { cached: boolean }).cached).toBe(true);

    // 5. Fallback patterns (externalId, meta tag, empty handle default, and empty feed)
    const emptyHandleEnv = {
      ...noIdEnv,
      YOUTUBE_CHANNEL_HANDLE: '' as unknown as typeof ctx.env.YOUTUBE_CHANNEL_HANDLE,
    };
    await ctx.env.CACHE.delete('youtube:channel_id:@guhandelta');
    fetchMock
      .mockResolvedValueOnce(new Response('<html>"externalId":"UC_EXT_1"</html>', { status: 200 }))
      .mockResolvedValueOnce(new Response('<feed></feed>', { status: 200 }));
    const rExt = await app.fetch(new Request('http://localhost/api/v1/videos/featured'), emptyHandleEnv);
    expect(((await rExt.json()) as { channel: { channelId: string }; videos: unknown[] }).channel.channelId).toBe('UC_EXT_1');

    await ctx.env.CACHE.delete('youtube:channel_id:@guhandelta');
    fetchMock
      .mockResolvedValueOnce(
        new Response('<html><meta itemprop="identifier" content="UC_META_2"></html>', { status: 200 })
      )
      .mockResolvedValueOnce(new Response('<feed></feed>', { status: 200 }));
    const rMeta = await app.fetch(new Request('http://localhost/api/v1/videos'), emptyHandleEnv);
    expect(((await rMeta.json()) as { channel: { channelId: string } }).channel.channelId).toBe('UC_META_2');

    await ctx.env.CACHE.delete('youtube:channel_id:@guhandelta');
    fetchMock.mockResolvedValueOnce(new Response('<html>no id here</html>', { status: 200 }));
    const rNone = await app.fetch(new Request('http://localhost/api/v1/videos'), emptyHandleEnv);
    expect(((await rNone.json()) as { channel: { channelId: string | null } }).channel.channelId).toBeNull();

    // 6. Non-Error rejections from KV get/put are logged and tolerated
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));
    const strKvEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          throw 'kv get string err';
        },
        async put() {
          throw 'kv put string err';
        },
      } as unknown as KVNamespace,
    };
    const rStrKv = await app.fetch(new Request('http://localhost/api/v1/videos'), strKvEnv);
    expect(rStrKv.status).toBe(200);

    fetchMock.mockResolvedValueOnce(new Response(SAMPLE_RSS, { status: 200 }));
    const errKvPutEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          return null;
        },
        async put() {
          throw new Error('kv put error');
        },
      } as unknown as KVNamespace,
    };
    const rErrKvPut = await app.fetch(new Request('http://localhost/api/v1/videos'), errKvPutEnv);
    expect(rErrKvPut.status).toBe(200);
    expect(warnSpy).toHaveBeenCalled();
  });
});
