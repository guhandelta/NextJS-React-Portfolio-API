import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { blogs } from '../db/schema';
import { buildPortfolioContext } from '../lib/ai-context';
import { rateLimit } from '../middleware/rate-limit';
import type { AppEnv } from '../types';

const DEFAULT_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';
const TLDR_TTL_SECONDS = 7 * 86_400; // 7 days

const STARTER_PROMPTS = [
  'Summarize Guha’s experience across React/Next.js and Python.',
  'What frontend architecture and fintech/healthcare projects has he shipped?',
  'What topics does he teach on his @guhandelta YouTube channel?',
  'What is he currently building and learning?',
];

const askSchema = z.object({
  question: z.string().trim().min(2).max(600),
  stream: z.boolean().default(false),
});

const roleFitSchema = z.object({
  jobDescription: z.string().trim().min(20).max(4000),
  roleFocus: z.enum(['ui', 'python', 'fullstack']).optional(),
});

const tldrSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

const roleFitResponseSchema = z.object({
  score: z.number().min(0).max(100),
  verdict: z.string().min(1),
  matchingHighlights: z.array(z.string()).max(6),
  techOverlap: z.array(z.string()).max(20),
  honestGaps: z.array(z.string()).max(5),
});

const tldrResponseSchema = z.object({
  bullets: z.array(z.string().min(1)).min(1).max(5),
  keyTopics: z.array(z.string().min(1)).max(8),
});

function extractAiText(result: unknown): string {
  if (typeof result === 'string') return result;
  if (result && typeof result === 'object' && 'response' in result) {
    const val = (result as { response?: unknown }).response;
    if (typeof val === 'string') return val;
  }
  return '';
}

