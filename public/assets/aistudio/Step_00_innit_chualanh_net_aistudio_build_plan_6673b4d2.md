# Kế Hoạch Build Toàn Diện cho Google AI Studio: chualanh.net (Cloudflare Full-Stack Blueprint)

Bản kế hoạch này kết hợp **hạ tầng Cloudflare đã khởi tạo sẵn (`chualanh`)** với kiến trúc **Modular Monolith + Clean Architecture (10 Module)** cho nền tảng tri thức độc lập **chualanh.net** — thuần túy giáo dục lối sống thuận tự nhiên, thực dưỡng hiện đại, dược thảo Úc tham khảo, tích hợp **Phễu Marketing Đại Dương Sâu**, **Chuẩn SEO + GEO** và **AI Content Factory** vận hành ở chi phí **$0/tháng trên Cloudflare Free**. Toàn bộ nội dung và thương hiệu đứng tên **Ban Biên Tập chualanh.net**, hoàn toàn độc lập, không gắn liền với bất kỳ cá nhân hay kênh bên ngoài nào.

---

## 1. Thông số Hạ tầng Cloudflare & Bộ File Cấu hình Chuẩn

### 1.1. Thông số tài nguyên đã khởi tạo sẵn
```yaml
PROJECT_NAME: "chualanh"
D1_NAME: "chualanh-db"
D1_ID: "37341aeb-1f95-4c6c-93f8-2a710e685619"
KV_ID: "5e80acd6811646889778f885845338e6"
R2_BUCKET: "chualanh-r2"
```

### 1.2. Quy ước Runtime & Bảo mật bắt buộc cho AI Studio
1. **Runtime thuần Web Standards:** Cloudflare Workers (`src/worker.ts`) + Static Assets (`./dist` qua `env.ASSETS`) + D1 (`env.DB`) + KV (`env.KV`) + R2 (`env.R2`). **Tuyệt đối không** import thư viện Node.js thuần (`fs`, `path`, `os`).
2. **Bảo mật tập trung:** Mọi request `POST`, `PUT`, `DELETE` trên `/api/*` (ngoại trừ `POST /api/auth/verify`) và `POST /api/upload` bắt buộc kiểm tra `Authorization: Bearer <ADMIN_TOKEN>` khớp với `env.ADMIN_TOKEN` bằng hàm so sánh hằng thời gian (`verifyAdminToken`).
3. **Quản trị trên Frontend:** Tích hợp Modal **"Quản trị (Admin)"** nhập `ADMIN_TOKEN`, gọi `POST /api/auth/verify`, lưu token vào `sessionStorage` để mở khóa toàn bộ quyền CMS (Thêm/Sửa/Xóa nội dung, Upload ảnh R2, Quản trị Phễu và AI Content Studio).
4. **Hạ tầng Cơ sở dữ liệu:** Thay bảng mẫu `items` bằng trọn bộ **22 bảng** trong `chualanh_net_d1_schema.sql` (đổi tên thành `./schema.sql` ở thư mục gốc repo) và nạp dữ liệu chuẩn từ `chualanh_net_d1_seed.sql` (đổi tên thành `./seed.sql`).

