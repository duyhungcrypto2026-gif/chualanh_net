# chualanh.net — Architecture & Engineering Guide

> **AI IDE Quick-Context Document** — This `README.md` serves as the single-source architectural map for both human engineers and AI coding agents (Cursor, Windsurf, Claude Code, Antigravity, GitHub Copilot, Gemini Code Assist) working on **chualanh.net**.

**chualanh.net** is an independent Vietnamese educational platform for **natural lifestyle, modern macrobiotics (Thực dưỡng hiện đại — Câu 3 & Câu 5), circadian healing protocols (Nhịp sinh học 7 bước), and Australian herbal safety reference (Hồ sơ Dược thảo Úc)** published by *Ban Biên Tập chualanh.net*.

---

## 1. Tech Stack & Dual-Runtime Architecture

The application runs on a **dual-runtime full-stack architecture** sharing one TypeScript domain layer (`src/shared/`, `src/modules/`, `src/data/`):

| Layer | Production (Cloudflare Edge) | Local Dev / Preview |
| :--- | :--- | :--- |
| **Runtime Entry** | `src/worker.ts` (Cloudflare Workers, `nodejs_compat`) | `server.ts` (Express 4 + Vite middleware on port `3000`) |
| **Frontend** | React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) | Same SPA (`src/App.tsx`, `src/main.tsx`) |
| **Database** | Cloudflare D1 (`DB` binding → `chualanh-db`) + FTS5 search | In-memory seeded state mirrored from `src/data/seedData.ts` |
| **Cache & Auth State** | Cloudflare KV (`KV` binding) + Edge `caches.default` | In-memory cache/state in `server.ts` |
| **Media Storage** | Cloudflare R2 (`R2` binding → `chualanh-r2`, SHA-256 dedup) | Local in-memory / asset fallback |
| **Static Assets** | `ASSETS` binding serving `./dist` | Vite dev middleware + `public/` |
| **Scheduled Tasks** | Cloudflare Cron Trigger (`0 1 * * *`) | N/A |
| **Testing** | Vitest 5 (`tests/*.test.ts`) + Node test runner (`src/shared/core.test.ts`) | Same |

---

## 2. Repository Map

