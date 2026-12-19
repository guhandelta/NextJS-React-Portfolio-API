import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { rateLimit } from '../src/middleware/rate-limit';
import type { AppEnv } from '../src/types';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('KV Rate Limiter middleware', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:10.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  it('enforces limit per IP (CF-Connecting-IP, X-Forwarded-For, and local fallback) and returns 429', async () => {
    const app = new Hono<AppEnv>();
    app.get('/test', rateLimit({ prefix: 'unit-rl', limit: 2, windowSeconds: 60 }), (c) =>
      c.json({ ok: true })
    );

    const r1 = await app.fetch(
      new Request('http://localhost/test', { headers: { 'cf-connecting-ip': '203.0.113.10' } }),
      ctx.env
    );
    expect(r1.status).toBe(200);
    expect(r1.headers.get('X-RateLimit-Limit')).toBe('2');
    expect(r1.headers.get('X-RateLimit-Remaining')).toBe('1');

    const r2 = await app.fetch(
      new Request('http://localhost/test', { headers: { 'cf-connecting-ip': '203.0.113.10' } }),
      ctx.env
    );
    expect(r2.status).toBe(200);
    expect(r2.headers.get('X-RateLimit-Remaining')).toBe('0');

    const r3 = await app.fetch(
      new Request('http://localhost/test', { headers: { 'cf-connecting-ip': '203.0.113.10' } }),
      ctx.env
    );
    expect(r3.status).toBe(429);
    expect(r3.headers.get('Retry-After')).toBe('60');

    // Different IP via X-Forwarded-For has its own bucket
    const rFwd = await app.fetch(
      new Request('http://localhost/test', {
        headers: { 'x-forwarded-for': '198.51.100.5, 10.0.0.1' },
      }),
      ctx.env
    );
    expect(rFwd.status).toBe(200);

    // No IP headers -> 'local' bucket
    const rLocal = await app.fetch(new Request('http://localhost/test'), ctx.env);
    expect(rLocal.status).toBe(200);

    // Non-numeric cached KV counter falls back cleanly to 0
    const corruptKvEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          return 'not-a-number';
        },
        async put() {},
      } as unknown as KVNamespace,
    };
    const rCorrupt = await app.fetch(new Request('http://localhost/test'), corruptKvEnv);
    expect(rCorrupt.status).toBe(200);
    expect(rCorrupt.headers.get('X-RateLimit-Remaining')).toBe('1');
  });

  it('fails open when KV throws an Error or non-Error', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = new Hono<AppEnv>();
    app.get('/test', rateLimit({ prefix: 'fail-open', limit: 1, windowSeconds: 60 }), (c) =>
      c.json({ ok: true })
    );

    const errKvEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          throw new Error('KV down');
        },
      } as unknown as KVNamespace,
    };
    expect((await app.fetch(new Request('http://localhost/test'), errKvEnv)).status).toBe(200);

    const strKvEnv = {
      ...ctx.env,
      CACHE: {
        async get() {
          throw 'kv string error';
        },
      } as unknown as KVNamespace,
    };
    expect((await app.fetch(new Request('http://localhost/test'), strKvEnv)).status).toBe(200);
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });
});
