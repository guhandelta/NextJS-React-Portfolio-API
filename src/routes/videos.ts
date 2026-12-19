import { Hono } from 'hono';
import type { AppEnv, EnvBindings } from '../types';

export type VideoTrack = 'ui' | 'python' | 'fullstack' | 'general';

export interface YouTubeVideo {
  videoId: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
  description: string;
  views: number | null;
  tags: VideoTrack[];
}

const CHANNEL_ID_TTL_SECONDS = 86_400; // 24h
const VIDEOS_TTL_SECONDS = 3_600; // 1h

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .trim();
}

/** Auto-tags YouTube uploads into UI, Python, Fullstack, or General tracks from title + description. */
function classifyVideo(title: string, description: string): VideoTrack[] {
  const haystack = `${title} ${description}`.toLowerCase();
  const isUI = /\b(ui|ux|react|next\.?js|css|tailwind|typescript|javascript|frontend|front-end|component|design system|animation|d3|html|browser|dom)\b/.test(
    haystack
  );
  const isPython = /\b(python|fastapi|flask|django|pydantic|pytest|pandas|numpy|uv|pip|async python|ml|ai)\b/.test(
    haystack
  );

  const tags: VideoTrack[] = [];
  if (isUI) tags.push('ui');
  if (isPython) tags.push('python');
  if (isUI && isPython) tags.push('fullstack');
  if (tags.length === 0) tags.push('general');
  return tags;
}

function parseYouTubeRss(xml: string): YouTubeVideo[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const videos: YouTubeVideo[] = [];

  for (const entry of entries) {
    const videoId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
    const rawTitle = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() ?? '';
    const rawDesc = entry.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? '';
    const viewsRaw = entry.match(/<media:statistics[^>]*views="(\d+)"/)?.[1];

    if (!videoId || !rawTitle) continue;

    const title = decodeXmlEntities(rawTitle);
    const description = decodeXmlEntities(rawDesc);
    const views = viewsRaw ? Number.parseInt(viewsRaw, 10) : null;

    videos.push({
      videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      publishedAt,
      description,
      views,
      tags: classifyVideo(title, description),
    });
  }

  return videos;
}

async function safeKvGet(kv: KVNamespace, key: string): Promise<string | null> {
  try {
    return await kv.get(key);
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'KV get failed',
        key,
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return null;
  }
}

async function safeKvPut(
  kv: KVNamespace,
  key: string,
  value: string,
  ttlSeconds: number
): Promise<void> {
  try {
    await kv.put(key, value, { expirationTtl: ttlSeconds });
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'KV put failed (continuing without cache write)',
        key,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
}

// Prefer immutable YOUTUBE_CHANNEL_ID from wrangler.jsonc to avoid HTML scraping & EU consent walls
async function resolveChannelId(env: EnvBindings): Promise<string | null> {
  if (env.YOUTUBE_CHANNEL_ID?.trim()) {
    return env.YOUTUBE_CHANNEL_ID.trim();
  }

  const handle = (env.YOUTUBE_CHANNEL_HANDLE || '@guhandelta').trim();
  const cacheKey = `youtube:channel_id:${handle}`;

  const cached = await safeKvGet(env.CACHE, cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`https://www.youtube.com/${handle}`, {
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; PortfolioAPI/2.0)',
        'accept-language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;
    const html = await res.text();

    const channelId =
      html.match(/"channelId":"(UC[\w-]+)"/)?.[1] ??
      html.match(/"externalId":"(UC[\w-]+)"/)?.[1] ??
      html.match(/<meta itemprop="identifier" content="(UC[\w-]+)"/)?.[1] ??
      null;

    if (channelId) {
      await safeKvPut(env.CACHE, cacheKey, channelId, CHANNEL_ID_TTL_SECONDS);
    }
    return channelId;
  } catch {
    return null;
  }
}

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts deduplicated channel videos from YouTube's `youtubei/v1/browse` JSON response.
 * Supports both `lockupViewModel` (current YouTube layout) and legacy `videoRenderer` nodes.
 */
export function parseYouTubeBrowseData(data: unknown): YouTubeVideo[] {
  const videos: YouTubeVideo[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;

    const contentId = obj.contentId;
    const metadata = obj.metadata as Record<string, unknown> | undefined;
    const lockup = metadata?.lockupMetadataViewModel as Record<string, unknown> | undefined;
    if (typeof contentId === 'string' && VIDEO_ID_PATTERN.test(contentId) && lockup) {
      if (!seen.has(contentId)) {
        const titleObj = lockup.title as { content?: string } | undefined;
        const rawTitle = typeof titleObj?.content === 'string' ? titleObj.content : '';
        const title = rawTitle.replace(/\s+/g, ' ').trim();
        if (title) {
          seen.add(contentId);
          const metaView = lockup.metadata as
            | { contentMetadataViewModel?: { metadataRows?: Array<{ metadataParts?: Array<{ text?: { content?: string } }> }> } }
            | undefined;
          const parts = metaView?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts ?? [];
          const publishedAt = parts[1]?.text?.content ?? parts[0]?.text?.content ?? '';
          videos.push({
            videoId: contentId,
            title,
            url: `https://www.youtube.com/watch?v=${contentId}`,
            thumbnail: `https://i.ytimg.com/vi/${contentId}/hqdefault.jpg`,
            publishedAt,
            description: '',
            views: null,
            tags: classifyVideo(title, ''),
          });
        }
      }
      return;
    }

    const vr = obj.videoRenderer as
      | {
          videoId?: unknown;
          title?: { runs?: Array<{ text?: string }>; simpleText?: string };
          publishedTimeText?: { simpleText?: string };
        }
      | undefined;
    if (vr && typeof vr.videoId === 'string' && VIDEO_ID_PATTERN.test(vr.videoId)) {
      if (!seen.has(vr.videoId)) {
        const rawTitle = vr.title?.runs?.[0]?.text ?? vr.title?.simpleText ?? '';
        const title = rawTitle.replace(/\s+/g, ' ').trim();
        if (title) {
          seen.add(vr.videoId);
          videos.push({
            videoId: vr.videoId,
            title,
            url: `https://www.youtube.com/watch?v=${vr.videoId}`,
            thumbnail: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
            publishedAt: vr.publishedTimeText?.simpleText ?? '',
            description: '',
            views: null,
            tags: classifyVideo(title, ''),
          });
        }
      }
      return;
    }

    for (const value of Object.values(obj)) {
      walk(value);
    }
  };

  walk(data);
  return videos;
}

async function fetchInnertubeChannelVideos(channelId: string): Promise<YouTubeVideo[]> {
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'PortfolioAPI/2.0',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20250101.00.00',
            hl: 'en',
            gl: 'US',
          },
        },
        browseId: channelId,
        params: 'EgZ2aWRlb3PyBgQKAjoA',
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return parseYouTubeBrowseData(data);
  } catch {
    return [];
  }
}

