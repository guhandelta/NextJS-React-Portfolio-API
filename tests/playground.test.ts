import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { isUniqueConstraintError } from '../src/routes/playground';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('Playground API integration (/api/v1/playground)', () => {
  let ctx: TestContext;
  let adminToken: string;

  beforeAll(async () => {
    ctx = await createTestContext();
    adminToken = await ctx.signToken({ sub: 'auth0|guha', roles: ['admin'] });
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  beforeEach(async () => {
    await ctx.resetDb();
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/.well-known/jwks.json')) {
        return Response.json(ctx.jwks);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
  });

  it('supports full CRUD, filtering (?category, ?featured=true/false), and 409 conflicts', async () => {
    // Create featured UI demo (auto slug)
    const c1 = await app.fetch(
      new Request('http://localhost/api/v1/playground', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'Streaming AI UI',
          category: 'ui',
          summary: 'Smooth token streaming interface.',
          techStack: ['React', 'SSE'],
          featured: true,
          sortOrder: 1,
        }),
      }),
      ctx.env
    );
    expect(c1.status).toBe(201);
    const demo1 = (await c1.json()) as { id: string; slug: string };
    expect(demo1.slug).toBe('streaming-ai-ui');

    // Create non-featured Python demo with punctuation-only title -> fallback slug
    const c2 = await app.fetch(
      new Request('http://localhost/api/v1/playground', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: '!!!',
          category: 'python',
          summary: 'FastAPI demo.',
          featured: false,
          sortOrder: 2,
        }),
      }),
      ctx.env
    );
    expect(c2.status).toBe(201);
    const demo2 = (await c2.json()) as { id: string; slug: string };
    expect(demo2.slug).toMatch(/^demo-[a-f0-9]{6}$/);

    // Duplicate slug on POST -> 409
    const dupPost = await app.fetch(
      new Request('http://localhost/api/v1/playground', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'Another',
          slug: 'streaming-ai-ui',
          category: 'ui',
          summary: 'Duplicate slug.',
        }),
      }),
      ctx.env
    );
    expect(dupPost.status).toBe(409);

    // Filter by category and featured=true / featured=false
    expect(((await (await app.fetch(new Request('http://localhost/api/v1/playground?category=python'), ctx.env)).json()) as unknown[])).toHaveLength(1);
    expect(((await (await app.fetch(new Request('http://localhost/api/v1/playground?featured=true'), ctx.env)).json()) as unknown[])).toHaveLength(1);
    expect(((await (await app.fetch(new Request('http://localhost/api/v1/playground?featured=false'), ctx.env)).json()) as unknown[])).toHaveLength(1);

    // Get by slug (200 & 404)
    expect((await app.fetch(new Request('http://localhost/api/v1/playground/streaming-ai-ui'), ctx.env)).status).toBe(200);
    expect((await app.fetch(new Request('http://localhost/api/v1/playground/nope'), ctx.env)).status).toBe(404);

    // PATCH success, empty body 400, 404 missing, 409 duplicate slug
    const patchOk = await app.fetch(
      new Request(`http://localhost/api/v1/playground/${demo2.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'FastAPI Live Stream' }),
      }),
      ctx.env
    );
    expect(patchOk.status).toBe(200);

    const patchEmpty = await app.fetch(
      new Request(`http://localhost/api/v1/playground/${demo2.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({}),
      }),
      ctx.env
    );
    expect(patchEmpty.status).toBe(400);

    const patch404 = await app.fetch(
      new Request('http://localhost/api/v1/playground/missing', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Nope' }),
      }),
      ctx.env
    );
    expect(patch404.status).toBe(404);

    const patch409 = await app.fetch(
      new Request(`http://localhost/api/v1/playground/${demo2.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ slug: 'streaming-ai-ui' }),
      }),
      ctx.env
    );
    expect(patch409.status).toBe(409);

    // DELETE 200 & 404
    const delOk = await app.fetch(
      new Request(`http://localhost/api/v1/playground/${demo1.id}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(delOk.status).toBe(200);
    expect(await delOk.json()).toEqual({ id: demo1.id });

    const del404 = await app.fetch(
      new Request('http://localhost/api/v1/playground/missing', {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(del404.status).toBe(404);
  });

  it('rethrows non-unique DB errors on POST and PATCH', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(isUniqueConstraintError('non-error')).toBe(false);
    expect(isUniqueConstraintError(new Error('plain error'))).toBe(false);
    expect(isUniqueConstraintError(new Error('UNIQUE constraint failed'))).toBe(true);
    expect(
      isUniqueConstraintError(new Error('Failed query', { cause: new Error('UNIQUE constraint failed') }))
    ).toBe(true);
    const brokenEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          return {
            bind() {
              return {
                all() {
                  throw new Error('storage unavailable');
                },
              };
            },
          };
        },
      } as unknown as D1Database,
    };

    const r1 = await app.fetch(
      new Request('http://localhost/api/v1/playground', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'X', category: 'ui', summary: 'Y' }),
      }),
      brokenEnv
    );
    expect(r1.status).toBe(500);

    const r2 = await app.fetch(
      new Request('http://localhost/api/v1/playground/id-1', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'X' }),
      }),
      brokenEnv
    );
    expect(r2.status).toBe(500);
    expect(errSpy).toHaveBeenCalledTimes(2);
  });
});
