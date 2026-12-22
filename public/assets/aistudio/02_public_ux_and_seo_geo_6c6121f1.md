# Phase 3–4: Giao Diện Public Interactive Habit OS & Chuẩn SEO + GEO Tại Edge

> **Điều kiện tiên quyết:** Đã hoàn thành và nghiệm thu **Bước 1–2** (`01_INFRA_AND_FOUNDATION.md`). Đính kèm file này vào Google AI Studio và chạy lần lượt **Prompt Bước 3** → **Prompt Bước 4**.

---

## 1. Prompt Bước 3 (Phase 3): Giao diện Public Giáo dục Thói quen, Quiz Âm–Dương & Phễu Đại Dương Sâu

Mục tiêu: Biến `chualanh.net` từ một blog đọc chữ thành **Hệ điều hành Thói quen trên Smartphone (Interactive Habit OS)** — vừa giúp người dùng thay đổi ăn uống/lối sống ngay lập tức, vừa dẫn dắt tự nhiên vào phễu `/go/:ctaSlug`.

Copy nguyên văn khối sau dán vào Google AI Studio:

```text
Tiếp tục Bước 3 — xây dựng trọn bộ Giao diện Public Mobile-First cho chualanh.net trong `src/web/`:

1. Trang chủ (`/`):
   - Hero ngắn gọn tập trung vào triết lý "Ăn lành – Ngủ đủ – Tập đều – Sống vui" cùng thanh tìm kiếm nhanh FTS5 gọi `/api/search?q=...` (hiển thị gợi ý tức thì khi gõ tiếng Việt có dấu hoặc không dấu).
   - 4 thẻ lối tắt chạm nhanh cho smartphone: Thực phẩm Câu 3/5, Dược thảo Úc, 7 Bước Quân Bình, Quiz Âm–Dương 30 giây.
   - Danh sách bài viết Pillar mới nhất của Ban Biên Tập chualanh.net và `YmylDisclaimerBanner` ở chân trang.

2. Trang Thực phẩm Quân bình (`/thuc-pham` & `/thuc-pham/:slug`):
   - Bộ lọc 1 chạm dạng thanh cuộn ngang trên di động: Tất cả | Câu 5 — Nên ưu tiên (`prefer_q5`) | Câu 3 — Nên tạm tránh (`avoid_q3`) | Dùng có điều kiện (`conditional`).
   - Mỗi thẻ hiển thị tên thực phẩm, nhãn tính Âm/Dương, lợi ích cốt lõi và mẹo chế biến (ví dụ kỹ thuật nấu gạo lứt, Cháo Nano gạo lứt, Tảo xoắn Spirulina).
   - Ở trang chi tiết, đặt hộp `FunnelCtaBox` tự nhiên dẫn sang `/go/mua-thuc-pham-cau-5`.

3. Trang Dược thảo Úc (`/duoc-thao-uc` & `/duoc-thao-uc/:slug`):
   - Bộ lọc theo hệ cơ quan (`organ_system`) và mức độ an toàn (`risk_level`).
   - Hiển thị giá tham khảo VNĐ, quy cách, công dụng tham khảo, đối tượng lưu ý và nút CTA `/go/mua-<slug>`.
   - RÀNG BUỘC AN TOÀN BẮT BUỘC: Nếu sản phẩm có `risk_level === 'high_toxicity_risk'` (ví dụ: Hạt mơ đắng Úc), TUYỆT ĐỐI ẨN mọi nút mua hàng/phễu và hiển thị nổi bật `ToxicityAlertCard` nền đỏ cảnh báo nguy cơ ngộ độc.

4. Công cụ Tương tác Đột phá giữ chân người dùng trên Smartphone:
   - **Mini-Quiz 30 giây (`/quiz-am-duong`)**: 5 câu hỏi chạm nhanh về thói quen ăn uống, giấc ngủ, tiêu hóa và mức năng lượng hiện tại → tính điểm nghiêng Âm hay Dương → đề xuất ngay 3 thực phẩm Câu 5 nên ưu tiên, 1 phác đồ lối sống phù hợp và `FunnelCtaBox` tương ứng.
   - **Checklist Thói quen 7 ngày** tích hợp ngay trên trang `/phac-do`: Cho phép người dùng tự tích chọn mỗi ngày (Ngủ khung giờ vàng 22:00–02:00, Ăn tối cách giờ ngủ 4 tiếng, Hít thở cơ hoành 4 thì, Đi bộ 10.000 bước, Ăn đúng tỉ lệ Ngũ cốc > Rau củ > Đạm), lưu tiến độ tự động vào `localStorage` không cần đăng nhập và hiển thị thanh phần trăm hoàn thành.

5. Trang Bài viết (`/bai-viet/:slug`) & Bệnh lý tham khảo (`/benh-ly/:slug`):
   - Bố cục chuẩn đọc trên di động (độ rộng dòng dễ đọc, mục lục rút gọn):
     1) Khối "Tóm tắt nhanh" (Answer-First 40–60 từ từ `geo_direct_answer`).
     2) Nội dung bài viết do Ban Biên Tập chualanh.net biên soạn.
     3) `MicroHabitSwapCard` (Thói quen cũ → Đổi sang thói quen lành mạnh mới).
     4) Khối FAQ (Accordion chạm mở) từ `faq_json`.
     5) `FunnelCtaBox` (được lọc an toàn theo `YmylSafetyGuard`).
     6) `YmylDisclaimerBanner`.
```

