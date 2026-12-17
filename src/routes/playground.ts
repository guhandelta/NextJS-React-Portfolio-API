import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { asc, desc, eq } from 'drizzle-orm';
import slugify from 'slugify';
import { z } from 'zod';
import { playgroundDemos } from '../db/schema';
import { checkJWT, checkRole } from '../middleware/auth';
import type { AppEnv } from '../types';

const createDemoSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  category: z.enum(['ui', 'python', 'fullstack', 'animation']),
  summary: z.string().trim().min(1).max(400),
  techStack: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  demoUrl: z.string().trim().url().nullable().optional(),
  codeUrl: z.string().trim().url().nullable().optional(),
  videoId: z.string().trim().min(5).max(32).nullable().optional(),
  previewMediaUrl: z.string().trim().url().nullable().optional(),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

const updateDemoSchema = createDemoSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.message.includes('UNIQUE constraint failed') ||
      (err.cause instanceof Error && err.cause.message.includes('UNIQUE constraint failed')))
  );
}

// Public reads use `/playground/:slug`; admin mutations use `/playground/:id`
export const playgroundRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const db = c.get('db');
    const category = c.req.query('category');
    const featuredParam = c.req.query('featured');

    const rows = await db
      .select()
      .from(playgroundDemos)
      .orderBy(asc(playgroundDemos.sortOrder), desc(playgroundDemos.createdAt));

    const filtered = rows.filter((row) => {
      if (category && row.category !== category) return false;
      if (featuredParam === 'true' && !row.featured) return false;
      if (featuredParam === 'false' && row.featured) return false;
      return true;
    });

    return c.json(filtered);
  })
  .get('/:slug', async (c) => {
    const db = c.get('db');
    const slug = c.req.param('slug');

    const [demo] = await db
      .select()
      .from(playgroundDemos)
      .where(eq(playgroundDemos.slug, slug))
      .limit(1);

    if (!demo) {
      return c.json({ error: 'Playground demo not found' }, 404);
    }

    return c.json(demo);
  })
  .post(
    '/',
    checkJWT,
    checkRole('admin'),
    zValidator('json', createDemoSchema),
    async (c) => {
      const db = c.get('db');
      const body = c.req.valid('json');
      const now = new Date().toISOString();
      const slug =
        body.slug ||
        slugify(body.title, { replacement: '-', lower: true, strict: true }) ||
        `demo-${crypto.randomUUID().slice(0, 6)}`;

      try {
        const [created] = await db
          .insert(playgroundDemos)
          .values({
            id: crypto.randomUUID(),
            slug,
            title: body.title,
            category: body.category,
            summary: body.summary,
            techStack: body.techStack,
            demoUrl: body.demoUrl ?? null,
            codeUrl: body.codeUrl ?? null,
            videoId: body.videoId ?? null,
            previewMediaUrl: body.previewMediaUrl ?? null,
            featured: body.featured,
            sortOrder: body.sortOrder,
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        return c.json(created, 201);
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return c.json({ error: 'A playground demo with this slug already exists' }, 409);
        }
        throw err;
      }
    }
  )
  .patch(
    '/:id',
    checkJWT,
    checkRole('admin'),
    zValidator('json', updateDemoSchema),
    async (c) => {
      const db = c.get('db');
      const id = c.req.param('id');
      const body = c.req.valid('json');

      try {
        const [updated] = await db
          .update(playgroundDemos)
          .set({
            ...body,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(playgroundDemos.id, id))
          .returning();

        if (!updated) {
          return c.json({ error: 'Playground demo not found' }, 404);
        }
        return c.json(updated);
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return c.json({ error: 'A playground demo with this slug already exists' }, 409);
        }
        throw err;
      }
    }
  )
  .delete('/:id', checkJWT, checkRole('admin'), async (c) => {
    const db = c.get('db');
    const id = c.req.param('id');

    const [deleted] = await db
      .delete(playgroundDemos)
      .where(eq(playgroundDemos.id, id))
      .returning({ id: playgroundDemos.id });

    if (!deleted) {
      return c.json({ error: 'Playground demo not found' }, 404);
    }
    return c.json({ id: deleted.id });
  });
