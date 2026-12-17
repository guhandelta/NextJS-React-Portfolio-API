import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import slugify from 'slugify';
import { z } from 'zod';
import { blogComments, blogs } from '../db/schema';
import { checkJWT, checkRole, getAuth0User } from '../middleware/auth';
import { rateLimit } from '../middleware/rate-limit';
import type { AppEnv } from '../types';

const createBlogSchema = z.object({
  title: z.string().trim().min(1).max(128),
  subTitle: z.string().trim().min(1).max(128),
  content: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
  relatedVideoIds: z.array(z.string().trim().min(5).max(32)).max(10).default([]),
  status: z.enum(['draft', 'published', 'deleted']).optional(),
});

const updateBlogSchema = createBlogSchema
  .partial()
  .extend({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

// Fallback to 'post' when a title contains only punctuation/symbols
function makeBaseSlug(title: string): string {
  const base = slugify(title, { replacement: '-', lower: true, strict: true });
  return base || 'post';
}

export function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.message.includes('UNIQUE constraint failed') ||
      (err.cause instanceof Error && err.cause.message.includes('UNIQUE constraint failed')))
  );
}

const createCommentSchema = z.object({
  content: z.string().trim().min(2).max(2000),
  authorName: z.string().trim().min(1).max(80).optional(),
  authorPicture: z.string().trim().max(500).optional(),
});

function sanitizeAvatarUrl(url?: string): string {
  if (!url) return '';
  return /^https?:\/\/\S+$/i.test(url) ? url : '';
}

function resolveCommentAuthorName(
  bodyName: string | undefined,
  user: Record<string, unknown>
): string {
  if (bodyName) return bodyName;
  if (typeof user.name === 'string' && user.name.trim()) return user.name.trim();
  if (typeof user.nickname === 'string' && user.nickname.trim()) return user.nickname.trim();
  if (typeof user.email === 'string' && user.email.includes('@')) {
    return user.email.split('@')[0];
  }
  return 'Reader';
}

