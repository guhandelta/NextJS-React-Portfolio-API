import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('Portfolios API integration (/api/v1/portfolios)', () => {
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

  const samplePortfolio = {
    title: 'Senior UI Engineer',
    company: 'Discover Financial Services',
    companyWebsite: 'https://www.discover.com',
    location: 'Riverwoods, IL',
    jobTitle: 'Fullstack Developer',
    description: 'Built Next.js and Python Flask apps.',
    summary: 'Shipped Next.js + Python Flask web apps.',
    highlights: ['Led Next.js migration', 'Built Flask APIs'],
    techStack: ['Next.js', 'React', 'Python', 'Flask'],
    relatedVideoIds: ['abc12345'],
    startDate: '2019-12-15',
    endDate: '2020-07-01',
  };

  it('supports full CRUD lifecycle and ?tech= filtering', async () => {
    // Empty list initially
    const emptyRes = await app.fetch(new Request('http://localhost/api/v1/portfolios'), ctx.env);
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual([]);

    // Create portfolio
    const createRes = await app.fetch(
      new Request('http://localhost/api/v1/portfolios', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(samplePortfolio),
      }),
      ctx.env
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { id: string; userId: string; techStack: string[] };
    expect(created.id).toBeTruthy();
    expect(created.userId).toBe('auth0|guha');
    expect(created.techStack).toContain('Python');

    // Create second portfolio without optional summary/endDate
    const createRes2 = await app.fetch(
      new Request('http://localhost/api/v1/portfolios', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'React Dev',
          company: 'Barclaycard',
          location: 'NJ',
          jobTitle: 'React Dev',
          description: 'Built credit card UI.',
          techStack: ['React', 'TypeScript'],
          startDate: '2019-08-01',
        }),
      }),
      ctx.env
    );
    expect(createRes2.status).toBe(201);

    // Filter by tech (case-insensitive)
    const pyRes = await app.fetch(
      new Request('http://localhost/api/v1/portfolios?tech=python'),
      ctx.env
    );
    expect(pyRes.status).toBe(200);
    const pyList = (await pyRes.json()) as { id: string }[];
    expect(pyList).toHaveLength(1);
    expect(pyList[0].id).toBe(created.id);

    // Get by ID
    const getRes = await app.fetch(
      new Request(`http://localhost/api/v1/portfolios/${created.id}`),
      ctx.env
    );
    expect(getRes.status).toBe(200);

    // Patch
    const patchRes = await app.fetch(
      new Request(`http://localhost/api/v1/portfolios/${created.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Staff UI Engineer' }),
      }),
      ctx.env
    );
    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()) as { title: string };
    expect(updated.title).toBe('Staff UI Engineer');

    // Delete
    const delRes = await app.fetch(
      new Request(`http://localhost/api/v1/portfolios/${created.id}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({ id: created.id });
  });

  it('handles 400 validation, empty PATCH, and 404 missing IDs cleanly', async () => {
    const missingGet = await app.fetch(
      new Request('http://localhost/api/v1/portfolios/nonexistent'),
      ctx.env
    );
    expect(missingGet.status).toBe(404);

    // Empty PATCH rejected with 400 (never crashes Drizzle)
    const emptyPatch = await app.fetch(
      new Request('http://localhost/api/v1/portfolios/nonexistent', {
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

    // Valid PATCH on nonexistent ID -> 404
    const missingPatch = await app.fetch(
      new Request('http://localhost/api/v1/portfolios/nonexistent', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Updated' }),
      }),
      ctx.env
    );
    expect(missingPatch.status).toBe(404);

    // DELETE nonexistent ID -> 404
    const missingDel = await app.fetch(
      new Request('http://localhost/api/v1/portfolios/nonexistent', {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(missingDel.status).toBe(404);
  });
});
