import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { checkJWT, checkRole, getAuth0User } from '../src/middleware/auth';
import type { AppEnv } from '../src/types';
import { createTestContext, TEST_TOKEN_URL, type TestContext } from './helpers/test-env';

describe('Auth0 JWT middleware and user lookup', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.dispose();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  function makeTestApp() {
    const app = new Hono<AppEnv>();
    app.get('/protected', checkJWT, checkRole('admin'), (c) => {
      return c.json({ user: c.get('user') });
    });
    app.get('/role-only', checkRole('admin'), (c) => c.json({ ok: true }));
    return app;
  }

  it('rejects missing, non-Bearer, and blank Bearer headers with 401', async () => {
    const app = makeTestApp();

    const r1 = await app.fetch(new Request('http://localhost/protected'), ctx.env);
    expect(r1.status).toBe(401);

    const r2 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: 'Basic abc' } }),
      ctx.env
    );
    expect(r2.status).toBe(401);

    const r3 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: 'Bearer   ' } }),
      ctx.env
    );
    expect(r3.status).toBe(401);
  });

  it('returns 500 when Auth0 env vars are misconfigured', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = makeTestApp();
    const badEnv = { ...ctx.env, AUTH0_DOMAIN: '' as unknown as typeof ctx.env.AUTH0_DOMAIN };

    const res = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: 'Bearer tok' } }),
      badEnv
    );
    expect(res.status).toBe(500);
    expect(errSpy).toHaveBeenCalled();
  });

  it('returns 401 when JWKS fetch fails or token is invalid/expired', async () => {
    const app = makeTestApp();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    fetchMock.mockResolvedValueOnce(new Response('oops', { status: 503 }));
    const r1 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: 'Bearer invalid.jwt.here' } }),
      ctx.env
    );
    expect(r1.status).toBe(401);

    fetchMock.mockResolvedValueOnce(Response.json(ctx.jwks));
    const expired = await ctx.signToken({ expired: true });
    const r2 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: `Bearer ${expired}` } }),
      ctx.env
    );
    expect(r2.status).toBe(401);
  });

  it('returns 401 when token is missing sub claim', async () => {
    const app = makeTestApp();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(ctx.jwks));
    const noSub = await ctx.signToken({ sub: null });

    const res = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: `Bearer ${noSub}` } }),
      ctx.env
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Token missing subject claim' });
  });

  it('returns 403 when user lacks required role or roles claim is non-array or user is unset', async () => {
    const app = makeTestApp();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    // User unset
    const r0 = await app.fetch(new Request('http://localhost/role-only'), ctx.env);
    expect(r0.status).toBe(403);

    // Non-admin role
    fetchMock.mockResolvedValueOnce(Response.json(ctx.jwks));
    const viewerToken = await ctx.signToken({ roles: ['viewer'] });
    const r1 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: `Bearer ${viewerToken}` } }),
      ctx.env
    );
    expect(r1.status).toBe(403);

    // Non-array roles claim
    fetchMock.mockResolvedValueOnce(Response.json(ctx.jwks));
    const weirdRoles = await ctx.signToken({ roles: 'admin' });
    const r2 = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: `Bearer ${weirdRoles}` } }),
      ctx.env
    );
    expect(r2.status).toBe(403);
  });

  it('allows valid RS256 admin token and populates c.get("user")', async () => {
    const app = makeTestApp();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(ctx.jwks));
    const token = await ctx.signToken({ sub: 'auth0|guha', roles: ['admin', 123] });

    const res = await app.fetch(
      new Request('http://localhost/protected', { headers: { Authorization: `Bearer ${token}` } }),
      ctx.env
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { sub: string; roles: string[] } };
    expect(body.user.sub).toBe('auth0|guha');
    expect(body.user.roles).toEqual(['admin']);
  });

  it('getAuth0User falls back gracefully when M2M credentials are missing or Auth0 fails', async () => {
    // Missing credentials -> immediate fallback
    const fb1 = await getAuth0User(ctx.env, 'user-no-creds');
    expect(fb1.name).toBe('Guhaprasaanth Nandagopal');

    const m2mEnv = {
      ...ctx.env,
      AUTH0_TOKEN_URL: TEST_TOKEN_URL,
      AUTH0_CLIENT_ID: 'cid',
      AUTH0_CLIENT_SECRET: 'csec',
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch');

    // Token endpoint 500 (also verifies derived default tokenUrl + mgmtAudience when unset)
    const derivedM2mEnv = {
      ...ctx.env,
      AUTH0_CLIENT_ID: 'cid',
      AUTH0_CLIENT_SECRET: 'csec',
    };
    fetchMock.mockResolvedValueOnce(new Response('err', { status: 500 }));
    const fb2 = await getAuth0User(derivedM2mEnv, 'user-token-500');
    expect(fb2.user_id).toBe('user-token-500');

    // Token endpoint missing access_token (with explicit tokenUrl + mgmtAudience)
    fetchMock.mockResolvedValueOnce(Response.json({}));
    const fb3 = await getAuth0User(
      { ...m2mEnv, AUTH0_MGMT_AUDIENCE: 'https://guhaprasaanth.auth0.com/api/v2/' },
      'user-no-access-token'
    );
    expect(fb3.user_id).toBe('user-no-access-token');

    // Token succeeds, user lookup 404
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: 'm2m-tok-1' }))
      .mockResolvedValueOnce(new Response('not found', { status: 404 }));
    const fb4 = await getAuth0User(m2mEnv, 'user-404');
    expect(fb4.user_id).toBe('user-404');

    // Cached token reused, user lookup throws network error
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    const fb5 = await getAuth0User(m2mEnv, 'user-net-err');
    expect(fb5.user_id).toBe('user-net-err');

    // Cached token reused, user lookup succeeds & caches profile
    fetchMock.mockResolvedValueOnce(
      Response.json({ user_id: 'user-ok', name: 'Guha', picture: 'https://img/p.png' })
    );
    const p1 = await getAuth0User(m2mEnv, 'user-ok');
    expect(p1.name).toBe('Guha');
    // Second call hits cache (no fetch call)
    const p2 = await getAuth0User(m2mEnv, 'user-ok');
    expect(p2.name).toBe('Guha');
    expect(fetchMock).toHaveBeenCalledTimes(6);

    // Exercise authorCache eviction (>100 unique users)
    for (let i = 0; i < 105; i++) {
      fetchMock.mockResolvedValueOnce(
        Response.json({ user_id: `u-${i}`, name: `User ${i}`, picture: '' })
      );
      const u = await getAuth0User(m2mEnv, `u-${i}`);
      expect(u.name).toBe(`User ${i}`);
    }
  });
});