/** Extracts and Zod-validates the first JSON object from an LLM response (stripping code fences). */
function parseJsonFromLlm<T>(raw: string, schema: z.ZodSchema<T>): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const validated = schema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export const aiRoute = new Hono<AppEnv>()
  .get('/prompts', (c) => {
    return c.json({ prompts: STARTER_PROMPTS });
  })
  .post(
    '/ask',
    rateLimit({ prefix: 'ai-ask', limit: 20, windowSeconds: 600 }),
    zValidator('json', askSchema),
    async (c) => {
      const db = c.get('db');
      const { question, stream } = c.req.valid('json');
      const model = (c.env.AI_MODEL || DEFAULT_AI_MODEL) as keyof AiModels;
      const context = await buildPortfolioContext(db, c.env);

      const messages = [
        {
          role: 'system',
          content: [
            'You are the portfolio assistant for Guhaprasaanth Nandagopal (@guhandelta).',
            'Answer ONLY using the grounded portfolio context below. Never invent employers, dates, or credentials.',
            'Keep answers concise, concrete, and helpful for recruiters or engineers.',
            '',
            context.promptContext,
          ].join('\n'),
        },
        { role: 'user', content: question },
      ];

      try {
        if (stream) {
          const aiStream = await c.env.AI.run(model, {
            messages,
            stream: true,
            max_tokens: 450,
          });

          // Use `c.body` (not `new Response`) so Hono preserves CORS and X-RateLimit-* headers
          return c.body(aiStream as ReadableStream, 200, {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-cache',
          });
        }

        const result = await c.env.AI.run(model, {
          messages,
          max_tokens: 450,
        });

        const answer = extractAiText(result).trim();
        return c.json({
          answer,
          model,
          citations: context.citations.slice(0, 6),
        });
      } catch (err) {
        console.error(
          JSON.stringify({
            level: 'error',
            msg: 'Workers AI /ask failed',
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return c.json({ error: 'AI service is temporarily unavailable' }, 503);
      }
    }
  )
  .post(
    '/role-fit',
    rateLimit({ prefix: 'ai-role-fit', limit: 10, windowSeconds: 600 }),
    zValidator('json', roleFitSchema),
    async (c) => {
      const db = c.get('db');
      const { jobDescription, roleFocus } = c.req.valid('json');
      const model = (c.env.AI_MODEL || DEFAULT_AI_MODEL) as keyof AiModels;
      const context = await buildPortfolioContext(db, c.env);

      // Word-boundary matching prevents false positives like "SSE" matching inside "assembly"
      const deterministicOverlap = context.allTechStack.filter((tech) => {
        const escaped = tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i').test(jobDescription);
      });

      const messages = [
        {
          role: 'system',
          content: [
            'You evaluate how well Guhaprasaanth Nandagopal matches a job description based strictly on his portfolio.',
            'Return ONLY valid JSON matching: {"score": 0-100, "verdict": string, "matchingHighlights": string[], "techOverlap": string[], "honestGaps": string[]}.',
            roleFocus ? `Focus area requested: ${roleFocus}.` : '',
            '',
            context.promptContext,
          ]
            .filter(Boolean)
            .join('\n'),
        },
        {
          role: 'user',
          content: `Job description:\n${jobDescription}`,
        },
      ];

      try {
        const result = await c.env.AI.run(model, {
          messages,
          max_tokens: 500,
        });

        const parsed = parseJsonFromLlm(extractAiText(result), roleFitResponseSchema);
        if (parsed) {
          return c.json({
            ...parsed,
            relevantVideos: context.citations.filter((item) => item.type === 'video').slice(0, 3),
          });
        }

        // Clean deterministic fallback if the LLM returns non-JSON prose
        const fallbackScore = Math.min(95, 45 + deterministicOverlap.length * 10);
        return c.json({
          score: fallbackScore,
          verdict:
            deterministicOverlap.length > 0
              ? `Strong overlap on ${deterministicOverlap.slice(0, 5).join(', ')}.`
              : 'Review portfolio experience and @guhandelta demos for specific alignment.',
          matchingHighlights: context.citations
            .filter((item) => item.type === 'portfolio')
            .slice(0, 3)
            .map((item) => item.title),
          techOverlap: deterministicOverlap,
          honestGaps: ['Verify domain-specific requirements directly during technical discussion.'],
          relevantVideos: context.citations.filter((item) => item.type === 'video').slice(0, 3),
        });
      } catch (err) {
        console.error(
          JSON.stringify({
            level: 'error',
            msg: 'Workers AI /role-fit failed',
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return c.json({ error: 'AI service is temporarily unavailable' }, 503);
      }
    }
  )
  .post(
    '/tldr',
    rateLimit({ prefix: 'ai-tldr', limit: 30, windowSeconds: 600 }),
    zValidator('json', tldrSchema),
    async (c) => {
      const db = c.get('db');
      const { slug } = c.req.valid('json');

      const [blog] = await db
        .select()
        .from(blogs)
        .where(and(eq(blogs.slug, slug), eq(blogs.status, 'published')))
        .limit(1);

      if (!blog) {
        return c.json({ error: 'Blog not found' }, 404);
      }

      // Keying by `updatedAt` automatically invalidates the 7-day KV cache whenever the post is edited
      const cacheKey = `ai:tldr:${blog.slug}:${blog.updatedAt}`;
      try {
        const cachedRaw = await c.env.CACHE.get(cacheKey);
        if (cachedRaw) {
          const cachedParsed = tldrResponseSchema.safeParse(JSON.parse(cachedRaw));
          if (cachedParsed.success) {
            return c.json({
              slug: blog.slug,
              cached: true,
              ...cachedParsed.data,
            });
          }
        }
      } catch {
        // Ignore corrupt/failed KV read and regenerate
      }

      const model = (c.env.AI_MODEL || DEFAULT_AI_MODEL) as keyof AiModels;
      const plainText = stripHtml(blog.content).slice(0, 3000);

      try {
        const result = await c.env.AI.run(model, {
          messages: [
            {
              role: 'system',
              content:
                'Summarize the blog post into 3 crisp bullet takeaways and up to 5 key topics. Return ONLY JSON: {"bullets": string[], "keyTopics": string[]}.',
            },
            {
              role: 'user',
              content: `Title: ${blog.title}\nSubtitle: ${blog.subTitle}\nContent: ${plainText}`,
            },
          ],
          max_tokens: 300,
        });

        const parsed = parseJsonFromLlm(extractAiText(result), tldrResponseSchema) ?? {
          bullets: [blog.subTitle, plainText.slice(0, 160)].filter(Boolean),
          keyTopics: blog.tags,
        };

        try {
          await c.env.CACHE.put(cacheKey, JSON.stringify(parsed), {
            expirationTtl: TLDR_TTL_SECONDS,
          });
        } catch {
          // Non-fatal cache write failure
        }

        return c.json({
          slug: blog.slug,
          cached: false,
          ...parsed,
        });
      } catch (err) {
        console.error(
          JSON.stringify({
            level: 'error',
            msg: 'Workers AI /tldr failed',
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return c.json({ error: 'AI service is temporarily unavailable' }, 503);
      }
    }
  );