### 1.3. File `wrangler.jsonc` (Chuẩn triển khai kèm Cron AI)
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "chualanh",
  "main": "src/worker.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "chualanh-db",
      "database_id": "37341aeb-1f95-4c6c-93f8-2a710e685619"
    }
  ],
  "kv_namespaces": [
    {
      "binding": "KV",
      "id": "5e80acd6811646889778f885845338e6"
    }
  ],
  "r2_buckets": [
    {
      "binding": "R2",
      "bucket_name": "chualanh-r2"
    }
  ],
  "triggers": {
    "crons": ["0 1 * * *"]
  }
}
```

### 1.4. File `package.json` (Đồng bộ React 19 + Vite 6 + Tailwind 3.4 + Wrangler 4)
```json
{
  "name": "chualanh",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "typecheck": "tsc --noEmit",
    "preview": "wrangler dev",
    "deploy": "wrangler deploy",
    "db:init": "wrangler d1 execute chualanh-db --remote --file=./schema.sql",
    "db:seed": "wrangler d1 execute chualanh-db --remote --file=./seed.sql",
    "db:init:local": "wrangler d1 execute chualanh-db --local --file=./schema.sql",
    "db:seed:local": "wrangler d1 execute chualanh-db --local --file=./seed.sql"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "lucide-react": "^0.460.0"
  },
  "devDependencies": {
    "@cloudflare/workers-types": "^4.20261201.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^3.4.15",
    "typescript": "^5.7.2",
    "vite": "^6.0.0",
    "wrangler": "^4.0.0"
  }
}
```

### 1.5. Interface `Env` chuẩn trong `src/shared/env.ts` & `src/worker.ts`
```typescript
export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  ADMIN_TOKEN: string;
  GEMINI_API_KEY?: string; // Secret cho Module AI Content Factory (Phase 6)
}
```

---

## 2. Tư duy Đột phá: Interactive Habit OS, Phễu Đại Dương Sâu & SEO/GEO

1. **Hệ điều hành Thói quen trên Smartphone (Interactive Habit OS):**
   - **Thẻ Đổi Thói Quen Nhỏ (`MicroHabitSwapCard`)** trong từng bài viết: Biến kiến thức thành 1 hành động cụ thể ngay hôm nay (*Ví dụ: Ăn tối sau 20h → Ăn chiều trước 18h & ngủ khung giờ vàng 22h–02h*).
   - **Mini-Quiz 30 giây trên di động:** *"Bữa ăn hiện tại của bạn đang nghiêng Âm hay Dương?"* → gợi ý thực phẩm Câu số 5 + phác đồ 7 bước quân bình + hộp CTA phễu tự nhiên.
   - **Checklist 7 ngày rèn thói quen** lưu ngay trên `localStorage` của trình duyệt (không cần đăng nhập) giúp người đọc quay lại `chualanh.net` mỗi ngày.
2. **Chiến lược Marketing Đại Dương Sâu (Giáo dục → Định hướng → Tạo nhu cầu → Trang bán hàng chung):**
   - `chualanh.net` giữ trọn vai trò thư viện tri thức khách quan chuẩn YMYL, sau đó điều hướng người đọc có nhu cầu về hệ thống trang bán hàng chung (Thực dưỡng & Dược thảo Úc) qua Edge Redirector `GET /go/:ctaSlug` ngay trong `src/worker.ts`.
   - Đổi tên miền cửa hàng đích **1 lần duy nhất** trong bảng `funnel_destinations` (tại `/admin/funnel`) là tự động cập nhật toàn site; tự động gắn UTM và ghi nhận click bất đồng bộ bằng `ctx.waitUntil(...)` không làm chậm người dùng.
3. **Chuẩn SEO + Chuẩn GEO (Tối ưu trích dẫn AI Search):**
   - `src/worker.ts` phục vụ trực tiếp `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` (cache trên `env.KV` 12 giờ) kèm khối **Answer-First (40–60 từ)** và Schema.org JSON-LD (`WebSite`, `Organization`, `MedicalWebPage`, `Article`, `HowTo`, `Product`, `FAQPage`).
   - Hỗ trợ SPA Fallback thông minh trong `src/worker.ts`: mọi route giao diện (`/thuc-pham`, `/duoc-thao-uc`, `/phac-do`, `/bai-viet/:slug`, `/admin`) khi không khớp file tĩnh trong `./dist` đều trả `index.html` kèm chèn động thẻ `<title>`, `<meta name="description">`, Open Graph và JSON-LD bằng `HTMLRewriter` của Cloudflare Workers để Googlebot và AI Crawler đọc chuẩn 100%.

---

## 3. Kiến trúc Modular Monolith + Clean Architecture (10 Module)

Toàn bộ Backend nằm trong `src/worker.ts` (Composition Root không cần framework nặng) điều phối **10 module độc lập**. Mỗi module tách rõ 4 tầng `domain/` → `application/` → `infrastructure/` → `interface/` và chỉ giao tiếp qua `index.ts`:

```text
chualanh/
├── .github/workflows/deploy.yml          # CI/CD: Typecheck -> Build -> Migrate D1 -> Wrangler Deploy
├── schema.sql                            # Từ chualanh_net_d1_schema.sql (22 bảng SQLite + FTS5)
├── seed.sql                              # Từ chualanh_net_d1_seed.sql (dữ liệu tri thức độc lập)
├── wrangler.jsonc                        # Đã điền sẵn ID D1, KV, R2, ASSETS, Cron
├── package.json                          # React 19, Vite 6, Tailwind 3.4, Wrangler 4
├── src/
│   ├── shared/                           # Env, CORS, jsonResponse, verifyAdminToken, YMYL Guard, KV Cache helper
│   ├── modules/                          # 10 MODULE ĐỘC LẬP (MODULAR MONOLITH)
│   │   ├── admin-auth/                   # POST /api/auth/verify (Bearer ADMIN_TOKEN) + Audit Logs
│   │   ├── catalog-foods/                # GET/POST/PUT/DELETE Thực phẩm Câu 3 & Câu 5 + KV cache
│   │   ├── catalog-herbs/                # GET/POST/PUT/DELETE Dược thảo Úc + Cảnh báo độc tính cao
│   │   ├── protocols-conditions/         # 7 bước quân bình, Ngủ giờ vàng, Thở cơ hoành, Bệnh lý tham khảo
│   │   ├── editorial-articles/           # Bài viết CMS, Ban Biên Tập, Kho knowledge_units, Micro-Habit Swap
│   │   ├── funnel-routing/               # GET /go/:ctaSlug (302 + UTM + ctx.waitUntil) & CRUD Phễu
│   │   ├── ai-content-factory/           # Pipeline 6 bước Gemini API + Cron scheduled() + YMYL Check
│   │   ├── media-r2/                     # POST /api/upload & GET /api/files/:key (env.R2 + r2_media_assets)
│   │   ├── search-fts/                   # GET /api/search?q=... (FTS5 tiếng Việt không dấu < 50ms)
│   │   └── seo-geo/                      # /robots.txt, /sitemap.xml, /llms.txt, /llms-full.txt, HTMLRewriter
│   ├── worker.ts                         # Composition Root: fetch() + scheduled() + SPA Fallback
│   └── web/                              # React 19 + Tailwind CSS (Mobile-First Public UI + Admin Modal/CMS)
│       ├── components/                   # MobileBottomNav, AdminLoginModal, MicroHabitSwapCard, FunnelCtaBox, YmylBanner
│       ├── pages/                        # Home, Foods, Herbs, Protocols, ArticleDetail, Quiz, AdminCMS
│       ├── hooks/                        # useAdminAuth (sessionStorage), useHabitChecklist (localStorage)
│       └── services/                     # API client tự gắn Authorization: Bearer <token>
└── dist/                                 # Build output của Vite (binding ASSETS)
```

---

## 4. Quy trình AI Tự Động Viết Bài Có Định Hướng (Grounded AI Content Factory)

Hạ tầng D1 đã tạo sẵn 4 bảng (`ai_content_pillars`, `ai_prompt_templates`, `ai_editorial_jobs`, `ai_job_step_logs`) chạy tự động qua `scheduled()` trong `src/worker.ts` (Cron `0 1 * * *`) hoặc bấm chạy tay trong `/admin/ai-studio` (yêu cầu `ADMIN_TOKEN`):

```mermaid
flowchart LR
    P["1. Trụ cột & Cron<br/>(ai_content_pillars + 01:00 UTC)"] --> R["2. Nạp tri thức nội bộ D1<br/>(knowledge_units, Câu 3/5, Dược thảo)"]
    R --> W["3. Gemini API viết bài<br/>(Markdown + Micro-Habit Swap)"]
    W --> C["4. Kiểm duyệt YMYL tự động<br/>(Chặn từ cấm & độc tính cao)"]
    C -->|Đạt chuẩn| G["5. Tối ưu SEO/GEO & Phễu<br/>(geo_direct_answer, FAQ, /go/:cta)"]
    G --> H["6. Duyệt 1 chạm trong Admin<br/>(Xuất bản + Xóa KV + Cập nhật FTS5)"]