### Tiêu chí nghiệm thu (DoD) Bước 3
- Thao tác 1 tay mượt mà trên smartphone 375px; không có phần tử nào vỡ khung hoặc tràn ngang.
- Kiểm tra riêng trang chi tiết **Hạt mơ đắng Úc**: hiển thị `ToxicityAlertCard` đỏ và **không có** nút mua hàng `/go/...`.
- Làm thử Mini-Quiz 30 giây và tích Checklist 7 ngày → tải lại trang vẫn giữ nguyên tiến độ từ `localStorage`.
- Commit lên GitHub: `feat: phase 3 interactive habit os, yin-yang quiz & funnel public ui`.

---

## 2. Prompt Bước 4 (Phase 4): Module Chuẩn SEO & Chuẩn GEO tại Cloudflare Edge (`seo-geo`)

Mục tiêu: Khắc phục triệt để nhược điểm SEO của React SPA bằng `HTMLRewriter` tại Cloudflare Workers và cung cấp nguồn dữ liệu sạch cho AI Search (`/llms.txt`, `/llms-full.txt`).

Copy nguyên văn khối sau dán vào Google AI Studio:

```text
Tiếp tục Bước 4 — xây dựng module `src/modules/seo-geo` và đấu nối vào `src/worker.ts`:

1. Các Edge Route phục vụ trực tiếp từ `src/worker.ts` (cache trên `env.KV` TTL 43200 giây — 12 giờ):
   - `GET /robots.txt`:
     * Cho phép Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended.
     * Chặn `Disallow: /admin`, `Disallow: /api/`, `Disallow: /go/`.
     * Khai báo `Sitemap: https://chualanh.net/sitemap.xml`.
   - `GET /sitemap.xml`:
     * Truy vấn toàn bộ bản ghi `is_indexable = 1` trong bảng `seo_geo_metadata` của `env.DB`.
     * Xuất chuẩn XML Sitemap (`<loc>`, `<lastmod>`, `<changefreq>`, `<priority>`) với `Content-Type: application/xml; charset=utf-8`.
   - `GET /llms.txt`:
     * Xuất bản đồ tri thức chuẩn Markdown sạch của chualanh.net (mô tả sứ mệnh giáo dục lối sống thuận tự nhiên, cảnh báo YMYL, danh sách đường dẫn trọng tâm sắp xếp theo `llms_txt_priority DESC`).
   - `GET /llms-full.txt`:
     * Xuất bản tóm tắt nội dung đầy đủ dạng Markdown (`geo_direct_answer`, điểm cốt lõi của các phác đồ, phân loại Câu 3/Câu 5, cảnh báo dược thảo Úc và bài Pillar) để các công cụ AI Search trích dẫn chính xác `chualanh.net`.

2. Edge Meta & JSON-LD Injection bằng `HTMLRewriter` (Cho React SPA trên `env.ASSETS`):
   - Khi `src/worker.ts` trả về `index.html` cho các route Public (`/`, `/thuc-pham/:slug`, `/duoc-thao-uc/:slug`, `/phac-do/:slug`, `/benh-ly/:slug`, `/bai-viet/:slug`), tra metadata tương ứng từ `seo_geo_metadata` (qua `env.KV` Cache-Aside).
   - Dùng `new HTMLRewriter()` chèn động vào `<head>`:
     * `<title>`, `<meta name="description">`, `<link rel="canonical">`.
     * Open Graph (`og:title`, `og:description`, `og:type`, `og:url`, `og:image`) và Twitter Card.
     * `<script type="application/ld+json">` chứa Schema.org phù hợp từng loại trang (`WebSite`, `Organization` là Ban Biên Tập chualanh.net, `MedicalWebPage`, `Article`, `HowTo`, `Product`, `FAQPage`, `BreadcrumbList`).

3. Đồng bộ phía Frontend (`src/web/hooks/useDocumentMeta.ts`):
   - Cập nhật `document.title` và `<meta name="description">` khi người dùng chuyển trang phía client trong SPA.
```

### Tiêu chí nghiệm thu (DoD) Bước 4
- Chạy `npm run preview` và kiểm tra bằng `curl`:
  - `curl -s http://localhost:8787/robots.txt`
  - `curl -s http://localhost:8787/sitemap.xml | head -n 30`
  - `curl -s http://localhost:8787/llms.txt`
  - `curl -s http://localhost:8787/duoc-thao-uc/immune-reviver | grep "application/ld+json"`
- Đảm bảo không có bất kỳ tên cá nhân hay kênh bên ngoài nào xuất hiện trong `/llms.txt` và JSON-LD.
- Commit lên GitHub: `feat: phase 4 edge seo/geo, llms.txt & htmlrewriter json-ld`.
