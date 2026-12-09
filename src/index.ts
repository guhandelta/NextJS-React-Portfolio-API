import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import { createDb } from './db';
import { blogsRoute } from './routes/blogs';
import { playgroundRoute } from './routes/playground';
import { portfoliosRoute } from './routes/portfolios';
import { profileRoute } from './routes/profile';
import { videosRoute } from './routes/videos';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();

app.use('*', logger());
app.use('/api/*', cors());

app.use('/api/*', async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

app.get('/', (c) =>
  c.json({
    name: 'portfolio-api',
    version: '2.1.0',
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
  .route('/api/v1/videos', videosRoute);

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
      error: err instanceof Error ? err.message : String(err),
    })
  );
  return c.json({ error: 'Internal server error' }, 500);
});

export type AppType = typeof routes;
export default app;