```

- **Chống ảo giác tuyệt đối:** AI chỉ trích xuất kiến thức từ `knowledge_units`, `food_items`, `healing_protocols`, `australian_herbs` trong `env.DB`; luôn đứng tên **Ban Biên Tập chualanh.net**.
- **Cổng an toàn YMYL:** Tự động rà soát `forbidden_claims_json` (chặn *"chữa khỏi 100%"*, *"bỏ ngay thuốc tây"*, *"thần dược"*) và tự động chặn gắn nút mua hàng với nhóm `risk_level = 'high_toxicity_risk'` (như *Hạt mơ đắng Úc*).

---

## 5. Kế hoạch Build Từng Bước cho Google AI Studio (8 Phase)

Đính kèm 3 tệp `chualanh_net_d1_schema.sql` (đổi tên `schema.sql`), `chualanh_net_d1_seed.sql` (đổi tên `seed.sql`) và `chualanh_net_seed_data.json` vào Google AI Studio, sau đó chạy lần lượt từng Phase dưới đây.

### Phase 1: Khởi tạo Hạ tầng Chuẩn Cloudflare (`chualanh`), Khung Modular Monolith & Mobile-First UI
- **Mục tiêu:** Tạo đúng `wrangler.jsonc`, `package.json`, `src/worker.ts` theo blueprint đã khởi tạo sẵn, dựng khung 10 module + giao diện Public Mobile-First và Modal đăng nhập **"Quản trị (Admin)"**.
- **Prompt dán vào Google AI Studio:**
  > Hãy khởi tạo dự án fullstack cho nền tảng tri thức độc lập **chualanh.net** chạy trên Cloudflare Workers + Static Assets (`./dist`) + D1 (`env.DB`) + KV (`env.KV`) + R2 (`env.R2`) theo kiến trúc **Modular Monolith + Clean Architecture**.
  > 1. Tạo chính xác `wrangler.jsonc` (`name: "chualanh"`, `main: "src/worker.ts"`, `D1: chualanh-db / 37341aeb-1f95-4c6c-93f8-2a710e685619`, `KV: 5e80acd6811646889778f885845338e6`, `R2: chualanh-r2`, `assets: ./dist`, `crons: ["0 1 * * *"]`) và `package.json` (React 19, Vite 6, Tailwind CSS 3.4, lucide-react, Wrangler 4, scripts `db:init` và `db:seed`).
  > 2. Tạo `src/shared/` chứa `Env`, `CORS_HEADERS`, `jsonResponse`, hàm `verifyAdminToken` so sánh hằng thời gian cho `Authorization: Bearer <ADMIN_TOKEN>` và `YmylSafetyGuard`. Tuyệt đối không import `fs`, `path`, `os`.
  > 3. Tạo `src/worker.ts` là Composition Root: bảo vệ mọi request `POST`, `PUT`, `DELETE` và `POST /api/upload` bằng `verifyAdminToken`; hỗ trợ `POST /api/auth/verify`, `POST /api/upload`, `GET /api/files/:key` (R2) và fallback `env.ASSETS.fetch(request)` cho SPA.
  > 4. Thiết kế Frontend Mobile-First tối ưu smartphone (bảng màu xanh lá trầm + nền kem ấm, chữ thân bài ≥ 16px, nút chạm ≥ 44px, `MobileBottomNav` vùng ngón cái), tích hợp Modal **"Quản trị (Admin)"** nhập `ADMIN_TOKEN` (gọi `POST /api/auth/verify`, lưu `sessionStorage`) và 4 component cốt lõi: `MicroHabitSwapCard`, `FunnelCtaBox`, `YmylDisclaimerBanner`, `ToxicityAlertCard`.
  > 5. Nạp dữ liệu xem trước từ `chualanh_net_seed_data.json` khi chạy `npm run dev` (fallback khi chưa có D1). Toàn bộ nội dung đứng tên **Ban Biên Tập chualanh.net**.
- **Tiêu chí nghiệm thu (DoD):** `npm run typecheck` và `npm run build` xanh; mở modal Admin nhập token gọi đúng `/api/auth/verify`; hiển thị chuẩn trên 375px và 1280px.

### Phase 2: Triển khai API D1 (22 bảng), KV Cache-Aside, FTS5 & Bộ định tuyến Phễu `/go/:ctaSlug`
- **Mục tiêu:** Đấu nối `env.DB` và `env.KV` cho các module đọc/tra cứu và kích hoạt hệ thống phễu Đại Dương Sâu.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 2 cho **chualanh.net** trên kiến trúc `src/modules/` và `src/worker.ts`:
  > 1. Triển khai 4 tầng Clean Architecture (`domain`, `application`, `infrastructure`, `interface`) cho 4 module: `catalog-foods` (`/api/foods`), `catalog-herbs` (`/api/herbs`), `protocols-conditions` (`/api/protocols`, `/api/conditions`) và `editorial-articles` (`/api/articles`).
  > 2. Áp dụng mẫu **KV Cache-Aside** trên `env.KV` (TTL 300s–3600s, trả nguồn `KV_CACHE` / `D1_DATABASE`) và tự động xóa cache liên quan bằng `ctx.waitUntil(env.KV.delete(...))` khi có cập nhật.
  > 3. Triển khai module `search-fts`: `GET /api/search?q=...` truy vấn `search_index_fts` (hỗ trợ tìm tiếng Việt không dấu < 50ms).
  > 4. Triển khai module `funnel-routing`: API lấy CTA ngữ cảnh (chặn tuyệt đối nút mua hàng khi `risk_level = 'high_toxicity_risk'`) và Edge Redirector `GET /go/:ctaSlug` tự động ghép UTM từ `funnel_destinations`, trả `302 Redirect` và ghi lượt bấm vào `funnel_click_events` bằng `ctx.waitUntil(...)`.
- **DoD:** Chạy `wrangler dev` kiểm thử `/api/foods`, `/api/herbs`, `/api/search?q=gao+lut`, `/go/mua-immune-reviver` đều phản hồi chuẩn.

### Phase 3: Giao diện Public Interactive Habit OS (Thực phẩm Câu 3/5, Dược thảo, Quiz Âm–Dương)
- **Mục tiêu:** Hoàn thiện trải nghiệm người dùng trên smartphone nhằm giáo dục thói quen và tạo nhu cầu tự nhiên.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 3 cho Frontend Public của **chualanh.net** (`src/web/`):
  > 1. **Trang Thực phẩm (`/thuc-pham`)**: Bộ lọc 1 chạm `avoid_q3` (Câu 3 - Nên tạm tránh), `prefer_q5` (Câu 5 - Nên ưu tiên), `conditional`; thẻ hiển thị tính Âm/Dương, mẹo nấu và `FunnelCtaBox` trỏ `/go/mua-thuc-pham-cau-5`.
  > 2. **Trang Dược thảo Úc (`/duoc-thao-uc` & `:slug`)**: Lọc theo hệ cơ quan và mức rủi ro; hiển thị giá tham khảo VNĐ, cách dùng, nút `/go/mua-<slug>` (ẩn nút mua và bật `ToxicityAlertCard` đỏ cho *Hạt mơ đắng Úc*).
  > 3. **Công cụ tương tác giữ chân người đọc trên Smartphone**:
  >    - Mini-Quiz 30 giây *"Bữa ăn hôm nay của bạn đang nghiêng Âm hay Dương?"* (5 câu chạm nhanh) → gợi ý ngay thực phẩm Câu 5, phác đồ 7 bước và CTA phễu phù hợp.
  >    - **Checklist Thói quen 7 ngày** lưu tiến độ trên `localStorage` tại trang `/phac-do`.
  > 4. **Trang Bài viết (`/bai-viet/:slug`) & Bệnh lý (`/benh-ly/:slug`)**: Khối Answer-First (`geo_direct_answer`), nội dung Markdown, `MicroHabitSwapCard`, `FunnelCtaBox` và `YmylDisclaimerBanner`.
- **DoD:** Thao tác 1 tay mượt mà trên smartphone; Quiz và Checklist hoạt động không cần tài khoản.

### Phase 4: Module Chuẩn SEO & Chuẩn GEO tại Cloudflare Edge (`seo-geo`)
- **Mục tiêu:** Đảm bảo React SPA chạy trên `env.ASSETS` vẫn đạt điểm SEO 100 và được AI Search trích dẫn chuẩn xác.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 4 — xây dựng module `src/modules/seo-geo` gắn vào `src/worker.ts`:
  > 1. Các route Edge cache trên `env.KV` (TTL 43200s):
  >    - `GET /robots.txt`: Cho phép Googlebot, OAI-SearchBot, PerplexityBot, ClaudeBot; chặn `/admin/*`, `/api/*`, `/go/*`.
  >    - `GET /sitemap.xml`: Sinh động từ bảng `seo_geo_metadata` (`is_indexable = 1`).
  >    - `GET /llms.txt` và `GET /llms-full.txt`: Xuất bản đồ tri thức Markdown sạch của **chualanh.net** sắp xếp theo `llms_txt_priority DESC` kèm cảnh báo YMYL.
  > 2. Dùng `HTMLRewriter` của Cloudflare Workers trên nhánh SPA fallback (`env.ASSETS.fetch`) để chèn động `<title>`, `<meta name="description">`, Open Graph và `<script type="application/ld+json">` (Schema.org `WebSite`, `Organization`, `MedicalWebPage`, `Article`, `HowTo`, `Product`, `FAQPage`) đúng theo slug đang truy cập từ D1/KV.
- **DoD:** Kiểm tra `curl` tới `/llms.txt`, `/sitemap.xml` và `/bai-viet/...` đều thấy đủ meta SEO & JSON-LD ngay trong HTML trả về.

### Phase 5: Hệ thống Admin CMS Chuyên nghiệp (`/admin`) bảo vệ bằng `ADMIN_TOKEN`
- **Mục tiêu:** Biến Modal **"Quản trị (Admin)"** thành cổng vào CMS hoàn chỉnh cho quản trị nội dung, ảnh R2 và phễu Đại Dương Sâu.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 5 — xây dựng **Admin CMS (`/admin`)** tích hợp chặt với cơ chế `ADMIN_TOKEN` trong `sessionStorage`:
  > 1. Mọi lời gọi `POST`, `PUT`, `DELETE` và `POST /api/upload` từ Frontend đều tự động đính kèm header `Authorization: Bearer <token>`; nếu trả `401`, tự mở lại Modal đăng nhập **"Quản trị (Admin)"**.
  > 2. Các màn hình quản trị Full Responsive:
  >    - **Dashboard**: Tổng quan số liệu D1 + biểu đồ lượt click Phễu (`funnel_click_events`) theo ngày và top CTA.
  >    - **CRUD Nội dung**: Bài viết (`draft → review → published`), Thực phẩm, Dược thảo, Phác đồ, Bệnh lý, Kho `knowledge_units` (tự động đồng bộ `search_index_fts`, xóa `env.KV` và ghi `cms_audit_logs`).
  >    - **Quản trị Phễu (`/admin/funnel`)**: Chỉnh sửa 3 đích bán hàng (`funnel_destinations`) 1 nơi cho toàn bộ site và quản lý `funnel_cta_mappings`.
  >    - **Quản trị SEO/GEO (`/admin/seo-geo`)**: Sửa `geo_direct_answer`, `faq_json` và nút làm mới Cache `env.KV` & `/llms.txt`.
- **DoD:** Đăng nhập bằng `ADMIN_TOKEN` → thêm/sửa bài viết hoặc đổi URL đích trong `/admin/funnel` → thay đổi có hiệu lực ngay lập tức trên Public UI và `/go/:ctaSlug`.

### Phase 6: Module AI Tự Động Viết Bài (`ai-content-factory`) & Cron Worker
- **Mục tiêu:** Kích hoạt nhà máy nội dung AI có định hướng giáo dục thói quen lành mạnh, bám sát kho `knowledge_units` trong D1 và có cổng kiểm duyệt YMYL.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 6 — xây dựng module `src/modules/ai-content-factory` và gắn `scheduled()` vào `src/worker.ts`:
  > 1. Pipeline 6 bước gọi **Gemini API** (`env.GEMINI_API_KEY`) lấy dữ liệu thật từ `env.DB` (`knowledge_units`, `food_items`, `australian_herbs`, `healing_protocols`) theo `ai_content_pillars` và `ai_prompt_templates`:
  >    - Bước 1: `outline_brief` → Bước 2: `draft_writer` (Markdown + `micro_habit_swap_json`, đứng tên Ban Biên Tập chualanh.net) → Bước 3: `ymyl_fact_checker` (rà soát `forbidden_claims_json`, gán `ymyl_check_passed`) → Bước 4: `seo_geo_optimizer` (sinh `seo_geo_metadata` + FAQ) → Bước 5: `funnel_cta_weaver` (gắn CTA phễu an toàn) → Bước 6: Lưu vào `articles` (`review`) và chuyển job sang `pending_human_review`.
  > 2. Lưu log chi tiết từng bước vào `ai_job_step_logs`.
  > 3. Xuất `async scheduled(event, env, ctx)` trong `src/worker.ts` (khớp Cron `0 1 * * *` của `wrangler.jsonc`) để mỗi ngày tự động chạy 1–2 job `queued`.
  > 4. Màn hình **`/admin/ai-studio`** (bảo vệ bởi `ADMIN_TOKEN`): thêm chủ đề mới, chỉnh prompt, bấm **"Chạy AI viết ngay"** (`POST /api/ai/jobs/:id/run`), xem kết quả kiểm duyệt YMYL và bấm **"Duyệt & Xuất bản 1 chạm"**.
- **DoD:** Chạy job `job-0001-thoi-quen-gao-lut-7-ngay` → tạo bài hoàn chỉnh kèm `MicroHabitSwapCard` & báo cáo YMYL xanh → duyệt 1 chạm bài lên sóng và tìm thấy qua FTS5.

### Phase 7: Quản lý Media R2 (`chualanh-r2`) & Tối ưu Hiệu năng Smartphone (PWA)
- **Mục tiêu:** Tận dụng tối đa bucket `chualanh-r2` qua `/api/upload` và `/api/files/:key`, đồng thời tối ưu Core Web Vitals cho di động.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 7 — hoàn thiện module `media-r2` và PWA:
  > 1. Nâng cấp `POST /api/upload` (yêu cầu `ADMIN_TOKEN`): kiểm tra định dạng ảnh & dung lượng ≤ 5MB, lưu vào `env.R2` (`uploads/<entity>/<timestamp>-<uuid>.<ext>`), ghi metadata vào bảng `r2_media_assets` và trả về `/api/files/<key>`.
  > 2. Tối ưu `GET /api/files/:key` với `ETag`, `Cache-Control: public, max-age=31536000, immutable` và tạo thư viện chọn ảnh R2 trực tiếp trong trình soạn thảo CMS.
  > 3. Bổ sung `manifest.webmanifest`, `loading="lazy"`, kích thước ảnh cố định để đạt CLS < 0.05 và LCP < 1.8s trên smartphone.
- **DoD:** Upload ảnh từ CMS lưu thành công vào `chualanh-r2`, hiển thị ngay trên bài viết qua `/api/files/...`; Lighthouse Mobile Performance ≥ 90, SEO = 100.

### Phase 8: DevOps CI/CD (GitHub Actions → Cloudflare `chualanh`) & Go-Live
- **Mục tiêu:** Tự động hóa kiểm thử, build Vite và deploy lên Worker `chualanh` mỗi khi push lên nhánh `main`.
- **Prompt dán vào Google AI Studio:**
  > Tiếp tục Phase 8 — hoàn thiện DevOps và kiểm thử:
  > 1. Tạo `.github/workflows/deploy.yml` chạy khi push lên `main`: `npm ci` → `npm run typecheck` → `npm run build` → `npx wrangler deploy` (sử dụng Secrets `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`).
  > 2. Viết unit test kiểm chứng: (a) `verifyAdminToken` chặn request thiếu/sai Bearer token, (b) `YmylSafetyGuard` chặn từ cấm & chặn CTA cho `high_toxicity_risk`, (c) Bộ sinh UTM `/go/:ctaSlug` và `/llms.txt`.
  > 3. Tạo `README.md` ngắn gọn hướng dẫn nạp DB, cài Secrets và trỏ tên miền `chualanh.net`.
- **DoD:** Push lên GitHub → Actions xanh → website, Admin CMS, R2 Upload, AI Studio và Phễu `/go/...` vận hành trơn tru trên Cloudflare.

---

## 6. Lệnh CLI Khởi tạo Nhanh & Checklist Trước Khi Go-Live

Sau khi đồng bộ code từ Google AI Studio về máy/GitHub (đã đặt `schema.sql` và `seed.sql` ở thư mục gốc):

```bash
# 1. Khởi tạo 22 bảng trên Cloudflare D1 (chualanh-db)
npm run db:init

# 2. Nạp toàn bộ dữ liệu tri thức độc lập vào D1
npm run db:seed

# 3. Cài đặt Secret bảo mật trên Cloudflare Worker "chualanh"
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put GEMINI_API_KEY

# 4. Build Frontend (./dist) và triển khai lên Cloudflare
npm run build && npm run deploy
```

### 3 Biến giữ chỗ Phễu cần điền trong `/admin/funnel` (bảng `funnel_destinations`)
- `[DOMAIN_BAN_HANG_THUC_DUONG]` — Đường dẫn trang bán hàng Thực dưỡng chung.
- `[DOMAIN_BAN_HANG_DUOC_THAO_UC]` — Đường dẫn trang bán hàng Dược thảo Úc chung.
- `[LINK_ZALO_HOAC_FORM_TU_VAN]` — Kênh tư vấn lộ trình ăn uống & lối sống.
