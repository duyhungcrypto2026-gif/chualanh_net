# Kế Hoạch Tổng Thể Đột Phá (Open-Mind Master Blueprint): `chualanh.net`

> **Định vị cốt lõi:** Không xây dựng thêm một blog sức khỏe tĩnh hay trang bán hàng đơn thuần — **chualanh.net** là **Hệ Điều Hành Thói Quen & Tri Thức Sống Thuận Tự Nhiên (Interactive Habit OS)** hoàn toàn độc lập dưới **Ban Biên Tập chualanh.net**, kết hợp **Kiến trúc Modular Monolith + Clean Architecture**, **Chiến lược Marketing Đại Dương Sâu 2 chiều**, **AI Autonomous Content Factory** và **Hệ sinh thái vệ tinh dùng chung 1 lõi Cloudflare Free ($0/tháng)**.

---

## 1. Tư Duy Đột Phá & 5 Dấu Ấn Khác Biệt Không Thể Trộn Lẫn

Trong thời đại AI Search (Google AI Overviews, Gemini, ChatGPT, Perplexity), các website chỉ tổng hợp bài viết tĩnh sẽ mất dần lượt truy cập. **chualanh.net** phá vỡ khuôn mẫu bằng **5 dấu ấn trải nghiệm & kiến trúc**:

1. **Thanh "Nhịp Sinh Học Hôm Nay" (Live Circadian Banner) — Website "sống" theo đồng hồ người đọc:**
   - Tự đọc giờ thực tế trên thiết bị người dùng (không tốn server) để đổi gợi ý theo 4 khung giờ vàng: *Sáng (05h30–08h30)* gợi ý bữa sáng quân bình & đón nắng; *Trưa (11h00–13h30)* nhắc nhai kỹ & 5 phút thở giữa giờ; *Chiều (16h30–18h30)* nhắc ăn tối sớm cách giờ ngủ 4 tiếng; *Tối (21h00–22h30)* chuyển sang nghi thức thả lỏng đón **Giấc ngủ Giờ Vàng 22:00–02:00**.
2. **Thiết kế "Zen-Botanical" + Chế độ Đọc Ban Đêm Lọc Ánh Sáng Xanh (`Warm Night Mode`):**
   - Tích hợp thanh công cụ đọc thân thiện người dùng Việt trên smartphone: cỡ chữ **`A- / A+`**, **Lưu bài đọc sau (`localStorage`)**, **Warm Night Mode (`sepia-night`)** bảo vệ mắt trước 22h, thanh tiến độ đọc, tự ẩn header khi cuộn xuống, **Bảng tự biến thành Thẻ dọc trên màn hình 375px** và **Lightbox** phóng to mọi ảnh/sơ đồ.
3. **"Lộ Trình 3 Cột" (3-Pillar Pathway UI) & Nút Hành Động 1 Chạm:**
   - Thay vì bài viết rời rạc, mọi nhu cầu sức khỏe và kết quả **Mini-Quiz Âm–Dương 30 giây** đều quy tụ thành 1 bản đồ 3 cột trực quan: **`[1. Ăn uống Câu 5 & tránh Câu 3]` + `[2. Lối sống / Giấc ngủ / Hít thở 4 thì]` + `[3. Trợ phương Dược thảo Úc an toàn]`**.
   - Mỗi bài viết chứa thẻ **`MicroHabitSwapCard`** có nút **"Tôi sẽ thử hôm nay"** → bấm 1 chạm tự đẩy vào **Checklist 7 Ngày** (`localStorage`) của người dùng.
4. **Chiến lược Phễu Đại Dương Sâu 2 Chiều & Cổng An Toàn YMYL:**
   - **Chiều đi (Thu hút → Chuyển đổi):** Giáo dục khách quan → Định hướng lối sống → Điều hướng ngữ cảnh qua `/go/:ctaSlug` (và vệ tinh `go.chualanh.net`) tự gắn UTM, ghi click bất đồng bộ không làm trễ smartphone. Khóa cứng không gắn nút mua cho nhóm độc tính cao (`high_toxicity_risk`, như *Hạt mơ đắng Úc*).
   - **Chiều ngược (Tăng uy tín chốt đơn):** Cơ chế **`/embed/*` + `embed.js`** cho phép nhúng trực tiếp Thẻ tra cứu Câu 3/5 hoặc Kiến thức chuẩn YMYL từ `chualanh.net` vào bên trong các trang bán hàng chung (kiểm soát an toàn bằng `frame-ancestors`).
