# `chualanh-content-worker` — Automated YMYL Content Factory for `chualanh.net`

Dedicated Cloudflare Worker running on the same Cloudflare account as `chualanh-net` (`chualanh-db`, `chualanh-r2`, `KV`, Workers AI).

## Bindings & Schema Alignment
- **D1 (`DB`)**: `chualanh-db` (`database_id` synced with root `wrangler.jsonc`). Writes directly to the live `chualanh.net` tables: `articles`, `r2_media_assets`, `media_usage_log`, `seo_geo_metadata`, `search_index_fts`, plus `content_queue` and `content_worker_runs`.
- **R2 (`MEDIA_BUCKET`)**: `chualanh-r2` (`https://media.chualanh.net/articles/auto-<slug>/cover.jpg` and `inline.jpg`) with SHA-256 hash & `Cache-Control: public, max-age=31536000, immutable`.
- **KV (`CACHE_KV`)**: Distributed lock `lock:content-worker:active` (TTL 300s) and cache purge covering both live `chualanh-net` keys (`articles:published:v2`, `seo:registry:v2`, `seo:sitemap`, `seo:llms`, `seo:llms-full`) and `cache:*` keys.
- **Workers AI (`AI`)**: Default `@cf/black-forest-labs/flux-1-schnell` (switchable to `gemini_imagen`).
- **Cron**: `0 1 * * *`, `0 5 * * *`, `0 9 * * *` (UTC = 08:00, 12:00, 16:00 ICT), capped by `DAILY_ARTICLE_LIMIT` (`1`–`3`).

## Setup & Deploy Commands
```bash
cd workers/content-worker
npm install
npm run typecheck
npm run migrate:remote
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ADMIN_API_SECRET
```

Optional Telegram notifications:
```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
```

## Endpoints
- `GET /health` — Health & ICT date check (public).
- `GET /api/status` — Daily ICT quota, queue summary, last 10 runs (`Authorization: Bearer <ADMIN_API_SECRET>`).
- `POST /api/queue` — Enqueue 1–50 topics (`Authorization: Bearer <ADMIN_API_SECRET>`).
- `POST /api/trigger` — Run 1 full grounded article generation cycle immediately (`Authorization: Bearer <ADMIN_API_SECRET>`).
- `POST /api/approve/:slug` — Approve a `review`/`draft` article to `published`, update FTS5, and purge KV cache (`Authorization: Bearer <ADMIN_API_SECRET>`).
