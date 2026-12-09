import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import app from '../src/index';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('App core routes & error handling', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  it('GET / returns API metadata and endpoint list', async () => {
    const res = await app.fetch(new Request('http://localhost/'), ctx.env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { name: string; version: string; endpoints: string[] };
    expect(body.name).toBe('portfolio-api');
    expect(body.version).toBe('2.2.0');
    expect(body.endpoints).toContain('/api/v1/ai/ask');
  });

  it('GET /health returns ok status and ISO timestamp', async () => {
    const res = await app.fetch(new Request('http://localhost/health'), ctx.env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; timestamp: string };
    expect(body.status).toBe('ok');
    expect(Date.parse(body.timestamp)).not.toBeNaN();
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await app.fetch(new Request('http://localhost/api/v1/nope'), ctx.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Route not found' });
  });

  it('handles CORS preflight on /api/*', async () => {
    const res = await app.fetch(
      new Request('http://localhost/api/v1/portfolios', {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://guhaprasaanth.com',
          'Access-Control-Request-Method': 'GET',
        },
      }),
      ctx.env
    );
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('handles HTTPException cleanly via app.onError', async () => {
    const badEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          throw new HTTPException(418, { message: 'Short and stout' });
        },
      } as unknown as D1Database,
    };

    const res = await app.fetch(new Request('http://localhost/api/v1/portfolios'), badEnv);
    expect(res.status).toBe(418);
    expect(await res.json()).toEqual({ error: 'Short and stout' });
  });

  it('logs structured JSON and returns 500 on unexpected Error throws', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const errEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          throw new Error('D1 connection exploded');
        },
      } as unknown as D1Database,
    };
    const res1 = await app.fetch(new Request('http://localhost/api/v1/portfolios'), errEnv);
    expect(res1.status).toBe(500);
    expect(await res1.json()).toEqual({ error: 'Internal server error' });
    expect(errSpy).toHaveBeenCalledTimes(1);
  });
});
