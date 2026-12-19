import fs from 'node:fs';
import path from 'node:path';
import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose';
import { getPlatformProxy } from 'wrangler';
import type { EnvBindings } from '../../src/types';

export const TEST_DOMAIN = 'https://guhaprasaanth.auth0.com';
export const TEST_AUDIENCE = 'https://guhaprasaanth.auth0.com/api/v2/';
export const TEST_NAMESPACE = 'https://guhaprasaanth.com';
export const TEST_TOKEN_URL = 'https://guhaprasaanth.auth0.com/oauth/token';

export interface TestContext {
  env: EnvBindings;
  jwks: { keys: JWK[] };
  signToken: (opts?: {
    sub?: string | null;
    roles?: unknown;
    audience?: string;
    issuer?: string;
    expired?: boolean;
    extraClaims?: Record<string, unknown>;
  }) => Promise<string>;
  resetDb: () => Promise<void>;
  dispose: () => Promise<void>;
}

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'drizzle');

function loadMigrationStatements(): string[] {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const statements: string[] = [];
  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    const parts = sql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);
    statements.push(...parts);
  }
  return statements;
}

export async function createTestContext(
  envOverrides: Partial<EnvBindings> = {}
): Promise<TestContext> {
  const proxy = await getPlatformProxy<EnvBindings>({
    persist: false,
    remoteBindings: false,
  });
  const db = proxy.env.DB;
  const cache = proxy.env.CACHE;

  for (const stmt of loadMigrationStatements()) {
    await db.prepare(stmt).run();
  }

  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = 'test-key-1';
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';

  const jwks = { keys: [publicJwk] };

  const signToken: TestContext['signToken'] = async (opts = {}) => {
    const claims: Record<string, unknown> = { ...(opts.extraClaims ?? {}) };
    if (opts.roles !== undefined) {
      claims[`${TEST_NAMESPACE}/roles`] = opts.roles;
    } else {
      claims[`${TEST_NAMESPACE}/roles`] = ['admin'];
    }

    const jwt = new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key-1' })
      .setIssuer(opts.issuer ?? `${TEST_DOMAIN}/`)
      .setAudience(opts.audience ?? TEST_AUDIENCE)
      .setIssuedAt();

    if (opts.sub !== null) {
      jwt.setSubject(opts.sub ?? 'auth0|admin-user');
    }

    if (opts.expired) {
      jwt.setExpirationTime(Math.floor(Date.now() / 1000) - 60);
    } else {
      jwt.setExpirationTime('1h');
    }

    return jwt.sign(privateKey);
  };

  const env: EnvBindings = {
    DB: db,
    CACHE: cache,
    AI: proxy.env.AI,
    AUTH0_DOMAIN: TEST_DOMAIN,
    AUTH0_AUDIENCE: TEST_AUDIENCE,
    AUTH0_NAMESPACE: TEST_NAMESPACE,
    YOUTUBE_CHANNEL_HANDLE: '@guhandelta',
    YOUTUBE_CHANNEL_ID: 'UC59rNuAbYgOS-IWkQz3tw1g',
    AI_MODEL: '@cf/meta/llama-3.1-8b-instruct-fast',
    ...envOverrides,
  };

  const resetDb = async () => {
    await db.prepare('DELETE FROM page_visits').run();
    await db.prepare('DELETE FROM blog_comments').run();
    await db.prepare('DELETE FROM portfolios').run();
    await db.prepare('DELETE FROM blogs').run();
    await db.prepare('DELETE FROM site_profile').run();
    await db.prepare('DELETE FROM playground_demos').run();
  };

  return {
    env,
    jwks,
    signToken,
    resetDb,
    dispose: async () => {
      await proxy.dispose();
    },
  };
}