```text
.
├── index.html                        # HTML entry, Google Fonts (Playfair Display, Plus Jakarta Sans, JetBrains Mono), AdSense tag, SEO meta
├── wrangler.jsonc                    # Cloudflare Worker config (bindings: ASSETS, DB, KV, R2, cron). DO NOT break binding names.
├── server.ts                         # Local Express + Vite dev/preview server (mirrors src/worker.ts API contracts)
├── package.json                      # Scripts & dependencies
├── public/
│   ├── ads.txt                       # Google AdSense publisher verification (pub-3870700037968322)
│   ├── _headers                      # Security, cache & CSP headers
│   ├── manifest.webmanifest          # PWA manifest
│   ├── sw.js                         # Service worker (offline support)
│   └── pwa-*.png / icon.svg          # PWA icons
├── migrations/                       # Immutable Cloudflare D1 SQL migrations (NO `--` comments, NO `WITH` CTEs)
│   ├── 0001_init.sql                 # Core tables: articles, foods, herbs, protocols, conditions, funnel, SEO/GEO, FTS5
│   ├── 0002_trust_and_grounding.sql  # YMYL review fields, Knowledge Units (KU) grounding
│   ├── 0003_glossary_and_diagrams.sql# Inline Tap-to-Define glossary & canonical SVG diagrams
│   ├── 0004_v2_standardization_and_media_dedup.sql # Editorial v2.0 blocks, health_sensitive flag, R2 SHA-256 media dedup
│   ├── 0005_batch1_articles_01_03.sql# Batch 1 Pillar 1 flagship articles (01–03)
│   └── 0006_webp_editorial_images.sql# Migrate editorial cover/media URLs from JPG to WebP
├── seed/
│   ├── bootstrap.sql                 # Safe idempotent production seed (`INSERT OR IGNORE`)
│   └── sample-content.sql            # Local sample content seed
├── scripts/
│   ├── compress-src-assets.mjs       # Sharp WebP compression script (1200w desktop + 640w mobile)
│   ├── media-manifest.json           # SHA-256 hashes & dimensions for bundled WebP assets
│   └── optimize-and-upload-r2.mjs    # Helper script for image optimization and R2 upload
├── src/
│   ├── worker.ts                     # Production Cloudflare Worker: API, SSR meta/JSON-LD/HTMLRewriter, AdSense strip, /go/, /llms.txt, Cron
│   ├── worker/domain/
│   │   └── articleAudit.ts           # Worker-side article quality & YMYL audit adapter
│   ├── App.tsx                       # Client SPA router, lazy-loaded heavy routes, global Ctrl+K search, layout shell
│   ├── index.css                     # Tailwind v4 theme + Morning Dew & Botanical Sanctuary light/night CSS variables
│   ├── assets/images/                # Responsive WebP photography (1200w + mobile-640w/) bundled via Vite
│   ├── data/
│   │   ├── seedData.ts               # Canonical seed state (foods, herbs, protocols, conditions, glossary, 18 SVG diagrams, articles)
│   │   ├── batch1Articles01to03.ts   # Articles 01, 02, 03 (Pillar 1 flagship content, 100/100 audit score)
│   │   ├── editorialTopics36.ts      # 36-topic editorial roadmap across 5 pillars
│   │   └── seedCatalogMapper.ts      # Catalog normalization helpers
│   ├── modules/
│   │   ├── ai-content-factory/       # Admin-only grounded 6-step AI editorial draft pipeline (guarded by ADMIN_TOKEN & YMYL filter)
│   │   ├── media-r2/                 # R2 upload validation, SHA-256 deduplication, key sanitization
│   │   ├── search-fts/               # Accent-insensitive Vietnamese text normalization & FTS5 query builder
│   │   └── seo-geo/                  # robots.txt, sitemap.xml, llms.txt, llms-full.txt, JSON-LD generators
│   ├── shared/                       # Pure, runtime-agnostic TypeScript logic & types
│   │   ├── types.ts                  # Shared domain interfaces (Article, FoodItem, AustralianHerb, HealingProtocol, etc.)
│   │   ├── ymyl.ts                   # YMYL Safety Guard, forbidden medical claim regexes, high_toxicity_risk CTA lock
│   │   ├── articleAudit.ts           # 10-block Editorial v2.0 quality rubric & 100-point audit engine
│   │   ├── diagramShortcode.ts       # `[diagram slug="..." caption="..."]` parser + SVG sanitizer
│   │   ├── quiz.ts                   # Yin-Yang 30-second meal quiz questions & deterministic scoring
│   │   ├── auth.ts                   # Constant-time Bearer token verification (ADMIN_TOKEN)
│   │   ├── edgeCache.ts / kvCache.ts # Cache versioning, ETag, and KV/Edge cache helpers
│   │   ├── http.ts / env.ts          # Response builders & environment accessors
│   │   ├── cloudflare-types.d.ts     # Cloudflare Workers / D1 / KV / R2 / HTMLRewriter type definitions
│   │   └── core.test.ts              # Standalone `node:test` pure logic verification suite
│   └── web/
│       ├── components/
│       │   ├── LayoutChrome.tsx          # Serene 3-zone TopHeader, MobileBottomNav, SiteFooter (Admin link), AdminLoginModal
│       │   ├── LiveCircadianBanner.tsx   # Time-of-day circadian guidance strip + Warm Night toggle
│       │   ├── BreathingSanctuaryCard.tsx# Interactive 1-minute 4-phase (4-2-6-2) diaphragmatic breathing widget
│       │   ├── CoreEditorialBlocks.tsx   # EditorialImage, MicroHabitSwapCard, FunnelCtaBox, ToxicityAlertCard, YmylDisclaimerBanner
│       │   ├── ThreePillarPathway.tsx    # 3-pillar action card (Q5 Nutrition + Circadian Habit + Safe Australian Herbs)
│       │   ├── SearchDialog.tsx          # Global Ctrl/Cmd+K accent-insensitive Vietnamese search modal
│       │   ├── ImageLightbox.tsx         # Fullscreen zoom viewer for cover photos & SVG diagrams
│       │   ├── MediaPickerModal.tsx      # Admin R2 media library modal
│       │   └── PwaControls.tsx           # PWA install button & offline indicator
│       ├── hooks/
│       │   ├── useAdminAuth.tsx          # Admin Bearer token context & setup/login flow
│       │   ├── useHabitChecklist.ts      # 7-day habit tracker & committed micro-habits in localStorage
│       │   └── useReaderPrefs.ts         # Font scale (sm/md/lg), Warm Night mode, saved bookmarks, scroll progress
│       ├── pages/
│       │   ├── HomePage.tsx              # Mist Hero, FTS Search, 3 Pillars, Breathing Sanctuary, Lead & Secondary Articles
│       │   ├── ArticleDetailPage.tsx     # Long-form reader: A-/A+, Night Mode, Auto-TOC, Markdown/Tables/Diagrams, Tap-to-Define Glossary, FAQ
│       │   ├── FoodsPage.tsx             # Interactive Câu 5 / Câu 3 / Conditional food reference
│       │   ├── HerbsPage.tsx             # Australian herbs by risk tier + hard-locked toxicity warning card
│       │   ├── ProtocolsPage.tsx         # Lazy-loaded 7-day habit OS, JSON export/import, sleep `.ics` download, conditions
│       │   ├── QuizPage.tsx              # Lazy-loaded 30s Yin-Yang meal quiz + personalized 3-pillar result
│       │   ├── TrustAndDetailPages.tsx   # YMYL trust pages (`/gioi-thieu`, `/quy-trinh-bien-tap`, `/chinh-sach-rieng-tu`, `/mien-tru-trach-nhiem`, `/lien-he`) & detail routes
│       │   ├── EmbedPages.tsx            # Headerless `/embed/thuc-pham/:slug` and `/embed/bai-viet/:slug` partner iframes
│       │   └── admin/                    # Lazy-loaded Admin CMS (Dashboard, Articles + Audit, Foods, Herbs, Knowledge Units, Glossary/Diagrams, Funnel, AI Studio, SEO/GEO, Media)
│       └── services/
│           └── api.ts                    # Typed fetch client + route prefetching
└── tests/                            # 12 Vitest suites (41 tests) covering YMYL, Auth, Funnel, SEO/GEO, Audit, Cache, R2, Batch 1
```

