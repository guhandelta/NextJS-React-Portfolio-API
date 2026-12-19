import { describe, expect, it } from 'vitest';

const API_BASE = (
  process.env.API_E2E_URL || 'https://portfolio-api.next-hono-redis-quicksearch.workers.dev'
).replace(/\/+$/, '');

describe('Portfolio API Live E2E (Cloudflare Workers)', () => {
  it('returns service metadata on / and ok status on /health', async () => {
    const rootRes = await fetch(`${API_BASE}/`);
    expect(rootRes.status).toBe(200);
    const root = (await rootRes.json()) as { name: string; runtime: string; endpoints: string[] };
    expect(root.name).toBe('portfolio-api');
    expect(root.runtime).toBe('cloudflare-workers');
    expect(root.endpoints).toContain('/api/v1/portfolios');
    expect(root.endpoints).toContain('/api/v1/videos');
    expect(root.endpoints).toContain('/api/v1/videos/featured');
    expect(root.endpoints).toContain('/api/v1/analytics/visit');
    expect(root.endpoints).toContain('/api/v1/analytics/stats');

    const healthRes = await fetch(`${API_BASE}/health`);
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { status: string; timestamp: string };
    expect(health.status).toBe('ok');
  });

  it('exposes CORS headers and serves seeded portfolios & detail lookups', async () => {
    const preflight = await fetch(`${API_BASE}/api/v1/portfolios`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://guhaprasaanth.com',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Authorization, Content-Type',
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*');

    const listRes = await fetch(`${API_BASE}/api/v1/portfolios`);
    expect(listRes.status).toBe(200);
    const portfolios = (await listRes.json()) as Array<{ id: string; company: string }>;
    expect(portfolios.length).toBeGreaterThan(0);
    expect(portfolios[0].company).toBe('JP Morgan Chase');

    const detailRes = await fetch(`${API_BASE}/api/v1/portfolios/portfolio-19`);
    expect(detailRes.status).toBe(200);
    expect(((await detailRes.json()) as { company: string }).company).toBe('JP Morgan Chase');

    const missingRes = await fetch(`${API_BASE}/api/v1/portfolios/nonexistent-id`);
    expect(missingRes.status).toBe(404);
  });

  it('serves published blogs, slug lookups, profile, playground demos, AI prompts, and videos', async () => {
    const blogsRes = await fetch(`${API_BASE}/api/v1/blogs`);
    expect(blogsRes.status).toBe(200);
    const blogs = (await blogsRes.json()) as Array<{ blog: { slug: string } }>;
    expect(blogs.length).toBeGreaterThanOrEqual(7);

    const slugRes = await fetch(`${API_BASE}/api/v1/blogs/s/accessibility-a11y-by-default`);
    expect(slugRes.status).toBe(200);
    expect(((await slugRes.json()) as { blog: { title: string } }).blog.title).toContain(
      'Accessibility'
    );

    const commentsRes = await fetch(`${API_BASE}/api/v1/blogs/s/accessibility-a11y-by-default/comments`);
    expect(commentsRes.status).toBe(200);
    expect(Array.isArray(await commentsRes.json())).toBe(true);

    const profileRes = await fetch(`${API_BASE}/api/v1/profile`);
    expect(profileRes.status).toBe(200);
    expect(((await profileRes.json()) as { name: string }).name).toBe('Guhaprasaanth Nandagopal');

    const demosRes = await fetch(`${API_BASE}/api/v1/playground`);
    expect(demosRes.status).toBe(200);
    expect(((await demosRes.json()) as unknown[]).length).toBeGreaterThanOrEqual(3);

    const promptsRes = await fetch(`${API_BASE}/api/v1/ai/prompts`);
    expect(promptsRes.status).toBe(200);
    expect(((await promptsRes.json()) as { prompts: string[] }).prompts.length).toBeGreaterThan(0);

    const videosRes = await fetch(`${API_BASE}/api/v1/videos?limit=24`);
    expect(videosRes.status).toBe(200);
    const videosBody = (await videosRes.json()) as {
      channel: { channelId: string };
      count: number;
      videos: Array<{ videoId: string; title: string; url: string; thumbnail: string }>;
    };
    expect(videosBody.channel.channelId).toBe('UC59rNuAbYgOS-IWkQz3tw1g');
    expect(videosBody.videos.length).toBeGreaterThan(0);
    expect(videosBody.videos[0]).toMatchObject({
      videoId: expect.any(String),
      title: expect.any(String),
      url: expect.stringContaining('https://www.youtube.com/watch?v='),
      thumbnail: expect.stringMatching(/^https:\/\//),
    });

    const featuredRes = await fetch(`${API_BASE}/api/v1/videos/featured`);
    expect(featuredRes.status).toBe(200);
    const featuredBody = (await featuredRes.json()) as { videos: unknown[] };
    expect(featuredBody.videos.length).toBeGreaterThan(0);
    expect(featuredBody.videos.length).toBeLessThanOrEqual(3);
  });

  it('rejects unauthenticated requests to all protected endpoints with HTTP 401', async () => {
    const protectedChecks: Array<[string, string]> = [
      ['POST', '/api/v1/portfolios'],
      ['PATCH', '/api/v1/portfolios/portfolio-19'],
      ['DELETE', '/api/v1/portfolios/portfolio-19'],
      ['GET', '/api/v1/blogs/me'],
      ['POST', '/api/v1/blogs'],
      ['PATCH', '/api/v1/blogs/blog-07'],
      ['POST', '/api/v1/blogs/s/accessibility-a11y-by-default/comments'],
      ['DELETE', '/api/v1/blogs/comments/nonexistent-id'],
      ['PUT', '/api/v1/profile'],
      ['POST', '/api/v1/playground'],
      ['GET', '/api/v1/analytics/stats'],
    ];

    for (const [method, path] of protectedChecks) {
      const res = await fetch(`${API_BASE}${path}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({}),
      });
      expect(res.status, `${method} ${path} should return 401`).toBe(401);
    }
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await fetch(`${API_BASE}/api/v1/unknown-route-xyz`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Route not found' });
  });

  it('records public visit analytics and skips internal/admin routes', async () => {
    const publicRes = await fetch(`${API_BASE}/api/v1/analytics/visit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: '/videos' }),
    });
    expect(publicRes.status).toBe(200);
    const publicBody = (await publicRes.json()) as { ok: boolean; recorded: boolean };
    expect(publicBody.ok).toBe(true);
    expect(publicBody.recorded).toBe(true);

    const adminRes = await fetch(`${API_BASE}/api/v1/analytics/visit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: '/admin' }),
    });
    expect(adminRes.status).toBe(200);
    const adminBody = (await adminRes.json()) as { ok: boolean; recorded: boolean };
    expect(adminBody.ok).toBe(true);
    expect(adminBody.recorded).toBe(false);
  });
});
