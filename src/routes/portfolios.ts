import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { portfolios } from '../db/schema';
import { checkJWT, checkRole } from '../middleware/auth';
import type { AppEnv } from '../types';

const createPortfolioSchema = z.object({
  title: z.string().trim().min(1).max(128),
  company: z.string().trim().min(1).max(128),
  companyWebsite: z.string().trim().max(128).default(''),
  location: z.string().trim().min(1),
  jobTitle: z.string().trim().min(1),
  description: z.string().trim().min(1),
  startDate: z.string().trim().min(1),
  endDate: z.string().trim().nullable().optional(),
});

const updatePortfolioSchema = createPortfolioSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const portfoliosRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const db = c.get('db');
    const rows = await db
      .select()
      .from(portfolios)
      .orderBy(desc(portfolios.startDate), desc(portfolios.createdAt));
    return c.json(rows);
  })
  .get('/:id', async (c) => {
    const db = c.get('db');
    const id = c.req.param('id');
    const [row] = await db
      .select()
      .from(portfolios)
      .where(eq(portfolios.id, id))
      .limit(1);

    if (!row) {
      return c.json({ error: 'Portfolio not found' }, 404);
    }
    return c.json(row);
  })
  .post(
    '/',
    checkJWT,
    checkRole('admin'),
    zValidator('json', createPortfolioSchema),
    async (c) => {
      const db = c.get('db');
      const user = c.get('user')!;
      const body = c.req.valid('json');

      const [created] = await db
        .insert(portfolios)
        .values({
          id: crypto.randomUUID(),
          ...body,
          endDate: body.endDate ?? null,
          userId: user.sub,
          createdAt: new Date().toISOString(),
        })
        .returning();

      return c.json(created, 201);
    }
  )
  .patch(
    '/:id',
    checkJWT,
    checkRole('admin'),
    zValidator('json', updatePortfolioSchema),
    async (c) => {
      const db = c.get('db');
      const id = c.req.param('id');
      const body = c.req.valid('json');

      const [updated] = await db
        .update(portfolios)
        .set(body)
        .where(eq(portfolios.id, id))
        .returning();

      if (!updated) {
        return c.json({ error: 'Portfolio not found' }, 404);
      }
      return c.json(updated);
    }
  )
  .delete('/:id', checkJWT, checkRole('admin'), async (c) => {
    const db = c.get('db');
    const id = c.req.param('id');

    const [deleted] = await db
      .delete(portfolios)
      .where(eq(portfolios.id, id))
      .returning({ id: portfolios.id });

    if (!deleted) {
      return c.json({ error: 'Portfolio not found' }, 404);
    }
    return c.json({ id: deleted.id });
  });
