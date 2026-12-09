# Test Suite Guide (`tests/`)

The test suite uses **Vitest** with **V8 coverage** (`@vitest/coverage-v8`) and Wrangler's `getPlatformProxy({ persist: false, remoteBindings: false })` so every test runs against real in-memory Cloudflare D1 (SQLite) and Cloudflare KV bindings without touching remote resources.

## Running Tests

```bash
npm test                # Run all suites once
npm run test:watch      # Watch mode during development
npm run test:coverage   # Run with enforced coverage thresholds
```

## Coverage Thresholds (`vitest.config.ts`)
- **Lines:** `100%`
- **Statements:** `100%`
- **Functions:** `100%`
- **Branches:** `>= 95%`

## How the Harness Works (`tests/helpers/test-env.ts`)
1. **Real D1 + Drizzle migrations:** Spins up an in-memory D1 database per suite and executes every `.sql` file in `drizzle/` in order so tests validate the actual production schema.
2. **Real RS256 JWT signing:** Generates an ephemeral RSA keypair via `jose.generateKeyPair('RS256')` and exposes `ctx.jwks` + `ctx.signToken(...)` so `src/middleware/auth.ts` runs real cryptographic verification.
3. **Offline Workers AI & external fetches:** `remoteBindings: false` keeps tests 100% local and fast (~3.5s total); individual tests mock `env.AI.run` and `globalThis.fetch` for deterministic coverage of streaming, caching, and failure branches.

## Suites
- `tests/app.test.ts` — root metadata, `/health`, 404, CORS, `HTTPException`, and 500 error logging.
- `tests/auth.test.ts` — JWT validation, role authorization, Auth0 M2M caching, fallback, and eviction.
- `tests/rate-limit.test.ts` — per-IP KV rate limiting, `429` headers, and fail-open KV resilience.
- `tests/portfolios.test.ts` — CRUD, `?tech=` filtering, empty `PATCH` guard, and 404s.
- `tests/blogs.test.ts` — draft-leak prevention, `/me`, slug deduplication, `?tag=`, and `409` conflicts.
- `tests/profile.test.ts` — unseeded 404s, `PUT` upsert, `/now`, and `PATCH`.
- `tests/playground.test.ts` — CRUD, `?category=`, `?featured=true|false`, and `409` conflicts.
- `tests/videos.test.ts` — RSS & XML entity decoding, auto-tagging, KV caching/degradation, and handle fallback.
- `tests/ai.test.ts` — `/ai/prompts`, `/ai/ask` (JSON + SSE streaming), `/ai/role-fit`, `/ai/tldr` KV caching, and empty/populated D1 context building.
