import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types';

export interface RateLimitOptions {
  prefix: string;
  limit: number;
  windowSeconds: number;
}

function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;

  return 'local';
}

/**
 * Fixed-window per-IP rate limiter backed by Cloudflare KV.
 * Fails open on KV errors so transient cache outages never take down the API.
 */
export function rateLimit(options: RateLimitOptions): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const ip = getClientIp(c.req.raw);
    const bucket = Math.floor(Date.now() / (options.windowSeconds * 1000));
    const key = `ratelimit:${options.prefix}:${ip}:${bucket}`;

    let count = 0;
    try {
      const raw = await c.env.CACHE.get(key);
      count = raw ? Number.parseInt(raw, 10) || 0 : 0;

      if (count >= options.limit) {
        c.header('X-RateLimit-Limit', String(options.limit));
        c.header('X-RateLimit-Remaining', '0');
        c.header('Retry-After', String(options.windowSeconds));
        return c.json(
          { error: 'Rate limit exceeded. Please try again shortly.' },
          429
        );
      }

      // Cloudflare KV requires expirationTtl >= 60 seconds
      await c.env.CACHE.put(key, String(count + 1), {
        expirationTtl: Math.max(options.windowSeconds, 60),
      });
    } catch (err) {
      // Fail open on transient KV errors so rate limiting never causes an outage
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'Rate limiter KV error (failing open)',
          key,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      await next();
      return;
    }

    c.header('X-RateLimit-Limit', String(options.limit));
    c.header('X-RateLimit-Remaining', String(Math.max(options.limit - (count + 1), 0)));
    await next();
  };
}
