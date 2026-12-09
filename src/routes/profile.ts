import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { siteProfile } from '../db/schema';
import { checkJWT, checkRole } from '../middleware/auth';
import type { AppEnv } from '../types';

const trackSchema = z.object({
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(280),
  skills: z.array(z.string().trim().min(1).max(40)).max(20),
});

const nowItemSchema = z.object({
  category: z.enum(['building', 'learning', 'filming', 'exploring']),
  label: z.string().trim().min(1).max(120),
  detail: z.string().trim().min(1).max(320),
  url: z.string().trim().url().optional(),
});

const socialSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: z.string().trim().url(),
  handle: z.string().trim().max(60).optional(),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    headline: z.string().trim().min(1).max(160),
    subheadline: z.string().trim().min(1).max(280),
    bio: z.string().trim().min(1).max(2000),
    tracks: z.array(trackSchema).max(6),
    nowItems: z.array(nowItemSchema).max(10),
    socials: z.array(socialSchema).max(10),
    openTo: z.string().trim().max(280).nullable(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const profileRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const db = c.get('db');
    const [profile] = await db
      .select()
      .from(siteProfile)
      .where(eq(siteProfile.id, 'default'))
      .limit(1);

    if (!profile) {
      return c.json({ error: 'Profile not configured yet' }, 404);
    }

    return c.json(profile);
  })
  .get('/now', async (c) => {
    const db = c.get('db');
    const [profile] = await db
      .select({
        nowItems: siteProfile.nowItems,
        openTo: siteProfile.openTo,
        updatedAt: siteProfile.updatedAt,
      })
      .from(siteProfile)
      .where(eq(siteProfile.id, 'default'))
      .limit(1);

    if (!profile) {
      return c.json({ error: 'Now items not configured yet' }, 404);
    }

    return c.json(profile);
  })
  .patch(
    '/',
    checkJWT,
    checkRole('admin'),
    zValidator('json', updateProfileSchema),
    async (c) => {
      const db = c.get('db');
      const body = c.req.valid('json');

      const [updated] = await db
        .update(siteProfile)
        .set({
          ...body,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(siteProfile.id, 'default'))
        .returning();

      if (!updated) {
        return c.json({ error: 'Profile not found' }, 404);
      }

      return c.json(updated);
    }
  );
