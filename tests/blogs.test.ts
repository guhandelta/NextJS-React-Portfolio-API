import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/index';
import { isUniqueConstraintError } from '../src/routes/blogs';
import { createTestContext, type TestContext } from './helpers/test-env';

describe('Blogs API integration (/api/v1/blogs)', () => {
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

  it('prevents draft leaks, supports publishing, slug deduplication, and ?tag= filtering', async () => {
    // 1. Create a draft blog
    const draftRes = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'React Architecture',
          subTitle: 'Modern patterns',
          content: '<p>Hello</p>',
          tags: ['ui', 'react'],
        }),
      }),
      ctx.env
    );
    expect(draftRes.status).toBe(201);
    const draft = (await draftRes.json()) as { id: string; slug: string | null; status: string };
    expect(draft.status).toBe('draft');
    expect(draft.slug).toBeNull();

    // Draft must NOT be visible publicly by ID or in list
    expect((await app.fetch(new Request(`http://localhost/api/v1/blogs/${draft.id}`), ctx.env)).status).toBe(404);
    expect(await (await app.fetch(new Request('http://localhost/api/v1/blogs'), ctx.env)).json()).toEqual([]);

    // Draft IS visible in /me for admin
    const meRes = await app.fetch(
      new Request('http://localhost/api/v1/blogs/me', {
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      ctx.env
    );
    expect(meRes.status).toBe(200);
    expect((await meRes.json()) as unknown[]).toHaveLength(1);

    // 2. Publish the draft -> auto-generates clean slug
    const pubRes = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/${draft.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'published' }),
      }),
      ctx.env
    );
    expect(pubRes.status).toBe(200);
    const published = (await pubRes.json()) as { id: string; slug: string };
    expect(published.slug).toBe('react-architecture');

    // Now visible publicly by ID, by slug, and in ?tag=ui
    expect((await app.fetch(new Request(`http://localhost/api/v1/blogs/${draft.id}`), ctx.env)).status).toBe(200);
    const bySlug = await app.fetch(
      new Request('http://localhost/api/v1/blogs/s/react-architecture'),
      ctx.env
    );
    expect(bySlug.status).toBe(200);
    expect(((await bySlug.json()) as { blog: { id: string } }).blog.id).toBe(draft.id);

    const byTag = await app.fetch(new Request('http://localhost/api/v1/blogs?tag=UI'), ctx.env);
    expect((await byTag.json()) as unknown[]).toHaveLength(1);
    const byOtherTag = await app.fetch(new Request('http://localhost/api/v1/blogs?tag=python'), ctx.env);
    expect((await byOtherTag.json()) as unknown[]).toEqual([]);

    // 3. Create a second draft with the exact same title and publish -> auto-suffixes slug on conflict
    const dupDraftRes = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'React Architecture',
          subTitle: 'Part 2',
          content: '<p>More</p>',
        }),
      }),
      ctx.env
    );
    const dupDraft = (await dupDraftRes.json()) as { id: string };

    const dupPubRes = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/${dupDraft.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'published' }),
      }),
      ctx.env
    );
    expect(dupPubRes.status).toBe(200);
    const dupPub = (await dupPubRes.json()) as { slug: string };
    expect(dupPub.slug).toMatch(/^react-architecture-[a-f0-9]{6}$/);

    // 4. Explicit conflicting slug on PATCH -> 409 Conflict
    const conflictRes = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/${dupDraft.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ slug: 'react-architecture' }),
      }),
      ctx.env
    );
    expect(conflictRes.status).toBe(409);

    // 5. Punctuation-only title published directly -> falls back to 'post-xxxxxx'
    const punctRes = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: '!!!',
          subTitle: 'Symbols',
          content: '<p>Test</p>',
          status: 'published',
        }),
      }),
      ctx.env
    );
    expect(punctRes.status).toBe(201);
    const punct = (await punctRes.json()) as { slug: string };
    expect(punct.slug).toMatch(/^post-[a-f0-9]{6}$/);
  });

  it('handles 404, empty PATCH, and DB error propagation cleanly', async () => {
    expect((await app.fetch(new Request('http://localhost/api/v1/blogs/s/missing'), ctx.env)).status).toBe(404);

    const emptyPatch = await app.fetch(
      new Request('http://localhost/api/v1/blogs/missing', {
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

    const missingPatch = await app.fetch(
      new Request('http://localhost/api/v1/blogs/missing', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Nope' }),
      }),
      ctx.env
    );
    expect(missingPatch.status).toBe(404);

    // Simulate unique constraint error on POST (via cause) & non-unique DB error on POST/PATCH
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const uniquePostEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          return {
            bind() {
              return {
                all() {
                  throw new Error('UNIQUE constraint failed: blogs.slug');
                },
                raw() {
                  throw new Error('UNIQUE constraint failed: blogs.slug');
                },
              };
            },
          };
        },
      } as unknown as D1Database,
    };
    const r409 = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'Collision',
          subTitle: 'Sub',
          content: 'Body',
          status: 'published',
        }),
      }),
      uniquePostEnv
    );
    expect(r409.status).toBe(409);

    expect(isUniqueConstraintError('non-error')).toBe(false);
    expect(isUniqueConstraintError(new Error('plain error'))).toBe(false);
    expect(isUniqueConstraintError(new Error('UNIQUE constraint failed'))).toBe(true);
    expect(
      isUniqueConstraintError(new Error('Failed query', { cause: new Error('UNIQUE constraint failed') }))
    ).toBe(true);
    const genericErrEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          return {
            bind() {
              return {
                all() {
                  throw new Error('disk full');
                },
              };
            },
          };
        },
      } as unknown as D1Database,
    };
    const r500 = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Err', subTitle: 'Sub', content: 'Body' }),
      }),
      genericErrEnv
    );
    expect(r500.status).toBe(500);

    // Non-unique DB error during PATCH update
    let patchCalls = 0;
    const patchErrEnv = {
      ...ctx.env,
      DB: {
        prepare() {
          return {
            bind() {
              patchCalls += 1;
              if (patchCalls === 1) {
                return {
                  raw() {
                    return Promise.resolve([
                      ['b-1', 'old-slug', 'Old', 'Sub', 'Body', '[]', '[]', 'auth0|guha', 'draft', '2026-01-01', '2026-01-01'],
                    ]);
                  },
                };
              }
              return {
                raw() {
                  throw new Error('write timeout');
                },
              };
            },
          };
        },
      } as unknown as D1Database,
    };
    const rPatch500 = await app.fetch(
      new Request('http://localhost/api/v1/blogs/b-1', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: 'Boom' }),
      }),
      patchErrEnv
    );
    expect(rPatch500.status).toBe(500);
    expect(errSpy).toHaveBeenCalled();
  });

  it('supports public reading, authenticated commenting (email/password & OAuth), and author/admin deletion', async () => {
    const createRes = await app.fetch(
      new Request('http://localhost/api/v1/blogs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: 'Commenting Guide',
          subTitle: 'Let readers discuss',
          content: '<p>Hello readers</p>',
          status: 'published',
        }),
      }),
      ctx.env
    );
    const createdBlog = (await createRes.json()) as { id: string; slug: string };

    // 404 for comments on unknown slug (GET)
    expect(
      (await app.fetch(new Request('http://localhost/api/v1/blogs/s/no-such-slug/comments'), ctx.env)).status
    ).toBe(404);

    // Unauthenticated POST rejected with 401
    expect(
      (
        await app.fetch(
          new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ content: 'Nice post!' }),
          }),
          ctx.env
        )
      ).status
    ).toBe(401);

    // Regular non-admin users (email/password & OAuth) can comment
    const readerToken1 = await ctx.signToken({
      sub: 'auth0|email-reader-1',
      roles: [],
      extraClaims: { name: 'Jane Reader', picture: 'https://cdn.example.com/jane.jpg' },
    });
    const readerToken2 = await ctx.signToken({
      sub: 'google-oauth2|oauth-reader-2',
      roles: [],
      extraClaims: { nickname: 'alexdev' },
    });
    const emailOnlyToken = await ctx.signToken({
      sub: 'auth0|email-only',
      roles: [],
      extraClaims: { email: 'sam@example.com' },
    });
    const minimalToken = await ctx.signToken({
      sub: 'auth0|minimal',
      roles: [],
    });

    // POST to nonexistent slug returns 404
    expect(
      (
        await app.fetch(
          new Request('http://localhost/api/v1/blogs/s/missing-slug/comments', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${readerToken1}`,
              'cf-connecting-ip': '10.9.0.1',
            },
            body: JSON.stringify({ content: 'Should 404' }),
          }),
          ctx.env
        )
      ).status
    ).toBe(404);

    // 1. Reader with JWT name + valid picture
    const c1Res = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${readerToken1}`,
          'cf-connecting-ip': '10.9.0.2',
        },
        body: JSON.stringify({ content: 'Great breakdown!' }),
      }),
      ctx.env
    );
    expect(c1Res.status).toBe(201);
    const c1 = (await c1Res.json()) as { id: string; authorName: string; authorPicture: string };
    expect(c1.authorName).toBe('Jane Reader');
    expect(c1.authorPicture).toBe('https://cdn.example.com/jane.jpg');

    // 2. Reader with explicit body authorName + unsafe picture stripped
    const c2Res = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${readerToken2}`,
          'cf-connecting-ip': '10.9.0.3',
        },
        body: JSON.stringify({
          content: 'Loved the examples!',
          authorName: 'Alex OAuth',
          authorPicture: 'javascript:alert(1)',
        }),
      }),
      ctx.env
    );
    expect(c2Res.status).toBe(201);
    const c2 = (await c2Res.json()) as { id: string; authorName: string; authorPicture: string };
    expect(c2.authorName).toBe('Alex OAuth');
    expect(c2.authorPicture).toBe('');

    // 3. Nickname fallback, email prefix fallback, and default 'Reader' fallback
    const cNick = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${readerToken2}`,
          'cf-connecting-ip': '10.9.0.4',
        },
        body: JSON.stringify({ content: 'Nickname fallback test' }),
      }),
      ctx.env
    );
    expect(((await cNick.json()) as { authorName: string }).authorName).toBe('alexdev');

    const cEmail = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${emailOnlyToken}`,
          'cf-connecting-ip': '10.9.0.5',
        },
        body: JSON.stringify({ content: 'Email prefix fallback test' }),
      }),
      ctx.env
    );
    expect(((await cEmail.json()) as { authorName: string }).authorName).toBe('sam');

    const cDefault = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${minimalToken}`,
          'cf-connecting-ip': '10.9.0.6',
        },
        body: JSON.stringify({ content: 'Default reader fallback test' }),
      }),
      ctx.env
    );
    expect(((await cDefault.json()) as { authorName: string }).authorName).toBe('Reader');

    // Public GET returns all 5 comments in chronological order
    const listRes = await app.fetch(
      new Request(`http://localhost/api/v1/blogs/s/${createdBlog.slug}/comments`),
      ctx.env
    );
    expect(listRes.status).toBe(200);
    expect(((await listRes.json()) as Array<{ id: string }>)).toHaveLength(5);

    // DELETE: 404 on missing, 403 for other non-admin, 200 for owner & admin
    expect(
      (
        await app.fetch(
          new Request('http://localhost/api/v1/blogs/comments/does-not-exist', {
            method: 'DELETE',
            headers: { authorization: `Bearer ${readerToken1}` },
          }),
          ctx.env
        )
      ).status
    ).toBe(404);

    expect(
      (
        await app.fetch(
          new Request(`http://localhost/api/v1/blogs/comments/${c1.id}`, {
            method: 'DELETE',
            headers: { authorization: `Bearer ${readerToken2}` },
          }),
          ctx.env
        )
      ).status
    ).toBe(403);

    expect(
      (
        await app.fetch(
          new Request(`http://localhost/api/v1/blogs/comments/${c1.id}`, {
            method: 'DELETE',
            headers: { authorization: `Bearer ${readerToken1}` },
          }),
          ctx.env
        )
      ).status
    ).toBe(200);

    expect(
      (
        await app.fetch(
          new Request(`http://localhost/api/v1/blogs/comments/${c2.id}`, {
            method: 'DELETE',
            headers: { authorization: `Bearer ${adminToken}` },
          }),
          ctx.env
        )
      ).status
    ).toBe(200);
  });
});