export const blogsRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const db = c.get('db');
    const tagFilter = c.req.query('tag')?.trim().toLowerCase();

    const rows = await db
      .select()
      .from(blogs)
      .where(eq(blogs.status, 'published'))
      .orderBy(desc(blogs.createdAt));

    const filtered = tagFilter
      ? rows.filter((b) => b.tags.some((t) => t.toLowerCase() === tagFilter))
      : rows;

    const uniqueUserIds = [...new Set(filtered.map((b) => b.userId))];
    const authorEntries = await Promise.all(
      uniqueUserIds.map(async (uid) => [uid, await getAuth0User(c.env, uid)] as const)
    );
    const authorMap = Object.fromEntries(authorEntries);

    return c.json(
      filtered.map((blog) => ({
        blog,
        author: authorMap[blog.userId],
      }))
    );
  })
  .get('/me', checkJWT, checkRole('admin'), async (c) => {
    const db = c.get('db');
    const user = c.get('user')!;
    const rows = await db
      .select()
      .from(blogs)
      .where(
        and(
          eq(blogs.userId, user.sub),
          inArray(blogs.status, ['draft', 'published'])
        )
      )
      .orderBy(desc(blogs.updatedAt));

    return c.json(rows);
  })
  // Public slug & ID lookups strictly filter to published posts so drafts/deleted posts never leak
  .get('/s/:slug/comments', async (c) => {
    const db = c.get('db');
    const slug = c.req.param('slug');
    const [blog] = await db
      .select({ id: blogs.id })
      .from(blogs)
      .where(and(eq(blogs.slug, slug), eq(blogs.status, 'published')))
      .limit(1);

    if (!blog) {
      return c.json({ error: 'Blog not found' }, 404);
    }

    const rows = await db
      .select()
      .from(blogComments)
      .where(eq(blogComments.blogId, blog.id))
      .orderBy(asc(blogComments.createdAt));

    return c.json(rows);
  })
  .post(
    '/s/:slug/comments',
    checkJWT,
    rateLimit({ prefix: 'blog-comment', limit: 10, windowSeconds: 600 }),
    zValidator('json', createCommentSchema),
    async (c) => {
      const db = c.get('db');
      const user = c.get('user')!;
      const slug = c.req.param('slug');
      const body = c.req.valid('json');

      const [blog] = await db
        .select({ id: blogs.id })
        .from(blogs)
        .where(and(eq(blogs.slug, slug), eq(blogs.status, 'published')))
        .limit(1);

      if (!blog) {
        return c.json({ error: 'Blog not found' }, 404);
      }

      const now = new Date().toISOString();
      const authorName = resolveCommentAuthorName(body.authorName, user);
      const authorPicture = sanitizeAvatarUrl(
        body.authorPicture || (typeof user.picture === 'string' ? user.picture : undefined)
      );

      const [created] = await db
        .insert(blogComments)
        .values({
          id: crypto.randomUUID(),
          blogId: blog.id,
          userId: user.sub,
          authorName,
          authorPicture,
          content: body.content,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return c.json(created, 201);
    }
  )
  .delete('/comments/:commentId', checkJWT, async (c) => {
    const db = c.get('db');
    const user = c.get('user')!;
    const commentId = c.req.param('commentId');

    const [existing] = await db
      .select()
      .from(blogComments)
      .where(eq(blogComments.id, commentId))
      .limit(1);

    if (!existing) {
      return c.json({ error: 'Comment not found' }, 404);
    }

    const isOwner = existing.userId === user.sub;
    const isAdmin = user.roles.includes('admin');
    if (!isOwner && !isAdmin) {
      return c.json({ error: 'You are not authorized to delete this comment' }, 403);
    }

    await db.delete(blogComments).where(eq(blogComments.id, commentId));
    return c.json({ id: existing.id });
  })
  .get('/s/:slug', async (c) => {
    const db = c.get('db');
    const slug = c.req.param('slug');
    const [blog] = await db
      .select()
      .from(blogs)
      .where(and(eq(blogs.slug, slug), eq(blogs.status, 'published')))
      .limit(1);

    if (!blog) {
      return c.json({ error: 'Blog not found' }, 404);
    }

    const author = await getAuth0User(c.env, blog.userId);
    return c.json({ blog, author });
  })
  .get('/:id', async (c) => {
    const db = c.get('db');
    const id = c.req.param('id');
    const [blog] = await db
      .select()
      .from(blogs)
      .where(and(eq(blogs.id, id), eq(blogs.status, 'published')))
      .limit(1);

    if (!blog) {
      return c.json({ error: 'Blog not found' }, 404);
    }
    return c.json(blog);
  })
  .post(
    '/',
    checkJWT,
    checkRole('admin'),
    zValidator('json', createBlogSchema),
    async (c) => {
      const db = c.get('db');
      const user = c.get('user')!;
      const body = c.req.valid('json');
      const now = new Date().toISOString();

      const slug =
        body.status === 'published'
          ? `${makeBaseSlug(body.title)}-${crypto.randomUUID().slice(0, 6)}`
          : null;

      try {
        const [created] = await db
          .insert(blogs)
          .values({
            id: crypto.randomUUID(),
            slug,
            title: body.title,
            subTitle: body.subTitle,
            content: body.content,
            tags: body.tags,
            relatedVideoIds: body.relatedVideoIds,
            status: body.status ?? 'draft',
            userId: user.sub,
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        return c.json(created, 201);
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return c.json({ error: 'A blog with this slug already exists' }, 409);
        }
        throw err;
      }
    }
  )
  .patch(
    '/:id',
    checkJWT,
    checkRole('admin'),
    zValidator('json', updateBlogSchema),
    async (c) => {
      const db = c.get('db');
      const id = c.req.param('id');
      const body = c.req.valid('json');

      const [existing] = await db
        .select()
        .from(blogs)
        .where(eq(blogs.id, id))
        .limit(1);

      if (!existing) {
        return c.json({ error: 'Blog not found' }, 404);
      }

      // Auto-generate a unique slug the first time a draft transitions to published
      let nextSlug = body.slug ?? existing.slug;
      if (body.status === 'published' && !nextSlug) {
        const candidate = makeBaseSlug(body.title ?? existing.title);
        const [conflict] = await db
          .select({ id: blogs.id })
          .from(blogs)
          .where(eq(blogs.slug, candidate))
          .limit(1);
        nextSlug = conflict
          ? `${candidate}-${crypto.randomUUID().slice(0, 6)}`
          : candidate;
      }

      try {
        const [updated] = await db
          .update(blogs)
          .set({
            ...body,
            slug: nextSlug,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(blogs.id, id))
          .returning();

        return c.json(updated);
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return c.json({ error: 'A blog with this slug already exists' }, 409);
        }
        throw err;
      }
    }
  );
