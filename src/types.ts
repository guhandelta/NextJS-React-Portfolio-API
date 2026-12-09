import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from './db/schema';

export interface EnvBindings extends CloudflareBindings {
  AUTH0_TOKEN_URL?: string;
  AUTH0_MGMT_AUDIENCE?: string;
  AUTH0_CLIENT_ID?: string;
  AUTH0_CLIENT_SECRET?: string;
  YOUTUBE_API_KEY?: string;
}

export interface AuthUser {
  sub: string;
  roles: string[];
  [key: string]: unknown;
}

export interface AppVariables {
  db: DrizzleD1Database<typeof schema>;
  user?: AuthUser;
}

export type AppEnv = {
  Bindings: EnvBindings;
  Variables: AppVariables;
};
