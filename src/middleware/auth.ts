import type { MiddlewareHandler } from 'hono';
import { createLocalJWKSet, jwtVerify, type JSONWebKeySet } from 'jose';
import type { AppEnv, EnvBindings } from '../types';

/**
 * Fetch Auth0 JWKS per request using Cloudflare's edge cache instead of jose's
 * module-scoped `createRemoteJWKSet`, avoiding Workers cross-request I/O errors.
 */
async function fetchJWKS(domain: string): Promise<JSONWebKeySet> {
  const normalized = domain.replace(/\/+$/, '');
  const res = await fetch(`${normalized}/.well-known/jwks.json`, {
    cf: {
      cacheTtl: 3600,
      cacheEverything: true,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch JWKS (${res.status})`);
  }

  return (await res.json()) as JSONWebKeySet;
}

/** Verifies an Auth0 RS256 Bearer JWT and extracts namespaced roles into `c.get('user')`. */
export const checkJWT: MiddlewareHandler<AppEnv> = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const match = authHeader?.match(/^Bearer\s+(\S+)$/);
  if (!match) {
    return c.json({ error: 'Missing or invalid Authorization header' }, 401);
  }

  const token = match[1];

  const domain = c.env.AUTH0_DOMAIN?.replace(/\/+$/, '');
  const audience = c.env.AUTH0_AUDIENCE;
  const namespace = c.env.AUTH0_NAMESPACE?.replace(/\/+$/, '');

  if (!domain || !audience || !namespace) {
    console.error(
      JSON.stringify({
        level: 'error',
        msg: 'Auth0 environment variables are not configured',
      })
    );
    return c.json({ error: 'Authentication service is misconfigured' }, 500);
  }

  try {
    const jwks = createLocalJWKSet(await fetchJWKS(domain));
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `${domain}/`,
      audience,
      algorithms: ['RS256'],
    });

    if (!payload.sub) {
      return c.json({ error: 'Token missing subject claim' }, 401);
    }

    const rolesClaim = payload[`${namespace}/roles`];
    const roles = Array.isArray(rolesClaim)
      ? rolesClaim.filter((r): r is string => typeof r === 'string')
      : [];

    c.set('user', {
      ...payload,
      sub: payload.sub,
      roles,
    });

    await next();
  } catch {
    return c.json({ error: 'Invalid or expired access token' }, 401);
  }
};

/** Authorizes requests whose verified JWT contains the required Auth0 role. */
export function checkRole(role: string): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get('user');
    if (!user || !user.roles.includes(role)) {
      return c.json({ error: 'You are not authorized to access this data' }, 403);
    }
    await next();
  };
}

export interface AuthorProfile {
  user_id: string;
  name: string;
  picture: string;
}

// Isolate-scoped plain-JSON caches (no I/O handles) to avoid hitting Auth0 on every blog read
const MAX_AUTHOR_CACHE_SIZE = 100;
let cachedMgmtToken: { token: string; expiresAt: number } | null = null;
const authorCache = new Map<string, { profile: AuthorProfile; expiresAt: number }>();

async function getManagementToken(env: EnvBindings): Promise<string | null> {
  if (!env.AUTH0_CLIENT_ID || !env.AUTH0_CLIENT_SECRET) {
    return null;
  }

  const now = Date.now();
  if (cachedMgmtToken && cachedMgmtToken.expiresAt > now + 30_000) {
    return cachedMgmtToken.token;
  }

  const domain = env.AUTH0_DOMAIN.replace(/\/+$/, '');
  const tokenUrl = env.AUTH0_TOKEN_URL || `${domain}/oauth/token`;
  // Separate Management API audience from user JWT audience so custom Auth0 APIs work cleanly
  const mgmtAudience = env.AUTH0_MGMT_AUDIENCE || `${domain}/api/v2/`;

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: env.AUTH0_CLIENT_ID,
      client_secret: env.AUTH0_CLIENT_SECRET,
      audience: mgmtAudience,
    }),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) return null;

  cachedMgmtToken = {
    token: data.access_token,
    expiresAt: now + (data.expires_in ?? 3600) * 1000,
  };
  return cachedMgmtToken.token;
}

/**
 * Resolves a blog author's public profile from Auth0 Management API (cached 5m per isolate).
 * Gracefully falls back when M2M credentials are absent in local dev or if Auth0 is unreachable.
 */
export async function getAuth0User(
  env: EnvBindings,
  userId: string
): Promise<AuthorProfile> {
  const now = Date.now();
  const cached = authorCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.profile;
  }

  const fallback: AuthorProfile = {
    user_id: userId,
    name: 'Guhaprasaanth Nandagopal',
    picture: '',
  };

  try {
    const accessToken = await getManagementToken(env);
    if (!accessToken) return fallback;

    const domain = env.AUTH0_DOMAIN.replace(/\/+$/, '');
    const url = `${domain}/api/v2/users/${encodeURIComponent(userId)}?fields=name,picture,user_id`;
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) return fallback;

    const profile = (await res.json()) as AuthorProfile;
    if (authorCache.size >= MAX_AUTHOR_CACHE_SIZE) {
      const oldestKey = authorCache.keys().next().value;
      if (oldestKey) authorCache.delete(oldestKey);
    }
    authorCache.set(userId, { profile, expiresAt: now + 5 * 60_000 });
    return profile;
  } catch {
    return fallback;
  }
}
