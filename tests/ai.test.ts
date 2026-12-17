import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb } from '../src/db';
import { blogs, playgroundDemos, siteProfile } from '../src/db/schema';
import app from '../src/index';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('AI Endpoints integration (/api/v1/ai)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  beforeEach(async () => {
    await ctx.resetDb();
    vi.restoreAllMocks();
    await ctx.env.CACHE.put(
      'youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g',
      JSON.stringify([
        {
          videoId: 'vid12345',
          title: 'React & FastAPI Architecture',
          url: 'https://www.youtube.com/watch?v=vid12345',
          thumbnail: 'https://i.ytimg.com/vi/vid12345/hqdefault.jpg',
          publishedAt: '2026-11-01T00:00:00Z',
          description: 'UI + Python deep dive',
          views: 500,
          tags: ['ui', 'python', 'fullstack'],
        },
      ])
    );
  });

  async function seedFullPortfolio() {
    await ctx.env.DB.prepare(
      `INSERT INTO site_profile (id, name, headline, subheadline, bio, tracks, now_items, socials, open_to, updated_at)
       VALUES ('default', 'Guhaprasaanth Nandagopal', 'UI & Python Engineer', '10+ years', 'Bio text',
       '[{"title":"UI","summary":"React","skills":["React","Next.js","Python"]}]',
       '[{"category":"building","label":"Workers API","detail":"Hono + D1"}]',
       '[{"label":"YouTube","url":"https://www.youtube.com/@guhandelta"}]',
       'Staff UI roles', '2026-12-08T00:00:00Z')`
    ).run();

    await ctx.env.DB.prepare(
      `INSERT INTO portfolios (id, title, company, company_website, location, job_title, description, summary, highlights, tech_stack, related_video_ids, start_date, end_date, user_id, created_at)
       VALUES
       ('p-1', 'Lead UI', 'Discover', 'https://discover.com', 'IL', 'Fullstack Dev', 'Long desc', 'Built Next.js + Flask', '[]', '["Next.js","Python","Flask"]', '[]', '2019-12-15', '2020-07-01', 'u1', '2020-01-01'),
       ('p-2', 'UI Dev', 'Startup', '', 'Remote', 'Engineer', 'Fallback description without summary', NULL, '[]', '[]', '[]', '2024-01-01', NULL, 'u1', '2024-01-01')`
    ).run();

    await ctx.env.DB.prepare(
      `INSERT INTO blogs (id, slug, title, sub_title, content, tags, related_video_ids, user_id, status, created_at, updated_at)
       VALUES
       ('b-1', 'react-patterns', 'React Patterns', 'Clean hooks', '<p>Use <strong>composition</strong> over inheritance.</p>', '["ui","react"]', '[]', 'u1', 'published', '2026-01-01', '2026-01-02'),
       ('b-2', 'draft-post', 'Draft', 'Hidden', '<p>Secret</p>', '[]', '[]', 'u1', 'draft', '2026-01-01', '2026-01-01')`
    ).run();

    await ctx.env.DB.prepare(
      `INSERT INTO playground_demos (id, slug, title, category, summary, tech_stack, demo_url, code_url, video_id, preview_media_url, featured, sort_order, created_at, updated_at)
       VALUES ('d-1', 'streaming-ui', 'Streaming UI', 'ui', 'Smooth SSE UI', '["React","SSE"]', NULL, 'https://github.com/guhandelta', NULL, NULL, 1, 1, '2026-01-01', '2026-01-01')`
    ).run();
  }

  function withMockAi(runFn: (...args: unknown[]) => Promise<unknown>, extraEnv = {}) {
    return {
      ...ctx.env,
      ...extraEnv,
      AI: { run: runFn } as unknown as Ai,
    };
  }

  it('GET /api/v1/ai/prompts returns starter prompts', async () => {
    const res = await app.fetch(new Request('http://localhost/api/v1/ai/prompts'), ctx.env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { prompts: string[] };
    expect(body.prompts.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /api/v1/ai/ask handles JSON mode, SSE streaming mode, and AI errors', async () => {
    await seedFullPortfolio();

    // Standard JSON mode ({ response: ... })
    const envJson = withMockAi(async () => ({ response: 'Guha built Next.js + Flask apps at Discover.' }));
    const res1 = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.1' },
        body: JSON.stringify({ question: 'What did Guha build at Discover?' }),
      }),
      envJson
    );
    expect(res1.status).toBe(200);
    const body1 = (await res1.json()) as { answer: string; citations: unknown[] };
    expect(body1.answer).toContain('Discover');
    expect(body1.citations.length).toBeGreaterThan(0);

    // String response + default model fallback
    const envStr = withMockAi(async () => 'Plain string answer', { AI_MODEL: '' });
    const resStr = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.2' },
        body: JSON.stringify({ question: 'Hello there?' }),
      }),
      envStr
    );
    expect(((await resStr.json()) as { answer: string }).answer).toBe('Plain string answer');

    // Empty/unknown response object -> empty answer string
    const envEmpty = withMockAi(async () => ({ unexpected: 123 }));
    const resEmpty = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.3' },
        body: JSON.stringify({ question: 'Empty test?' }),
      }),
      envEmpty
    );
    expect(((await resEmpty.json()) as { answer: string }).answer).toBe('');

    // Streaming SSE mode
    const envStream = withMockAi(async () => {
      return new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"response":"Hello"}\n\n'));
          controller.close();
        },
      });
    });
    const resStream = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.4' },
        body: JSON.stringify({ question: 'Stream please', stream: true }),
      }),
      envStream
    );
    expect(resStream.status).toBe(200);
    expect(resStream.headers.get('content-type')).toContain('text/event-stream');
    expect(resStream.headers.get('X-RateLimit-Limit')).toBe('20');
    expect(resStream.headers.get('X-RateLimit-Remaining')).toBe('19');
    expect(await resStream.text()).toContain('Hello');

    // AI failure (Error + non-Error) -> 503
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const envErr = withMockAi(async () => {
      throw new Error('Workers AI quota exceeded');
    });
    const res503 = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.5' },
        body: JSON.stringify({ question: 'Will this fail?' }),
      }),
      envErr
    );
    expect(res503.status).toBe(503);

    const envNonErr = withMockAi(async () => {
      throw 'raw ai error';
    });
    const res503b = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.6' },
        body: JSON.stringify({ question: 'Non-error fail?' }),
      }),
      envNonErr
    );
    expect(res503b.status).toBe(503);
    expect(errSpy).toHaveBeenCalled();
  });

  it('POST /api/v1/ai/ask works cleanly when D1 and YouTube cache are empty', async () => {
    await ctx.env.CACHE.delete('youtube:videos:UC59rNuAbYgOS-IWkQz3tw1g');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('<feed></feed>', { status: 200 }));

    const envEmptyDb = withMockAi(async () => ({ response: 'No portfolio items yet.' }));
    const res = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.99' },
        body: JSON.stringify({ question: 'Anything here yet?' }),
      }),
      envEmptyDb
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { answer: string; citations: unknown[] };
    expect(body.answer).toBe('No portfolio items yet.');
    expect(body.citations).toEqual([]);

    // Exercise minimal profile (openTo=null, nowItems=[]), slugless published blog, URL-less demo, and non-string AI response
    const db = createDb(ctx.env.DB);
    await db.insert(siteProfile).values({
      id: 'default',
      name: 'Minimal',
      headline: 'H',
      subheadline: 'S',
      bio: 'B',
      tracks: [],
      nowItems: [],
      socials: [],
      openTo: null,
      updatedAt: '2026-12-08T00:00:00Z',
    });
    await db.insert(blogs).values({
      id: 'blog-no-slug',
      slug: null,
      title: 'Slugless',
      subTitle: 'Sub',
      content: 'Body',
      tags: [],
      relatedVideoIds: [],
      userId: 'u1',
      status: 'published',
      createdAt: '2026-12-08T00:00:00Z',
      updatedAt: '2026-12-08T00:00:00Z',
    });
    await db.insert(playgroundDemos).values({
      id: 'demo-no-url',
      slug: 'demo-no-url',
      title: 'No URL Demo',
      category: 'ui',
      summary: 'Summary',
      techStack: [],
      demoUrl: null,
      codeUrl: null,
      videoId: null,
      previewMediaUrl: null,
      featured: false,
      sortOrder: 0,
      createdAt: '2026-12-08T00:00:00Z',
      updatedAt: '2026-12-08T00:00:00Z',
    });

    const envNonStr = withMockAi(async () => ({ response: 12345 }));
    const resMin = await app.fetch(
      new Request('http://localhost/api/v1/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.10' },
        body: JSON.stringify({ question: 'Tell me about minimal profile?' }),
      }),
      envNonStr
    );
    expect(resMin.status).toBe(200);
    expect(((await resMin.json()) as { answer: string }).answer).toBe('');
  });

  it('POST /api/v1/ai/role-fit returns structured JSON, deterministic fallback, and 503 on AI error', async () => {
    await seedFullPortfolio();

    // Valid LLM JSON inside markdown fences
    const envOk = withMockAi(async () => ({
      response:
        '```json\n{"score":92,"verdict":"Strong UI + Python match","matchingHighlights":["Discover Next.js + Flask"],"techOverlap":["React","Next.js","Python"],"honestGaps":["Kubernetes"]}\n```',
    }));
    const res1 = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.1' },
        body: JSON.stringify({
          jobDescription: 'Looking for a Senior React, Next.js, and Python engineer for fintech UI.',
          roleFocus: 'fullstack',
        }),
      }),
      envOk
    );
    expect(res1.status).toBe(200);
    const body1 = (await res1.json()) as { score: number; relevantVideos: unknown[] };
    expect(body1.score).toBe(92);
    expect(body1.relevantVideos).toHaveLength(1);

    // Non-JSON LLM response -> deterministic fallback (with overlap)
    const envProse = withMockAi(async () => ({ response: 'He looks great for this role!' }));
    const res2 = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.2' },
        body: JSON.stringify({
          jobDescription: 'We need someone experienced with React and Python Flask APIs.',
        }),
      }),
      envProse
    );
    expect(res2.status).toBe(200);
    const body2 = (await res2.json()) as { techOverlap: string[]; verdict: string };
    expect(body2.techOverlap).toContain('Python');
    expect(body2.verdict).toContain('Strong overlap');

    // Valid JSON but fails Zod schema (score > 100) + default model fallback
    const envBadSchema = withMockAi(
      async () => ({ response: '{"score":999,"verdict":"invalid"}' }),
      { AI_MODEL: '' }
    );
    const res3 = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.3' },
        body: JSON.stringify({
          jobDescription: 'Seeking a mainframe COBOL and assembly systems programmer.',
        }),
      }),
      envBadSchema
    );
    expect(res3.status).toBe(200);
    expect(((await res3.json()) as { techOverlap: string[] }).techOverlap).toEqual([]);

    // Malformed JSON inside braces
    const envBadJson = withMockAi(async () => ({ response: '{broken json}' }));
    const res3b = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.5' },
        body: JSON.stringify({
          jobDescription: 'Seeking a mainframe COBOL and assembly systems programmer.',
        }),
      }),
      envBadJson
    );
    expect(res3b.status).toBe(200);

    // AI error (Error & non-Error) -> 503
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const envFail = withMockAi(async () => {
      throw 'non-error ai failure';
    });
    const res503 = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.4' },
        body: JSON.stringify({
          jobDescription: 'Senior Frontend Engineer building React design systems at scale.',
        }),
      }),
      envFail
    );
    expect(res503.status).toBe(503);

    const res503Err = await app.fetch(
      new Request('http://localhost/api/v1/ai/role-fit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.6' },
        body: JSON.stringify({
          jobDescription: 'Senior Frontend Engineer building React design systems at scale.',
        }),
      }),
      withMockAi(async () => {
        throw new Error('role-fit boom');
      })
    );
    expect(res503Err.status).toBe(503);
  });

  it('POST /api/v1/ai/tldr handles 404 drafts, KV caching, fallback, and AI errors', async () => {
    await seedFullPortfolio();

    // Missing or draft blog -> 404
    const envOk = withMockAi(async () => ({
      response: JSON.stringify({
        bullets: ['Prefer composition', 'Keep hooks focused'],
        keyTopics: ['React', 'Hooks'],
      }),
    }));
    expect(
      (
        await app.fetch(
          new Request('http://localhost/api/v1/ai/tldr', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.1' },
            body: JSON.stringify({ slug: 'draft-post' }),
          }),
          envOk
        )
      ).status
    ).toBe(404);

    // Cold call -> generates & caches in KV
    const rCold = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.2' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      envOk
    );
    expect(rCold.status).toBe(200);
    const coldBody = (await rCold.json()) as { cached: boolean; bullets: string[] };
    expect(coldBody.cached).toBe(false);
    expect(coldBody.bullets).toContain('Prefer composition');

    // Warm call -> hits KV cache (AI.run not needed)
    const rWarm = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.3' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      withMockAi(async () => {
        throw new Error('Should not be called on cache hit');
      })
    );
    expect(rWarm.status).toBe(200);
    expect(((await rWarm.json()) as { cached: boolean }).cached).toBe(true);

    // Valid JSON in KV cache that fails Zod schema -> regenerates cleanly with default model
    await ctx.env.CACHE.put('ai:tldr:react-patterns:2026-01-02', '{"bullets":[]}');
    const rBadCacheSchema = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.7' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      withMockAi(async () => ({ response: 'not json at all' }), { AI_MODEL: '' })
    );
    expect(rBadCacheSchema.status).toBe(200);

    // Corrupt KV cache + non-JSON AI response -> clean fallback
    await ctx.env.CACHE.put('ai:tldr:react-patterns:2026-01-02', '{bad-json');
    const rFallback = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.4' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      withMockAi(async () => ({ response: 'not json at all' }))
    );
    expect(rFallback.status).toBe(200);
    const fbBody = (await rFallback.json()) as { cached: boolean; keyTopics: string[] };
    expect(fbBody.cached).toBe(false);
    expect(fbBody.keyTopics).toEqual(['ui', 'react']);

    // KV put throws (non-fatal) + AI throws -> 503
    await ctx.env.CACHE.delete('ai:tldr:react-patterns:2026-01-02');
    const brokenPutEnv = withMockAi(
      async () => ({
        response: JSON.stringify({ bullets: ['One'], keyTopics: ['React'] }),
      }),
      {
        CACHE: {
          async get() {
            return null;
          },
          async put() {
            throw new Error('kv write failed');
          },
        } as unknown as KVNamespace,
      }
    );
    const rPutFail = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.5' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      brokenPutEnv
    );
    expect(rPutFail.status).toBe(200);

    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r503 = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.6' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      withMockAi(async () => {
        throw new Error('AI down');
      })
    );
    expect(r503.status).toBe(503);

    const r503Str = await app.fetch(
      new Request('http://localhost/api/v1/ai/tldr', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.2.8' },
        body: JSON.stringify({ slug: 'react-patterns' }),
      }),
      withMockAi(async () => {
        throw 'tldr string error';
      })
    );
    expect(r503Str.status).toBe(503);
  });
});
