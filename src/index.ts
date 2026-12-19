import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import { createDb } from './db';
import { aiRoute } from './routes/ai';
import { analyticsRoute } from './routes/analytics';
import { blogsRoute } from './routes/blogs';
import { playgroundRoute } from './routes/playground';
import { portfoliosRoute } from './routes/portfolios';
import { profileRoute } from './routes/profile';
import { videosRoute } from './routes/videos';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();

app.use('*', logger());

// Expose rate-limit headers so cross-origin Next.js clients can read Retry-After on 429s
app.use(
  '/api/*',
  cors({
    origin: '*',
    exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After'],
  })
);

// Attach a per-request Drizzle instance bound to the Worker's D1 binding
app.use('/api/*', async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

app.get('/', (c) =>
  c.json({
    name: 'portfolio-api',
    version: '2.2.0',
    runtime: 'cloudflare-workers',
    endpoints: [
      '/health',
      '/api/v1/portfolios',
      '/api/v1/blogs',
      '/api/v1/profile',
      '/api/v1/profile/now',
      '/api/v1/playground',
      '/api/v1/videos',
      '/api/v1/videos/featured',
      '/api/v1/ai/prompts',
      '/api/v1/ai/ask',
      '/api/v1/ai/role-fit',
      '/api/v1/ai/tldr',
      '/api/v1/analytics/visit',
      '/api/v1/analytics/stats',
    ],
  })
);

app.get('/health', (c) =>
  c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  })
);

const routes = app
  .route('/api/v1/portfolios', portfoliosRoute)
  .route('/api/v1/blogs', blogsRoute)
  .route('/api/v1/profile', profileRoute)
  .route('/api/v1/playground', playgroundRoute)
  .route('/api/v1/videos', videosRoute)
  .route('/api/v1/ai', aiRoute)
  .route('/api/v1/analytics', analyticsRoute);

app.notFound((c) => c.json({ error: 'Route not found' }, 404));

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  console.error(
    JSON.stringify({
      level: 'error',
      path: c.req.path,
      method: c.req.method,
      error: err.message,
    })
  );
  return c.json({ error: 'Internal server error' }, 500);
});

// Exported for end-to-end typed RPC via `hono/client` in the Next.js frontend
export type AppType = typeof routes;
export default app;
