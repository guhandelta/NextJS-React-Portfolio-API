# Portfolio API v2 (Cloudflare Workers + Hono + D1)

Modern edge-native backend powering Guhaprasaanth Nandagopal's (`@guhandelta`) Next.js portfolio website, migrated from a 2020 Node.js/Express/MongoDB API to **Cloudflare Workers**, **Hono**, **TypeScript**, **Cloudflare D1 (Drizzle ORM)**, **Cloudflare KV**, and **Workers AI**.

---

## Architecture & Stack

| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Runtime** | Cloudflare Workers (`workerd`, Wrangler v4) | Zero cold starts, global edge execution, built-in observability (Logs + Traces). |
| **Framework** | [Hono](https://hono.dev) + Zod (`@hono/zod-validator`) | Web-standard `Request`/`Response`, tiny bundle, end-to-end typed RPC (`AppType`). |
| **Database** | Cloudflare D1 (SQLite) + Drizzle ORM | Relational schema with versioned SQL migrations (`drizzle/`) and idempotent local seed. |
| **Caching & Rate Limits** | Cloudflare KV (`CACHE`) | Caches YouTube `@guhandelta` RSS feeds (1h), blog TL;DRs (7d), and per-IP AI rate limits. |
| **AI** | Cloudflare Workers AI (`AI`) | Grounded streaming Q&A (`/ai/ask`), job-fit matcher (`/ai/role-fit`), and blog TL;DRs (`/ai/tldr`). |
| **Auth** | Auth0 RS256 JWT (`jose`) | Edge-safe JWT verification using Cloudflare edge-cached JWKS (no Node-only `express-jwt`). |
| **Testing** | Vitest + V8 Coverage + Wrangler `getPlatformProxy` | Real in-memory D1 & KV, ephemeral RS256 JWKS, 100% line/statement/function coverage. |

---

## Project Structure

```text
.
├── src/
│   ├── index.ts                # Hono entrypoint, CORS, logging, error handler, exported AppType
│   ├── types.ts                # EnvBindings (extends generated CloudflareBindings) & AppEnv
│   ├── db/
│   │   ├── schema.ts           # Drizzle D1 tables: portfolios, blogs, site_profile, playground_demos
│   │   └── index.ts            # Per-request Drizzle D1 factory
│   ├── lib/
│   │   └── ai-context.ts       # Aggregates D1 + YouTube videos into grounded AI prompt & citations
│   ├── middleware/
│   │   ├── auth.ts             # Auth0 RS256 JWT verification, role checks, cached M2M user lookup
│   │   └── rate-limit.ts       # Fail-open per-IP fixed-window KV rate limiter
│   └── routes/                 # Endpoint handlers -> see src/routes/README.md
│       ├── portfolios.ts
│       ├── blogs.ts
│       ├── profile.ts
│       ├── playground.ts
│       ├── videos.ts
│       └── ai.ts
├── drizzle/                    # Versioned D1 SQL migrations (managed by drizzle-kit)
├── scripts/
│   └── seed.sql                # Idempotent local seed (13 portfolios, 3 blogs, profile, 3 demos)
├── tests/                      # Unit & integration suites -> see tests/README.md
├── wrangler.jsonc              # Workers bindings (D1, KV, AI), vars, observability
└── worker-configuration.d.ts   # Auto-generated Workers binding/runtime types (`npm run cf-typegen`)
```

---

## Local Development

### 1. Install dependencies & configure local secrets
```bash
npm install
cp .dev.vars.example .dev.vars   # Optional: fill in Auth0 M2M secrets for admin routes
```

### 2. Apply local D1 migrations & seed sample data
```bash
npm run db:migrate:local
npm run db:seed:local
```

### 3. Start the local Workers dev server
```bash
npm run dev
# Ready on http://localhost:8787
```

### 4. Useful scripts
| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Run local Cloudflare Workers dev server (`wrangler dev`) |
| `npm run typecheck` | Run TypeScript strict type-checking (`tsc --noEmit`) |
| `npm test` | Run unit & integration test suite (`vitest run`) |
| `npm run test:coverage` | Run tests with V8 coverage thresholds enforced |
| `npm run db:generate` | Generate a new Drizzle SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate:local` | Apply pending migrations to local D1 |
| `npm run db:migrate:remote` | Apply pending migrations to production Cloudflare D1 |
| `npm run cf-typegen` | Regenerate `worker-configuration.d.ts` after changing `wrangler.jsonc` |
| `npm run deploy` | Deploy Worker to Cloudflare (`wrangler deploy`) |

---

## Using the Typed RPC Client in Next.js

`src/index.ts` exports `AppType`, so your Next.js UI gets full autocomplete and type-checked responses via `hono/client`:

```ts
import { hc } from 'hono/client';
import type { AppType } from '../portfolio-api/src/index';

const api = hc<AppType>(process.env.NEXT_PUBLIC_API_URL!);

const res = await api.api.v1.portfolios.$get({ query: { tech: 'Python' } });
const portfolios = await res.json();
```

---

## Production Deployment Checklist

Before running `npm run deploy` for the first time:

1. **Provision remote D1 & KV namespaces** and replace the placeholder IDs in `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create portfolio-db
   npx wrangler kv namespace create CACHE
   npm run cf-typegen
   ```
2. **Apply migrations remotely:**
   ```bash
   npm run db:migrate:remote
   ```
3. **Set Auth0 M2M secrets in Cloudflare** (never commit `.dev.vars`):
   ```bash
   npx wrangler secret put AUTH0_TOKEN_URL
   npx wrangler secret put AUTH0_CLIENT_ID
   npx wrangler secret put AUTH0_CLIENT_SECRET
   ```
4. **Tighten CORS origin** in `src/index.ts` from `'*'` to your production Next.js domain(s).
5. **Deploy:**
   ```bash
   npm run deploy
   ```

---

## Migration Roadmap

- [x] **Level 1:** Cloudflare Workers (Wrangler v4) + Hono + TypeScript + D1 (Drizzle) + Auth0 `jose`
- [x] **Level 2:** Structured portfolios, revamped About Me & `/now`, interactive UI/Python Playground, KV-cached YouTube `@guhandelta` feed
- [x] **Level 3:** Workers AI endpoints (`/ai/ask` SSE streaming, `/ai/role-fit`, KV-cached `/ai/tldr`) + KV rate limiting + 100% test coverage
- [ ] **Level 4:** Cron Triggers (background YouTube sync & cache warming) + production Cloudflare deploy