5. **AI Autonomous Content Factory Có Màng Lọc Kép & Chuẩn SEO + GEO Toàn Phần:**
   - Pipeline AI 6 bước chạy trên Cloudflare Cron (`0 1 * * *`) grounded 100% từ kho `knowledge_units` nội bộ trong D1, kết hợp **màng lọc kép** (`articleAudit.ts` deterministic tự loại trừ câu miễn trừ hợp lệ tránh báo động giả + AI fact-check) và duyệt xuất bản 1 chạm trên điện thoại.
   - Edge SSR bằng `HTMLRewriter` bơm sẵn nội dung + JSON-LD cho Googlebot, đồng thời xuất `/llms.txt` và `/llms-full.txt` chuẩn Markdown sạch để các hệ thống AI trích dẫn `chualanh.net`.

---

## 2. Hạ Tầng Cloudflare Đã Khởi Tạo Sẵn & Quy Ước Kỹ Thuật Bắt Buộc

### 2.1. Thông số tài nguyên Cloudflare (Giữ nguyên chính xác)
```yaml
PROJECT_NAME: "chualanh"
D1_NAME: "chualanh-db"
D1_ID: "37341aeb-1f95-4c6c-93f8-2a710e685619"
KV_ID: "5e80acd6811646889778f885845338e6"
R2_BUCKET: "chualanh-r2"
```

### 2.2. File `wrangler.jsonc` chuẩn triển khai
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "chualanh",
  "main": "src/worker/index.ts",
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

### 2.3. Kiến trúc Modular Monolith + Clean Architecture (10 Module)
```text
chualanh/
├── .github/workflows/deploy.yml        # CI/CD: typecheck -> test -> build -> migrate D1 -> deploy
├── migrations/
│   ├── 0001_initial_schema.sql         # 22 bảng SQLite + FTS5 (từ chualanh_net_d1_schema.sql)
│   ├── 0002_seed_chualanh.sql          # Kho tri thức độc lập (từ chualanh_net_d1_seed.sql)
│   └── 0003_glossary_and_diagrams.sql  # Bảng glossary_terms (chạm-để-xem) & diagrams (shortcode)
├── public/
│   ├── _headers                        # CSP chặt, HSTS, noindex /admin, frame-ancestors cho /embed/*
│   ├── fonts/                          # Tự host font tiếng Việt .woff2 (preload không giật chữ)
│   ├── manifest.webmanifest            # PWA cài lên màn hình chính smartphone
│   └── sw.js                           # Service Worker đọc offline
├── src/
│   ├── shared/                         # DTO (contracts.ts), articleAudit.ts, diagramShortcode.ts, ymylGuard.ts
│   ├── worker/
│   │   ├── index.ts                    # Entrypoint: fetch() + scheduled() Cron
│   │   ├── container.ts                # Composition Root nối Port <-> D1/KV/R2 Repository
│   │   ├── core/http/                  # auth.ts (ADMIN_TOKEN hằng thời gian), cache.ts (2 tầng + Weak ETag), rateLimit.ts
│   │   └── modules/                    # 10 MODULE ĐỘC LẬP (domain / application / infrastructure / interface)
│   │       ├── admin-auth/             # POST /api/auth/verify + Audit Logs
│   │       ├── catalog-foods/          # Thực phẩm Câu 3 & Câu 5
│   │       ├── catalog-herbs/          # Dược thảo Úc & Cảnh báo an toàn YMYL
│   │       ├── protocols-conditions/   # 7 bước quân bình, Ngủ giờ vàng, Thở 4 thì, Lộ trình 3 cột
│   │       ├── editorial-articles/     # Bài viết CMS, knowledge_units, glossary_terms, diagrams
│   │       ├── funnel-routing/         # GET /go/:ctaSlug (302 + UTM + runBg) & CRUD Phễu
│   │       ├── ai-content-factory/     # Pipeline 6 bước Gemini API + Cron + articleAudit kép
│   │       ├── media-r2/               # POST /api/upload & GET /api/files/:key (chualanh-r2)
│   │       ├── search-fts/             # GET /api/search?q=... (FTS5 tiếng Việt không dấu < 50ms)
│   │       └── seo-geo/                # /robots.txt, /sitemap.xml, /llms.txt, /llms-full.txt, HTMLRewriter SSR, /embed/*
│   └── web/
│       ├── app/                        # Layout.tsx (Live Circadian Bar, Cmd+K, BottomNav), router.tsx (lazy + preloadRoute)
│       ├── features/                   # home, foods, herbs, protocols, quiz, articles, embed, admin (TipTap + Audit + AI Studio)
│       └── shared/                     # api client (prefetchApi), hooks (useReaderPrefs, useArticleEnhancer, useReadingProgress), ui
├── tsconfig.base.json / tsconfig.web.json / tsconfig.worker.json
├── wrangler.jsonc
└── package.json
```