---

## 3. Frontend Design System & UX Architecture

The public frontend uses the **"Morning Dew & Botanical Sanctuary"** editorial wellness aesthetic (`src/index.css`):

- **Color Discipline (60–30–10)**:
  - **Light Mode**: Canvas `#F6F7F4` (soft botanical mist), elevated surfaces `#FCFDFB` / `#ECEFE9`, hairline borders `#DCE2D7`, charcoal-pine ink `#1D241F`, muted moss-slate `#536058`, deep forest pine accent `#1E4D3B` (hover `#163B2D`), calm terracotta-rose `#9A3434` on `#FBF2F2` for YMYL warnings.
  - **Forest Night Mode** (`html[data-theme="sepia-night"]` and `html[data-theme="night"]`): Deep forest-charcoal `#151A17` canvas, `#1B211D` cards, `#232B26` soft surfaces, warm parchment ink `#EAE5DA`, sage-mint accent `#8BC4A4`.
- **Typography**: `Playfair Display` (editorial serif headings & captions), `Plus Jakarta Sans` (body prose at `leading-[1.85]`, UI), `JetBrains Mono` (tabular numerals, timestamps, reference prices).
- **Navigation Shell**:
  - **Strict 3-zone TopHeader**: Botanical wordmark (`chualanh.net`) — 5 single-line links (`Trang chủ`, `Thực phẩm`, `Dược thảo`, `Phác đồ`, `Trắc nghiệm`) — 1 primary `Tìm kiếm ⌘K` action.
  - **In-flow LiveCircadianBanner**: Displays time-of-day circadian suggestion + one-tap `Đêm ấm` / `Ban ngày` toggle (not sticky, keeping mobile sticky chrome ≤ 15% of viewport height).
  - **Admin Entry**: Placed subtly in `SiteFooter` (`Cổng Biên tập viên`) or accessible directly at `/admin`.
- **Interactive Self-Healing & Reader Features**:
  - `BreathingSanctuaryCard`: 4-phase guided diaphragmatic breathing (`4s inhale → 2s hold → 6s exhale → 2s rest`, 4 cycles) using compositor-only `transform`/`opacity` animations (`prefers-reduced-motion` safe) + 1-tap commit to 7-day Checklist.
  - **Inline Glossary (`abbr.gl`)**: `ArticleDetailPage.tsx` runs a `TreeWalker` wrapping first occurrence of glossary terms for non-intrusive bottom-sheet definitions.
  - **Custom Editorial Markdown Blocks**: Supports `:::story`, `:::counterpoint`, `:::experiment`, Red Flag `>` callouts (`.cl-redflag` — hairline border, **no** `border-l-4`), `[diagram slug="..."]`, `[youtube id="..."]`, and responsive mobile card tables (`.responsive-card-table`).
  - **Privacy-First Local Persistence**: Checklist progress, committed micro-habits, reading font size, Warm Night preference, and bookmarks are stored in `localStorage` (no account required).