/**
 * Fetches latest channel videos via YouTube's RSS feed with 1h Cloudflare KV caching.
 * Automatically falls back to YouTube's Innertube browse JSON API when RSS fails or returns 5xx.
 */
export async function fetchChannelVideos(
  env: EnvBindings
): Promise<{ videos: YouTubeVideo[]; channelId: string | null; cached: boolean }> {
  const channelId = await resolveChannelId(env);
  if (!channelId) {
    return { videos: [], channelId: null, cached: false };
  }

  const cacheKey = `youtube:videos:${channelId}`;
  const cachedJson = await safeKvGet(env.CACHE, cacheKey);
  if (cachedJson) {
    try {
      const parsed = JSON.parse(cachedJson) as YouTubeVideo[];
      return { videos: parsed, channelId, cached: true };
    } catch {
      // Ignore corrupt cache and refetch
    }
  }

  try {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
    const res = await fetch(rssUrl, {
      headers: { 'user-agent': 'PortfolioAPI/2.0' },
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const xml = await res.text();
      const videos = parseYouTubeRss(xml);

      if (videos.length > 0) {
        await safeKvPut(env.CACHE, cacheKey, JSON.stringify(videos), VIDEOS_TTL_SECONDS);
      }

      return { videos, channelId, cached: false };
    }
  } catch {
    // Fall through to Innertube browse fallback below
  }

  const fallbackVideos = await fetchInnertubeChannelVideos(channelId);
  if (fallbackVideos.length > 0) {
    await safeKvPut(env.CACHE, cacheKey, JSON.stringify(fallbackVideos), VIDEOS_TTL_SECONDS);
  }
  return { videos: fallbackVideos, channelId, cached: false };
}

export const videosRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const tagParam = c.req.query('tag')?.toLowerCase() as VideoTrack | undefined;
    const limitParam = c.req.query('limit');
    const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 24;
    const limit = Number.isNaN(parsedLimit)
      ? 24
      : Math.min(Math.max(parsedLimit, 1), 30);

    const handle = c.env.YOUTUBE_CHANNEL_HANDLE || '@guhandelta';
    const { videos, channelId, cached } = await fetchChannelVideos(c.env);

    const filtered = tagParam
      ? videos.filter((v) => v.tags.includes(tagParam))
      : videos;

    return c.json({
      channel: {
        handle,
        channelId,
        url: `https://www.youtube.com/${handle}`,
      },
      cached,
      count: Math.min(filtered.length, limit),
      videos: filtered.slice(0, limit),
    });
  })
  .get('/featured', async (c) => {
    const handle = c.env.YOUTUBE_CHANNEL_HANDLE || '@guhandelta';
    const { videos, channelId, cached } = await fetchChannelVideos(c.env);

    return c.json({
      channel: {
        handle,
        channelId,
        url: `https://www.youtube.com/${handle}`,
      },
      cached,
      videos: videos.slice(0, 3),
    });
  });
