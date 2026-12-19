import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb } from '../src/db';
import { blogComments, blogs, pageVisits, playgroundDemos, portfolios } from '../src/db/schema';
import app from '../src/index';
import { normalizeVisitPath } from '../src/routes/analytics';
import { createTestContext, TEST_DOMAIN, type TestContext } from './helpers/test-env';

describe('Analytics routes (/api/v1/analytics)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  beforeEach(async () => {
    await ctx.resetDb();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === `${TEST_DOMAIN}/.well-known/jwks.json`) {
          return new Response(JSON.stringify(ctx.jwks), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        throw new Error(`Unexpected fetch in analytics test: ${url}`);
      })
    );
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await ctx.dispose();
  });

  it('normalizes valid public paths and ignores internal, edit, or invalid paths', () => {
    expect(normalizeVisitPath('/')).toBe('/');
    expect(normalizeVisitPath('/portfolios/')).toBe('/portfolios');
    expect(normalizeVisitPath('/blog/my-post?ref=home#top')).toBe('/blog/my-post');
    expect(normalizeVisitPath('/admin')).toBeNull();
    expect(normalizeVisitPath('/admin/create-blog')).toBeNull();
    expect(normalizeVisitPath('/blogs/new')).toBeNull();
    expect(normalizeVisitPath('/portfolio/portfolio-19/edit')).toBeNull();
    expect(normalizeVisitPath('/callback')).toBeNull();
    expect(normalizeVisitPath('/secret')).toBeNull();
    expect(normalizeVisitPath('/owner')).toBeNull();
    expect(normalizeVisitPath('/api/v1/blogs')).toBeNull();
    expect(normalizeVisitPath('relative/path')).toBeNull();
    expect(normalizeVisitPath('/bad<script>')).toBeNull();
  });

  it('records and increments daily page visits while rejecting invalid payloads', async () => {
    const badRes = await app.fetch(
      new Request('http://localhost/api/v1/analytics/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: '' }),
      }),
      ctx.env
    );
    expect(badRes.status).toBe(400);

    const ignoredRes = await app.fetch(
      new Request('http://localhost/api/v1/analytics/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: '/admin/create-blog' }),
      }),
      ctx.env
    );
    expect(ignoredRes.status).toBe(200);
    expect(await ignoredRes.json()).toEqual({ ok: true, recorded: false });

    const first = await app.fetch(
      new Request('http://localhost/api/v1/analytics/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: '/portfolios/' }),
      }),
      ctx.env
    );
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as {
      ok: boolean;
      recorded: boolean;
      path: string;
      date: string;
    };
    expect(firstBody.ok).toBe(true);
    expect(firstBody.recorded).toBe(true);
    expect(firstBody.path).toBe('/portfolios');

    const second = await app.fetch(
      new Request('http://localhost/api/v1/analytics/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: '/portfolios' }),
      }),
      ctx.env
    );
    expect(second.status).toBe(200);

    const db = createDb(ctx.env.DB);
    const rows = await db.select().from(pageVisits);
    expect(rows).toHaveLength(1);
    expect(rows[0].count).toBe(2);
  });

  it('requires an admin JWT for GET /api/v1/analytics/stats', async () => {
    const unauth = await app.fetch(new Request('http://localhost/api/v1/analytics/stats'), ctx.env);
    expect(unauth.status).toBe(401);

    const userToken = await ctx.signToken({ roles: ['reader'] });
    const forbidden = await app.fetch(
      new Request('http://localhost/api/v1/analytics/stats', {
        headers: { Authorization: `Bearer ${userToken}` },
      }),
      ctx.env
    );
    expect(forbidden.status).toBe(403);
  });

  it('returns zeroed stats cleanly when the database is empty', async () => {
    const adminToken = await ctx.signToken({ roles: ['admin'] });
    const res = await app.fetch(
      new Request('http://localhost/api/v1/analytics/stats', {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      visits: {
        total: number;
        today: number;
        last7Days: number;
        last30Days: number;
        dailySeries: Array<{ date: string; count: number }>;
        topPages: Array<{ path: string; count: number }>;
      };
      blogs: { total: number; published: number; drafts: number; totalComments: number; uniqueTags: number };
      portfolios: { total: number; currentRoles: number; uniqueCompanies: number; uniqueTechCount: number };
      playground: { total: number };
      generatedAt: string;
    };

    expect(body.visits.total).toBe(0);
    expect(body.visits.dailySeries).toHaveLength(7);
    expect(body.visits.topPages).toEqual([]);
    expect(body.blogs).toEqual({
      total: 0,
      published: 0,
      drafts: 0,
      totalComments: 0,
      uniqueTags: 0,
    });
    expect(body.portfolios).toEqual({
      total: 0,
      currentRoles: 0,
      uniqueCompanies: 0,
      uniqueTechCount: 0,
    });
    expect(body.playground.total).toBe(0);
  });

  it('aggregates multi-day visits, blog/comment stats, portfolio stats, and playground count', async () => {
    const db = createDb(ctx.env.DB);
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const dateOffset = (days: number) =>
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days))
        .toISOString()
        .slice(0, 10);
    const threeDaysAgo = dateOffset(-3);
    const twentyDaysAgo = dateOffset(-20);
    const fortyDaysAgo = dateOffset(-40);
    const iso = now.toISOString();

    await db.insert(pageVisits).values([
      { visitDate: today, path: '/', count: 5, updatedAt: iso },
      { visitDate: today, path: '/portfolios', count: 3, updatedAt: iso },
      { visitDate: threeDaysAgo, path: '/blog', count: 4, updatedAt: iso },
      { visitDate: threeDaysAgo, path: '/about', count: 4, updatedAt: iso },
      { visitDate: twentyDaysAgo, path: '/', count: 2, updatedAt: iso },
      { visitDate: fortyDaysAgo, path: '/cv', count: 10, updatedAt: iso },
    ]);

    await db.insert(blogs).values([
      {
        id: 'b-pub',
        slug: 'pub',
        title: 'Pub',
        subTitle: 'Sub',
        content: '<p>Hi</p>',
        tags: ['React', 'Next.js'],
        userId: 'u1',
        status: 'published',
        createdAt: iso,
        updatedAt: iso,
      },
      {
        id: 'b-draft',
        slug: null,
        title: 'Draft',
        subTitle: 'Sub',
        content: '<p>Hi</p>',
        tags: ['react', 'Wasm'],
        userId: 'u1',
        status: 'draft',
        createdAt: iso,
        updatedAt: iso,
      },
      {
        id: 'b-del',
        slug: 'del',
        title: 'Deleted',
        subTitle: 'Sub',
        content: '<p>Hi</p>',
        tags: ['Ignored'],
        userId: 'u1',
        status: 'deleted',
        createdAt: iso,
        updatedAt: iso,
      },
    ]);

    await db.insert(blogComments).values([
      {
        id: 'c1',
        blogId: 'b-pub',
        userId: 'u2',
        authorName: 'Reader',
        authorPicture: '',
        content: 'Nice post!',
        createdAt: iso,
        updatedAt: iso,
      },
    ]);

    await db.insert(portfolios).values([
      {
        id: 'p1',
        title: 'Lead',
        company: 'Acme',
        companyWebsite: 'https://acme.com',
        location: 'NY',
        jobTitle: 'Lead Dev',
        description: 'Built UI',
        highlights: ['h1'],
        techStack: ['React', 'TypeScript'],
        startDate: '2025-01-01',
        endDate: null,
        userId: 'u1',
        createdAt: iso,
      },
      {
        id: 'p2',
        title: 'Dev',
        company: 'acme',
        companyWebsite: 'https://acme.com',
        location: 'NY',
        jobTitle: 'Dev',
        description: 'Shipped',
        highlights: ['h2'],
        techStack: ['react', 'Cloudflare'],
        startDate: '2023-01-01',
        endDate: '2024-12-31',
        userId: 'u1',
        createdAt: iso,
      },
    ]);

    await db.insert(playgroundDemos).values([
      {
        id: 'd1',
        slug: 'demo-1',
        title: 'Demo 1',
        category: 'ui',
        summary: 'Summary',
        techStack: ['React'],
        featured: false,
        sortOrder: 0,
        createdAt: iso,
        updatedAt: iso,
      },
    ]);

    const adminToken = await ctx.signToken({ roles: ['admin'] });
    const res = await app.fetch(
      new Request('http://localhost/api/v1/analytics/stats', {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      visits: {
        total: number;
        today: number;
        last7Days: number;
        last30Days: number;
        topPages: Array<{ path: string; count: number }>;
      };
      blogs: { total: number; published: number; drafts: number; totalComments: number; uniqueTags: number };
      portfolios: { total: number; currentRoles: number; uniqueCompanies: number; uniqueTechCount: number };
      playground: { total: number };
    };

    expect(body.visits.total).toBe(28);
    expect(body.visits.today).toBe(8);
    expect(body.visits.last7Days).toBe(16);
    expect(body.visits.last30Days).toBe(18);
    // /cv (10) first, / (7) second, /about (4) before /blog (4) via tie-break localeCompare
    expect(body.visits.topPages[0]).toEqual({ path: '/cv', count: 10 });
    expect(body.visits.topPages[1]).toEqual({ path: '/', count: 7 });
    expect(body.visits.topPages[2]).toEqual({ path: '/about', count: 4 });
    expect(body.visits.topPages[3]).toEqual({ path: '/blog', count: 4 });
    expect(body.blogs).toEqual({
      total: 2,
      published: 1,
      drafts: 1,
      totalComments: 1,
      uniqueTags: 3,
    });
    expect(body.portfolios).toEqual({
      total: 2,
      currentRoles: 1,
      uniqueCompanies: 1,
      uniqueTechCount: 3,
    });
    expect(body.playground.total).toBe(1);
  });

  it('falls back to 0 when aggregate count rows are unexpectedly empty', async () => {
    const emptyCountResult = { results: [], success: true, meta: {} };
    const originalDb = createDb(ctx.env.DB);
    const spySelect = vi.spyOn(originalDb, 'select');
    void spySelect;

    const dbMock = {
      select: (...args: unknown[]) => {
        if (args.length > 0) {
          return {
            from: () => Promise.resolve([]),
          };
        }
        return {
          from: (table: unknown) => {
            if (table === blogs) {
              return { where: () => Promise.resolve([]) };
            }
            return Promise.resolve([]);
          },
        };
      },
    };
    void emptyCountResult;
    const mockEnv = {
      ...ctx.env,
      DB: ctx.env.DB,
    };
    // Verify via an empty D1 table and a wrapper checking fallback branch directly
    const { analyticsRoute } = await import('../src/routes/analytics');
    const adminToken = await ctx.signToken({ roles: ['admin'] });
    const mockHono = new (await import('hono')).Hono();
    mockHono.use('*', async (c, next) => {
      c.set('db' as never, dbMock as never);
      await next();
    });
    mockHono.route('/api/v1/analytics', analyticsRoute);

    const res = await mockHono.fetch(
      new Request('http://localhost/api/v1/analytics/stats', {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      mockEnv
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      blogs: { totalComments: number };
      playground: { total: number };
    };
    expect(body.blogs.totalComments).toBe(0);
    expect(body.playground.total).toBe(0);
  });
});