---

## 4. Routes & Backend API Contract

### Public Frontend Routes
- `/` — Home Sanctuary
- `/bai-viet/:slug` — Long-form Article Detail (SEO/GEO + JSON-LD + FAQ + Diagrams + Glossary)
- `/thuc-pham` & `/thuc-pham/:slug` — Macrobiotic Foods (Câu 3 & Câu 5)
- `/duoc-thao-uc` & `/duoc-thao-uc/:slug` — Australian Herbal Reference
- `/phac-do` & `/phac-do/:slug` — 7-Step Protocols & Habit Checklist OS
- `/benh-ly/:slug` — Lifestyle Condition Reference + 3-Pillar Pathway
- `/trac-nghiem` — 30-Second Yin-Yang Meal Quiz
- `/gioi-thieu`, `/quy-trinh-bien-tap`, `/chinh-sach-rieng-tu`, `/mien-tru-trach-nhiem`, `/lien-he` — YMYL Trust & Legal Pages
- `/embed/thuc-pham/:slug`, `/embed/bai-viet/:slug` — Partner Embeds (+ `/embed.js`)
- `/admin/*` — Protected Admin CMS (lazy-loaded)

### Public Edge & API Endpoints
- **SEO / GEO / Ads / Funnel**:
  - `GET /robots.txt` (includes `Mediapartners-Google` allow rule)
  - `GET /ads.txt` (`google.com, pub-3870700037968322, DIRECT, f08c47fec0942fa0`)
  - `GET /sitemap.xml`
  - `GET /llms.txt` & `GET /llms-full.txt`
  - `GET /go/:ctaSlug` — Deep Ocean Funnel redirect with UTM tagging & anonymous click logging (blocks unconfigured placeholders and high-toxicity herbs)
  - `GET /api/files/:key` — Same-origin R2 media proxy with Edge Cache
- **Read-Only Public JSON API**:
  - `GET /api/articles`, `GET /api/articles/:slug`
  - `GET /api/foods?classification=all|prefer_q5|avoid_q3|conditional`
  - `GET /api/herbs`
  - `GET /api/protocols`
  - `GET /api/conditions`
  - `GET /api/glossary`, `GET /api/diagrams`
  - `GET /api/funnel/ctas`
  - `GET /api/search?q=...` (Vietnamese accent-insensitive FTS5)

### Protected Admin API (`Authorization: Bearer <ADMIN_TOKEN>`)
- Auth: `GET /api/auth/status`, `POST /api/auth/setup` (first-run only), `POST /api/auth/verify`
- Dashboard & Maintenance: `GET /api/admin/dashboard`, `POST /api/admin/search/rebuild`, `POST /api/admin/cache/purge`
- CRUD Resources: `/api/admin/articles`, `/api/admin/foods`, `/api/admin/herbs`, `/api/admin/protocols`, `/api/admin/knowledge-units`, `/api/admin/glossary`, `/api/admin/diagrams`
- Media (R2): `GET /api/admin/media`, `POST /api/upload`, `DELETE /api/admin/media/:id`
- Funnel & SEO/GEO: `GET /api/admin/funnel`, `PUT /api/admin/funnel/destinations/:id`, `PUT /api/admin/funnel/ctas/:id`, `GET /api/admin/seo-geo`, `PUT /api/admin/seo-geo/:id`
- AI Editorial Studio (Admin-only): `GET /api/admin/ai-studio`, `PUT /api/admin/ai/templates/:id`, `POST /api/admin/ai/jobs`

---

## 5. Critical Engineering Rules & Safety Invariants (Read Before Editing)

AI IDEs modifying this repository **MUST** preserve these invariants:

1. **YMYL Safety Guard (`src/shared/ymyl.ts`)**:
   - Never bypass forbidden medical claim validation (blocks phrases claiming 100% cure or replacing physicians).
   - **High-Toxicity Hard Lock**: Any herb with `risk_level === 'high_toxicity_risk'` (e.g., *Hạt mơ đắng Úc / Bitter Apricot Kernels — Amygdalin*) must **never** render a commercial price or `/go/` purchase CTA (`resolveSafeHerbCtaSlug` returns `null`, `ToxicityAlertCard` renders instead).
   - Articles flagged `health_sensitive = true` must render dual YMYL disclaimers (top + bottom).
2. **Editorial Audit v2.0 (`src/shared/articleAudit.ts`)**:
   - Flagship articles follow the 10-block structure (Answer-First, Cover Image, `:::story`, `:::counterpoint`, `:::experiment`, Canonical SVG `[diagram]`, Markdown Comparison Table, Red Flags `>`, Micro-Habit Swap, FAQ) and are validated by `tests/batch1Articles.test.ts` and `tests/articleAudit.test.ts`.
3. **Google AdSense & SEO Integrity**:
   - AdSense script (`ca-pub-3870700037968322`) lives in `index.html` and is **automatically stripped by `HTMLRewriter` in `src/worker.ts`** on `noindex` routes (`/admin/*`, `/embed/*`, 404s). Never remove this strip logic or edit `public/ads.txt` without publisher authorization.
4. **Cloudflare D1 SQL Rules (`migrations/*.sql` & `src/worker.ts`)**:
   - **Zero `--` SQL comments** inside D1 migration files or runtime queries.
   - **Zero CTEs (`WITH ... AS (...)`)**; write direct parameterized `SELECT / INSERT / UPDATE / DELETE` statements using `.prepare(sql).bind(...)`.
   - Never overwrite existing migrations (`0001`–`0006`); always append a new sequential migration file.
5. **Zero-LLM Public Runtime**:
   - All public reading, search, filtering, quiz, checklist, and funnel routes are 100% deterministic TypeScript/SQL with zero LLM calls. `@google/genai` is strictly isolated to Admin-authenticated AI Studio / Cron drafts.
6. **Secrets & Bindings**:
   - Never commit `ADMIN_TOKEN` or `GEMINI_API_KEY` or expose them in `VITE_*` client bundles.
   - Never rename Cloudflare bindings (`ASSETS`, `DB`, `KV`, `R2`) in `wrangler.jsonc`.
7. **Dual-Server Parity**:
   - When adding or changing an API endpoint, update **both** `src/worker.ts` (Cloudflare production) and `server.ts` (local dev/preview) to keep contracts in sync.

---

## 6. Local Setup, Verification & Deployment

### Local Development
```bash
npm install
npm run dev
# Opens Express + Vite dev server at http://localhost:3000
```

### Verification Gate (Run Before Every Commit / PR)
```bash
npm run lint                                # tsc --noEmit
npm run test                                # 12 Vitest suites (41 tests)
npx --yes tsx --test src/shared/core.test.ts # 6 pure domain unit tests
npm run build                               # Vite production bundle -> dist/
```

### Cloudflare D1 Migrations & Seeding
```bash
npx wrangler login

# Production (Remote D1)
npm run db:migrate:remote
npm run db:seed:bootstrap:remote

# Local Wrangler D1
npm run db:migrate:local
npm run db:seed:bootstrap:local
npm run db:seed:sample:local
```

### Cloudflare Secrets & Deploy
```bash
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put GEMINI_API_KEY

npm run build
npm run deploy
```

### CI/CD (`.github/workflows/deploy.yml`)
Automated on Node.js 22 with concurrency locking:
`typecheck → vitest → vite build → wrangler d1 migrations apply chualanh-db --remote → wrangler deploy`.
Required GitHub Actions Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

### Post-Deploy Admin Setup
1. Bind custom domains `chualanh.net` and `www.chualanh.net` to Worker `chualanh-net`.
2. Open **Cổng Biên tập viên** (footer) or `/admin`, authenticate with `ADMIN_TOKEN`, and replace placeholder URLs in `/admin/funnel`:
   - `[DOMAIN_BAN_HANG_THUC_DUONG]`
   - `[DOMAIN_BAN_HANG_DUOC_THAO_UC]`
   - `[LINK_ZALO_HOAC_FORM_TU_VAN]`
3. Run **Rebuild FTS5 Index** and **Purge Edge Cache / llms.txt** inside `/admin/seo-geo`.
