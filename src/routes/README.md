# API Routes Reference (`src/routes/`)

All routes are mounted under `/api/v1/*` in [src/index.ts](../index.ts). Admin mutations require an Auth0 RS256 Bearer token containing the `admin` role under `${AUTH0_NAMESPACE}/roles`.

---

## Portfolios (`/api/v1/portfolios`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/portfolios` | Public | List all experience/portfolio items sorted newest-first. Supports `?tech=Python` (case-insensitive). |
| `GET` | `/api/v1/portfolios/:id` | Public | Fetch a single portfolio item (`404` if missing). |
| `POST` | `/api/v1/portfolios` | Admin | Create a portfolio item with optional `summary`, `highlights[]`, `techStack[]`, and `relatedVideoIds[]`. |
| `PATCH` | `/api/v1/portfolios/:id` | Admin | Partial update (`400` on empty `{}` body, `404` if missing). |
| `DELETE` | `/api/v1/portfolios/:id` | Admin | Delete a portfolio item (`404` if missing). |

---

## Blogs (`/api/v1/blogs`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/blogs` | Public | List `published` blogs with resolved author profiles. Supports `?tag=ui`. |
| `GET` | `/api/v1/blogs/me` | Admin | List the authenticated admin's `draft` and `published` blogs (excludes `deleted`). |
| `GET` | `/api/v1/blogs/s/:slug` | Public | Fetch a `published` blog by slug (`404` for drafts, deleted, or missing). |
| `GET` | `/api/v1/blogs/:id` | Public | Fetch a `published` blog by ID (`404` for drafts, deleted, or missing). |
| `POST` | `/api/v1/blogs` | Admin | Create a blog (`draft` by default; auto-generates unique slug if created as `published`). |
| `PATCH` | `/api/v1/blogs/:id` | Admin | Update a blog; auto-generates a unique slug on first publish. Returns `409` on duplicate custom slug. |

---

## Profile & "Now" (`/api/v1/profile`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/profile` | Public | Returns the singleton `default` About Me profile (`headline`, `subheadline`, `bio`, `tracks`, `nowItems`, `socials`, `openTo`). |
| `GET` | `/api/v1/profile/now` | Public | Returns lightweight `{ nowItems, openTo, updatedAt }` for the homepage "Now" widget. |
| `PUT` | `/api/v1/profile` | Admin | Upsert full profile (safe on a fresh production D1 database). |
| `PATCH` | `/api/v1/profile` | Admin | Partial profile update (`400` on empty `{}`). |

---

## Interactive Playground (`/api/v1/playground`)

Replaces the legacy static `next/Image` gallery with structured UI & Python demos.

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/playground` | Public | List demos ordered by `sortOrder`. Supports `?category=ui\|python\|fullstack\|animation` and `?featured=true\|false`. |
| `GET` | `/api/v1/playground/:slug` | Public | Fetch a demo by slug (`404` if missing). |
| `POST` | `/api/v1/playground` | Admin | Create a demo (`409` on duplicate slug). |
| `PATCH` | `/api/v1/playground/:id` | Admin | Partial update by ID (`400` on empty `{}`, `409` on duplicate slug). |
| `DELETE` | `/api/v1/playground/:id` | Admin | Delete a demo by ID. |

---

## YouTube Videos (`/api/v1/videos`)

Fetches `@guhandelta` uploads via YouTube's zero-quota RSS feed using `YOUTUBE_CHANNEL_ID` (avoiding HTML scraping/EU consent walls) and caches results in Cloudflare KV (`1h` TTL).

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/videos` | Public | Returns channel metadata, `cached` flag, and auto-tagged videos (`ui`, `python`, `fullstack`, `general`). Supports `?tag=` and `?limit=1..15`. |
| `GET` | `/api/v1/videos/featured` | Public | Returns the 3 latest videos for homepage highlights. |

---

## Workers AI Endpoints (`/api/v1/ai`)

All `POST` endpoints are protected by the KV per-IP rate limiter (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`) and return `503` gracefully if Workers AI is unavailable.

| Method | Path | Rate Limit | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/ai/prompts` | None | Returns curated starter prompts for the UI. |
| `POST` | `/api/v1/ai/ask` | 20 / 10m | Grounded portfolio Q&A (`{ question, stream? }`). Returns `text/event-stream` SSE when `stream: true`, or `{ answer, model, citations }` JSON. |
| `POST` | `/api/v1/ai/role-fit` | 10 / 10m | Job-description matcher (`{ jobDescription, roleFocus? }`). Returns structured `{ score, verdict, matchingHighlights, techOverlap, honestGaps, relevantVideos }` with deterministic word-boundary fallback. |
| `POST` | `/api/v1/ai/tldr` | 30 / 10m | Blog TL;DR (`{ slug }`). Cached in KV for 7 days keyed by `slug:updatedAt` so edits auto-invalidate cache. |
