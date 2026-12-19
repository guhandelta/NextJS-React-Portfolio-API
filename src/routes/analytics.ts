import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { count, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { blogComments, blogs, pageVisits, playgroundDemos, portfolios } from '../db/schema';
import { checkJWT, checkRole } from '../middleware/auth';
import { rateLimit } from '../middleware/rate-limit';
import type { AppEnv } from '../types';

const visitSchema = z.object({
  path: z.string().trim().min(1).max(160),
});

const EXCLUDED_PATH_PREFIXES = /^\/(admin|callback|owner|secret|api|blogs)(\/|$)/i;
const EDIT_PATH_SUFFIX = /\/edit$/i;
const SAFE_PATH_PATTERN = /^\/[A-Za-z0-9/_.-]*$/;

/**
 * Normalizes a client-reported page path for privacy-friendly daily visit counting.
 * Returns `null` for malformed paths, admin/internal routes, and edit screens.
 */
export function normalizeVisitPath(rawPath: string): string | null {
  const base = rawPath.split(/[?#]/)[0].trim();
  if (!base.startsWith('/') || !SAFE_PATH_PATTERN.test(base)) {
    return null;
  }

  const normalized = base.length > 1 ? base.replace(/\/+$/, '') : '/';
  if (EXCLUDED_PATH_PREFIXES.test(normalized) || EDIT_PATH_SUFFIX.test(normalized)) {
    return null;
  }
  return normalized;
}

function getUtcDateOffset(daysOffset: number, baseDate: Date = new Date()): string {
  const d = new Date(
    Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate() + daysOffset)
  );
  return d.toISOString().slice(0, 10);
}

export const analyticsRoute = new Hono<AppEnv>()
  .post(
    '/visit',
    rateLimit({ prefix: 'analytics-visit', limit: 60, windowSeconds: 60 }),
    zValidator('json', visitSchema),
    async (c) => {
      const { path } = c.req.valid('json');
      const normalized = normalizeVisitPath(path);
      if (!normalized) {
        return c.json({ ok: true, recorded: false });
      }

      const db = c.get('db');
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const updatedAt = now.toISOString();

      await db
        .insert(pageVisits)
        .values({ visitDate: today, path: normalized, count: 1, updatedAt })
        .onConflictDoUpdate({
          target: [pageVisits.visitDate, pageVisits.path],
          set: {
            count: sql`${pageVisits.count} + 1`,
            updatedAt,
          },
        });

      return c.json({ ok: true, recorded: true, path: normalized, date: today });
    }
  )
  .get('/stats', checkJWT, checkRole('admin'), async (c) => {
    const db = c.get('db');
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const last7Dates = Array.from({ length: 7 }, (_, i) => getUtcDateOffset(i - 6, now));
    const last7Cutoff = last7Dates[0];
    const last30Cutoff = getUtcDateOffset(-29, now);

    const [visitRows, blogRows, commentCountRows, portfolioRows, playgroundCountRows] =
      await Promise.all([
        db.select().from(pageVisits),
        db.select().from(blogs).where(ne(blogs.status, 'deleted')),
        db.select({ value: count() }).from(blogComments),
        db.select().from(portfolios),
        db.select({ value: count() }).from(playgroundDemos),
      ]);

    let totalVisits = 0;
    let todayVisits = 0;
    let last7DaysVisits = 0;
    let last30DaysVisits = 0;
    const byDate = new Map<string, number>();
    const byPath = new Map<string, number>();

    for (const row of visitRows) {
      totalVisits += row.count;
      if (row.visitDate === today) {
        todayVisits += row.count;
      }
      if (row.visitDate >= last7Cutoff) {
        last7DaysVisits += row.count;
      }
      if (row.visitDate >= last30Cutoff) {
        last30DaysVisits += row.count;
      }
      byDate.set(row.visitDate, (byDate.get(row.visitDate) ?? 0) + row.count);
      byPath.set(row.path, (byPath.get(row.path) ?? 0) + row.count);
    }

    const dailySeries = last7Dates.map((date) => ({
      date,
      count: byDate.get(date) ?? 0,
    }));

    const topPages = Array.from(byPath.entries())
      .map(([path, hits]) => ({ path, count: hits }))
      .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
      .slice(0, 6);

    let publishedBlogs = 0;
    let draftBlogs = 0;
    const uniqueBlogTags = new Set<string>();
    for (const post of blogRows) {
      if (post.status === 'published') {
        publishedBlogs += 1;
      } else {
        draftBlogs += 1;
      }
      for (const tag of post.tags) {
        uniqueBlogTags.add(tag.toLowerCase());
      }
    }

    let currentRoles = 0;
    const uniqueCompanies = new Set<string>();
    const uniqueTech = new Set<string>();
    for (const entry of portfolioRows) {
      if (!entry.endDate) {
        currentRoles += 1;
      }
      uniqueCompanies.add(entry.company.toLowerCase());
      for (const tech of entry.techStack) {
        uniqueTech.add(tech.toLowerCase());
      }
    }

    return c.json({
      visits: {
        total: totalVisits,
        today: todayVisits,
        last7Days: last7DaysVisits,
        last30Days: last30DaysVisits,
        dailySeries,
        topPages,
      },
      blogs: {
        total: blogRows.length,
        published: publishedBlogs,
        drafts: draftBlogs,
        totalComments: commentCountRows[0]?.value ?? 0,
        uniqueTags: uniqueBlogTags.size,
      },
      portfolios: {
        total: portfolioRows.length,
        currentRoles,
        uniqueCompanies: uniqueCompanies.size,
        uniqueTechCount: uniqueTech.size,
      },
      playground: {
        total: playgroundCountRows[0]?.value ?? 0,
      },
      generatedAt: now.toISOString(),
    });
  });