### 2.4. Nguyên tắc cốt lõi (Không bao giờ vi phạm)
- **Thuần Web Standards:** Tuyệt đối không import `fs`, `path`, `os` trong `src/worker/`.
- **Bảo mật tập trung:** Mọi `POST`, `PUT`, `DELETE` dưới `/api/*` (trừ `/api/auth/verify`) và `POST /api/upload` bắt buộc qua `verifyAdminToken` (so sánh XOR hằng thời gian với `env.ADMIN_TOKEN`) và `rateLimit` theo IP trên `env.KV`.
- **Độc lập thương hiệu 100%:** Toàn bộ giao diện, SEO, JSON-LD, `/llms.txt` và bài AI đứng tên **Ban Biên Tập chualanh.net**, không chứa tên cá nhân hay kênh bên ngoài.

---

## 3. Lộ Trình Triển Khai 6 Giai Đoạn cho Google AI Studio (Copy-Paste Prompts)

Đính kèm các tệp `chualanh_net_d1_schema.sql`, `chualanh_net_d1_seed.sql`, `chualanh_net_seed_data.json` cùng tài liệu này vào Google AI Studio, triển khai tuần tự từ Giai đoạn 1 → 6 và commit GitHub sau mỗi DoD.

### Giai đoạn 1: Khởi tạo Xương sống Modular Monolith, Cache 2 Tầng & Bảo mật Edge
**Prompt dán vào Google AI Studio:**
```text
Hãy khởi tạo dự án fullstack cho nền tảng tri thức độc lập chualanh.net trên Cloudflare Workers + Static Assets (./dist) + D1 (env.DB) + KV (env.KV) + R2 (env.R2) theo kiến trúc Modular Monolith + Clean Architecture.

1. Cấu hình chính xác:
   - Tạo `wrangler.jsonc` với name="chualanh", main="src/worker/index.ts", D1 chualanh-db (37341aeb-1f95-4c6c-93f8-2a710e685619), KV (5e80acd6811646889778f885845338e6), R2 (chualanh-r2), crons=["0 1 * * *"].
   - Tạo `package.json` (React 19, Vite 6, Tailwind CSS, lucide-react, zod, Wrangler 4, Vitest), tách `tsconfig.base.json`, `tsconfig.web.json`, `tsconfig.worker.json` (`tsc -b`).
   - Tuyệt đối KHÔNG import `fs`, `path`, `os` trong code Worker.
2. Chuẩn hóa DB `migrations/`:
   - Đặt `0001_initial_schema.sql` (22 bảng), `0002_seed_chualanh.sql`, và tạo `0003_glossary_and_diagrams.sql` thêm bảng `glossary_terms` (kèm 15 thuật ngữ cốt lõi như Âm–Dương, Câu số 3, Câu số 5, Cháo Nano, Giấc ngủ Giờ Vàng, Hít thở cơ hoành 4 thì) và bảng `diagrams`.
3. Tầng lõi `src/worker/core/http/` & `src/worker/container.ts`:
   - `auth.ts`: `verifyAdminToken` so sánh hằng thời gian `Authorization: Bearer <ADMIN_TOKEN>`.
   - `rateLimit.ts`: Giới hạn tần suất theo IP qua `env.KV` cho `/api/auth/verify` và mọi API ghi.
   - `cache.ts`: Cache 2 tầng (`caches.default` + `env.KV`), `inFlight` Map chống Thundering Herd, tính Weak ETag (FNV-1a) hỗ trợ `304 Not Modified`, tự tắt cache ở dev/preview, helper `runBg` an toàn khi chạy Vitest.
   - `container.ts`: Composition Root nối Interface <-> D1/KV/R2 Repository, xác thực đầu vào API bằng `zod`.
4. Tạo `public/_headers` (CSP chặt, HSTS preload, X-Frame-Options DENY trừ `/embed/*`, `X-Robots-Tag: noindex, nofollow` cho `/admin/*`, cache 1 năm cho `/assets/*` và `/fonts/*`, `no-cache` cho `/sw.js`).
5. Triển khai các API nền trong `src/worker/index.ts`: `POST /api/auth/verify`, `POST /api/upload` (R2), `GET /api/files/:key` (R2 + ETag), `GET /api/foods`, `GET /api/herbs`, `GET /api/protocols`, `GET /api/conditions`, `GET /api/articles`, `GET /api/glossary`, `GET /api/search?q=...` (FTS5 tiếng Việt không dấu).
```
- **DoD Giai đoạn 1:** `npm run typecheck && npm run build` xanh; gọi lại API GET kèm `If-None-Match` trả `304`; gọi sai `/api/auth/verify` liên tục trả `429`.

---

### Giai đoạn 2: Giao diện "Zen-Botanical", Live Circadian Bar, Warm Night Mode & Preload Tức Thì
**Prompt dán vào Google AI Studio:**
```text
Tiếp tục Giai đoạn 2 — xây dựng Frontend Mobile-First đột phá cho chualanh.net trong `src/web/`:

1. Hệ thống định tuyến siêu tốc (`src/web/app/router.tsx` & `src/web/shared/api/client.ts`):
   - `HomePage` tải trực tiếp, mọi trang khác tách chunk bằng `React.lazy`.
   - Xây dựng `prefetchApi(path)` và `preloadRoute(path)`: khi di chuột (`onMouseEnter`) hoặc chạm tab điều hướng/thẻ bài viết, tự động tải trước đồng thời JS chunk lẫn API. Fallback sang `chualanh_net_seed_data.json` khi chạy `vite dev` không có D1.
2. Dấu ấn thiết kế "Zen-Botanical" & Trải nghiệm Smartphone (`Layout.tsx`):
   - Bảng màu thiên nhiên dịu mắt (xanh lá trầm `#1B4332`, nền kem ấm `#FAF8F5`) kèm chế độ **Warm Night Mode (`sepia-night`)** lọc ánh sáng xanh cho buổi tối.
   - **Live Circadian Banner** gọn đẹp ngay đầu trang: tự nhận diện giờ thực tế trên máy người dùng (Sáng / Trưa / Chiều 17h30 nhắc ăn sớm / Tối 21h30 chuẩn bị ngủ Giờ Vàng 22h–02h) kèm nút hành động phù hợp.
   - Thanh `MobileBottomNav` vùng ngón cái (Trang chủ, Thực phẩm, Dược thảo, Phác đồ, Tìm kiếm), tự ẩn thanh phụ khi cuộn xuống (`useScrollDirection`), phím tắt `Ctrl/Cmd + K` mở `SearchDialog` tìm kiếm FTS5 tức thì.
   - Modal **"Quản trị (Admin)"** nhập `ADMIN_TOKEN` (gọi `POST /api/auth/verify`, lưu `sessionStorage`).
3. Bộ hooks cá nhân hóa (`useReaderPrefs.ts`, `useReadingProgress.ts`):
   - Đổi cỡ chữ `A- / A+` (`sm | md | lg`), bật/tắt `Warm Night Mode`, Lưu bài đọc sau (`Saved Articles` trên `localStorage`, đồng bộ đa tab) và thanh tiến độ đọc ở đỉnh bài viết.
4. Tạo 4 component cốt lõi: `MicroHabitSwapCard` (có nút **"Tôi sẽ thử hôm nay"** đẩy thẳng vào Checklist 7 ngày trên `localStorage`), `FunnelCtaBox`, `YmylDisclaimerBanner`, `ToxicityAlertCard`.
```
- **DoD Giai đoạn 2:** Di chuột lên menu thấy preload chunk + API; bật `Warm Night Mode` & `A+` lưu bền vững qua reload; hiển thị chuẩn 375px không tràn ngang.

---

### Giai đoạn 3: Interactive Habit OS (Lộ Trình 3 Cột, Quiz 30 Giây & `useArticleEnhancer`)
**Prompt dán vào Google AI Studio:**
```text
Tiếp tục Giai đoạn 3 — hoàn thiện các trang Public tương tác và bộ làm giàu bài viết cho chualanh.net:

1. Trang Thực phẩm (`/thuc-pham` & `:slug`) và Dược thảo Úc (`/duoc-thao-uc` & `:slug`):
   - Bộ lọc 1 chạm `prefer_q5` (Câu 5), `avoid_q3` (Câu 3), `conditional`; lọc Dược thảo theo hệ cơ quan và mức rủi ro.
   - RÀNG BUỘC AN TOÀN: Nếu `risk_level === 'high_toxicity_risk'` (ví dụ Hạt mơ đắng Úc), ẩn tuyệt đối mọi nút mua hàng và hiển thị `ToxicityAlertCard` đỏ.
2. **Lộ Trình 3 Cột (3-Pillar Pathway UI)** tại `/benh-ly/:slug` & **Mini-Quiz Âm–Dương 30 giây** (`/quiz-am-duong`):
   - Quiz 5 câu chạm nhanh → trả kết quả ngay dưới dạng **Lộ trình 3 cột**: `[1. Ăn uống Câu 5]` + `[2. Thói quen / Giấc ngủ / Thở 4 thì]` + `[3. Trợ phương tham khảo an toàn]` + nút lưu vào **Checklist 7 Ngày** tại `/phac-do`.
3. Bộ làm giàu nội dung bài viết (`src/shared/diagramShortcode.ts` & `src/web/shared/hooks/useArticleEnhancer.ts`):
   - **Từ điển chạm-để-xem (Inline Glossary)**: Dùng `TreeWalker` bọc lần xuất hiện đầu tiên của từng thuật ngữ từ `/api/glossary` thành `<abbr class="gl" tabindex="0">` (tự bỏ qua tiêu đề, link, bảng, sơ đồ).
   - **Shortcode Sơ đồ** `[diagram slug="..." caption="..." format="svg|png"]` mở rộng thành `<figure>` có nút phóng to vào Lightbox `ImageViewer.tsx`.
   - **Responsive Table-to-Card**: Tự gắn `data-label` từ `<thead>` vào `<td>` cho mọi bảng ≥ 3 cột để trên smartphone tự xếp thành thẻ dọc dễ đọc.
   - **Auto-TOC** trích từ `<h2 id="...">`, `LiteYouTube` (`youtube-nocookie.com`) và nút Chia sẻ (`navigator.share`).
```
- **DoD Giai đoạn 3:** Bấm *"Tôi sẽ thử hôm nay"* trên bài viết thấy xuất hiện ngay trong Checklist 7 ngày; chạm vào thuật ngữ gạch chân trong bài hiện giải nghĩa tại chỗ; bảng so sánh trên 375px hiển thị dạng thẻ dọc.

---

### Giai đoạn 4: Edge SEO/GEO Toàn Phần & Phễu Đại Dương Sâu 2 Chiều (`/go/*` + `/embed/*`)
**Prompt dán vào Google AI Studio:**
```text
Tiếp tục Giai đoạn 4 — xây dựng module `seo-geo`, `funnel-routing` và `embed` trên Worker:

1. Edge SEO & GEO (`src/worker/modules/seo-geo/`):
   - `GET /robots.txt` (cho phép Googlebot, OAI-SearchBot, PerplexityBot, ClaudeBot; chặn `/admin/*`, `/api/*`, `/go/*`).
   - `GET /sitemap.xml`, `GET /llms.txt` và `GET /llms-full.txt` (cache 12 giờ trên `env.KV` + Weak ETag, xuất Markdown sạch theo `llms_txt_priority DESC` kèm cảnh báo YMYL, đứng tên Ban Biên Tập chualanh.net).
   - **Edge SSR toàn phần (`prerender.ts`)**: Dùng `HTMLRewriter` chèn `<title>`, `<meta name="description">`, canonical, Open Graph, Schema.org JSON-LD (`WebSite`, `Organization`, `MedicalWebPage`, `Article`, `HowTo`, `Product`, `FAQPage`) và nội dung bài đã mở rộng shortcode vào HTML trả về cho bot; kèm `stale-while-revalidate=3600` và `Link` preload font `.woff2`.
2. Phễu Đại Dương Sâu 2 Chiều:
   - **Chiều đi (`GET /go/:ctaSlug`)**: Tra `funnel_cta_mappings` JOIN `funnel_destinations` qua cache 2 tầng, chặn tuyệt đối nếu `high_toxicity_risk`, tự ghép UTM (`utm_source`, `utm_medium`, `utm_campaign`), dùng `runBg` ghi nhận click vào `funnel_click_events` (hoặc `env.ANALYTICS` nếu bật Workers Analytics Engine) rồi trả `302 Redirect`.
   - **Chiều ngược (`/embed/bai-viet/:slug`, `/embed/thuc-pham/:slug` & `GET /embed.js`)**: Giao diện nhúng tối giản không Header/Footer kèm `useEmbedHeight.ts` tự co giãn iframe qua `postMessage`, để các trang bán hàng chung nhúng trực tiếp kiến thức chuẩn YMYL từ `chualanh.net`.
```
- **DoD Giai đoạn 4:** `curl` tới `/bai-viet/...` thấy đủ JSON-LD và nội dung HTML; `/llms.txt` sạch; `/go/mua-immune-reviver` trả `302` kèm UTM; `/embed/thuc-pham/...` co giãn chiều cao tự động trong iframe.

---

### Giai đoạn 5: Admin CMS Chuyên Nghiệp (TipTap + `articleAudit` Thông Minh) & AI Content Factory 6 Bước
**Prompt dán vào Google AI Studio:**
```text
Tiếp tục Giai đoạn 5 — xây dựng Admin CMS (`/admin`) và Nhà máy Nội dung AI (`ai-content-factory`), bảo vệ 100% bằng `Authorization: Bearer <ADMIN_TOKEN>`:

1. Bộ chấm điểm & Kiểm duyệt YMYL thông minh (`src/shared/articleAudit.ts` & `ArticleAuditPanel.tsx`):
   - Chấm điểm 0–100 với 3 nhóm `blockers`, `warnings`, `passes` (tiêu đề, `geo_direct_answer`, ảnh bìa, H2, `MicroHabitSwapCard`, từ cấm YMYL, từ khóa bệnh lý nhạy cảm).
   - QUAN TRỌNG: Tự loại trừ các cụm miễn trừ hợp lệ (như "không thay thế thuốc chữa bệnh") trước khi quét từ cấm YMYL để tránh báo động giả.
2. Giao diện Admin CMS Full Responsive (`/admin`):
   - **Dashboard**: Số liệu D1 + thống kê lượt click Phễu (`funnel_click_events`) theo ngày và top CTA.
   - **Soạn thảo Bài viết trực quan**: Tích hợp TipTap (`RichEditor.tsx` hỗ trợ bảng, ảnh R2 qua `POST /api/upload`, chèn shortcode `[diagram ...]`) đặt cạnh `ArticleAuditPanel` thời gian thực; lưu tự đồng bộ `search_index_fts`, xóa cache `env.KV` và ghi `cms_audit_logs`.
   - **CRUD đầy đủ**: Thực phẩm, Dược thảo, Phác đồ, `knowledge_units`, Từ điển (`glossary_terms`), Sơ đồ (`diagrams`), và **Quản trị Phễu (`/admin/funnel`)** cho phép thay 3 đường dẫn bán hàng (`funnel_destinations`) 1 nơi cho toàn hệ sinh thái.
3. Module **AI Content Factory 6 bước (`src/worker/modules/ai-content-factory/`)**:
   - Gọi Gemini REST API bằng `fetch` (`env.GEMINI_API_KEY`) grounded 100% từ `knowledge_units`, `food_items`, `australian_herbs`, `healing_protocols` theo 4 trụ cột (`ai_content_pillars`) và `ai_prompt_templates`.
   - 6 bước: `outline_brief` → `draft_writer` (tạo HTML/Markdown + `micro_habit_swap_json`, đứng tên Ban Biên Tập chualanh.net) → `ymyl_fact_checker` (màng lọc kép: chạy `auditArticleDraft()` + AI rà soát) → `seo_geo_optimizer` → `funnel_cta_weaver` → lưu `articles` (`review`) & ghi log `ai_job_step_logs`.
   - Export `scheduled()` trong `src/worker/index.ts` chạy theo Cron `0 1 * * *` và tạo màn hình **`/admin/ai-studio`** cho phép chạy tay & bấm **"Duyệt & Xuất bản 1 chạm"** trên smartphone.
```
- **DoD Giai đoạn 5:** Câu *"không thay thế thuốc chữa bệnh"* không bị báo lỗi oan trong `ArticleAuditPanel`; chạy thử job `job-0001-thoi-quen-gao-lut-7-ngay` tạo bài hoàn chỉnh kèm báo cáo YMYL xanh và duyệt 1 chạm lên sóng ngay.

---

### Giai đoạn 6: PWA Offline, Kiểm thử Tự Động (Vitest), CI/CD & Mở Rộng Hệ Sinh Thái Vệ Tinh
**Prompt dán vào Google AI Studio:**
```text
Tiếp tục Giai đoạn 6 — hoàn thiện PWA, Unit/Integration Test và CI/CD cho chualanh.net:

1. Hoàn thiện `public/manifest.webmanifest` (tên "Chữa Lành Tự Nhiên", `display: "standalone"`) và `public/sw.js` cache trang đã đọc & danh sách thực phẩm để đọc lại khi mất mạng.
2. Viết bộ test Vitest trong `tests/`:
   - `auth.test.ts` (`verifyAdminToken` hằng thời gian + `rateLimit`).
   - `articleAudit.test.ts` (không báo động giả câu miễn trừ hợp lệ, chặn từ cấm YMYL, chặn CTA với `high_toxicity_risk`).
   - `cache.test.ts` (`weakEtag`, `304`, chống thundering herd).
   - `funnelAndSeo.test.ts` (ghép UTM `/go/:ctaSlug`, `diagramShortcode`, `/llms.txt` sạch không tên cá nhân/kênh ngoài).
3. Tạo `.github/workflows/deploy.yml`: `npm ci` → `npm run typecheck` → `npm test` → `npm run build` → `npx wrangler d1 migrations apply chualanh-db --remote` → `npx wrangler deploy`.
```

---

## 4. Checklist Go-Live 5 Phút & Lộ Trình Hệ Sinh Thái Vệ Tinh

### 4.1. Lệnh triển khai Production trên Cloudflare (`chualanh`)
```bash
# 1. Cài đặt thư viện & chạy migration D1 (22 bảng + dữ liệu tri thức + từ điển/sơ đồ)
npm install
npx wrangler d1 migrations apply chualanh-db --remote

# 2. Cài đặt Secrets bảo mật trên Worker "chualanh"
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put GEMINI_API_KEY

# 3. Kiểm thử, Build (./dist) và Triển khai
npm run typecheck && npm test && npm run build && npx wrangler deploy
```

### 4.2. Điền 3 đường dẫn đích trong `/admin/funnel` (áp dụng cho toàn hệ sinh thái)
- `[DOMAIN_BAN_HANG_THUC_DUONG]` → Trang bán hàng Thực dưỡng chung.
- `[DOMAIN_BAN_HANG_DUOC_THAO_UC]` → Trang bán hàng Dược thảo Úc chung.
- `[LINK_ZALO_HOAC_FORM_TU_VAN]` → Kênh tư vấn lộ trình ăn uống & lối sống.

### 4.3. Hệ sinh thái vệ tinh dùng chung 1 lõi `chualanh-db` & `chualanh-r2`
Triển khai ngay sau khi `chualanh.net` chạy ổn định (đều dùng chung `database_id` và `bucket_name`, chỉ tách tiền tố khóa KV riêng):
1. **`thucpham.chualanh.net`** — Từ điển tra cứu nhanh Câu 3 & Câu 5 khi đi chợ + So sánh 2 thực phẩm + Danh sách đi chợ (đã có plan chi tiết ở tệp `05`).
2. **`hoitho.chualanh.net`** — WebApp đếm nhịp Hít thở cơ hoành 4 thì + Web Audio chuông trầm + 12 câu vè luyện thở + PWA Wake Lock (đã có plan chi tiết ở tệp `06`).
3. **`go.chualanh.net`** — Cổng Phễu Đại Dương Sâu & Smart Bio Link Hub gom toàn bộ traffic TikTok/YouTube/Facebook/Zalo (đã có plan chi tiết ở tệp `07`).
4. **Mở rộng tiếp theo:** `amduong.chualanh.net` (Quiz 30 giây), `thoiquen.chualanh.net` (Habit Tracker 21 ngày), `thucdon.chualanh.net` (Lập thực đơn 7 ngày), `duocthao.chualanh.net` (Tra cứu dược thảo Úc), `giacngu.chualanh.net` (Nhịp sinh học), `ai.chualanh.net` (Trợ lý AI grounded D1), `tailieu.chualanh.net` (Kho cẩm nang PDF/R2).
