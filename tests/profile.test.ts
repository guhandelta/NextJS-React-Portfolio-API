import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('Profile & Now API integration (/api/v1/profile)', () => {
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

  const sampleProfile = {
    name: 'Guhaprasaanth Nandagopal',
    headline: 'UI Engineer & Python Builder',
    subheadline: '10+ years building crisp UIs & APIs',
    bio: 'Building at the intersection of UI and Python.',
    tracks: [
      { title: 'UI', summary: 'React & Next.js', skills: ['React', 'Next.js'] },
    ],
    nowItems: [
      { category: 'building', label: 'Workers API', detail: 'Migrating to Hono + D1' },
    ],
    socials: [
      { label: 'YouTube', url: 'https://www.youtube.com/@guhandelta', handle: '@guhandelta' },
    ],
    openTo: 'Senior/Staff UI roles',
  };

  it('returns 404 before initialization, then supports PUT upsert, GET, /now, and PATCH', async () => {
    expect((await app.fetch(new Request('http://localhost/api/v1/profile'), ctx.env)).status).toBe(404);
    expect((await app.fetch(new Request('http://localhost/api/v1/profile/now'), ctx.env)).status).toBe(404);

    // PATCH before initialization -> 404
    const earlyPatch = await app.fetch(
      new Request('http://localhost/api/v1/profile', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ headline: 'New' }),
      }),
      ctx.env
    );
    expect(earlyPatch.status).toBe(404);

    // PUT upsert creates profile on fresh DB
    const put1 = await app.fetch(
      new Request('http://localhost/api/v1/profile', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(sampleProfile),
      }),
      ctx.env
    );
    expect(put1.status).toBe(200);
    expect(((await put1.json()) as { name: string }).name).toBe(sampleProfile.name);

    // PUT upsert updates existing profile (with openTo omitted -> null)
    const { openTo: _omit, ...withoutOpenTo } = sampleProfile;
    const put2 = await app.fetch(
      new Request('http://localhost/api/v1/profile', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ ...withoutOpenTo, headline: 'Updated Headline' }),
      }),
      ctx.env
    );
    expect(put2.status).toBe(200);
    expect(((await put2.json()) as { openTo: string | null }).openTo).toBeNull();

    // GET /profile & GET /profile/now
    const getRes = await app.fetch(new Request('http://localhost/api/v1/profile'), ctx.env);
    expect(getRes.status).toBe(200);
    expect(((await getRes.json()) as { headline: string }).headline).toBe('Updated Headline');

    const nowRes = await app.fetch(new Request('http://localhost/api/v1/profile/now'), ctx.env);
    expect(nowRes.status).toBe(200);
    expect(((await nowRes.json()) as { nowItems: unknown[] }).nowItems).toHaveLength(1);

    // PATCH updates single field
    const patchRes = await app.fetch(
      new Request('http://localhost/api/v1/profile', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ openTo: 'Open to consulting' }),
      }),
      ctx.env
    );
    expect(patchRes.status).toBe(200);
    expect(((await patchRes.json()) as { openTo: string }).openTo).toBe('Open to consulting');

    // Empty PATCH rejected with 400
    const emptyPatch = await app.fetch(
      new Request('http://localhost/api/v1/profile', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({}),
      }),
      ctx.env
    );
    expect(emptyPatch.status).toBe(400);
  });
});
