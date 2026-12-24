# Đặc Tả Kỹ Thuật Dành Cho AI Studio: Tích Hợp & Triển Khai `chualanh-content-worker` Cho `https://chualanh.net/`

- **Dự án gốc:** `https://chualanh.net/` — Repo GitHub: `https://github.com/duyhungcrypto2026-gif/chualanh_net.git`
- **Thương hiệu độc lập:** `Ban Biên Tập chualanh.net` (tuyệt đối không nhắc tên cá nhân, kênh YouTube, hoặc cửa hàng ngoài)
- **Mục tiêu:** Triển khai Cloudflare Worker chuyên biệt (`chualanh-content-worker`) chạy **cùng tài khoản Cloudflare** với `chualanh-net`, tự động tổng hợp thông tin qua **Gemini API (Google Search Grounding)**, tạo ảnh minh họa qua **Cloudflare Workers AI** (hoặc Imagen 3), kiểm duyệt chuẩn **YMYL 10 khối**, lưu trực tiếp vào **D1 + R2**, và xóa cache **KV** với sản lượng kiểm soát **1–3 bài/ngày**.

---

## 1. Kiến Trúc Tổng Thể & Hạ Tầng Cloudflare Dùng Chung

Worker mới nằm cùng tài khoản Cloudflare với dự án web `chualanh-net` nên kết nối trực tiếp vào toàn bộ tài nguyên nội mạng (zero-egress, không cần trung gian):

| Thành phần Cloudflare | Binding trong Worker | Tài nguyên đích | Vai trò |
| :--- | :--- | :--- | :--- |
| **Cron Triggers** | `[triggers]` | `0 1 * * *`, `0 5 * * *`, `0 9 * * *` (UTC) | Chạy 3 nhịp/ngày (08:00, 12:00, 16:00 giờ Việt Nam); mỗi nhịp xử lý tối đa **1 bài** |
| **D1 Database** | `DB` | `chualanh-db` *(xem bước xác minh ID ở Mục 2)* | Đọc/ghi `content_queue`, `content_worker_runs`, `articles`, `r2_media_assets` |
| **R2 Bucket** | `MEDIA_BUCKET` | `chualanh-r2` (`https://media.chualanh.net`) | Lưu trực tiếp ảnh bìa & ảnh minh họa kèm `Cache-Control: immutable` và SHA-256 |
| **KV Namespace** | `CACHE_KV` | `5e80acd6811646889778f885845338e6` | Khóa phân tán (`lock:content-worker:active`) chống chạy chồng lệnh + xóa cache trang |
| **Workers AI** | `AI` | `@cf/black-forest-labs/flux-1-schnell` | Sinh 2 ảnh/bài nội mạng Cloudflare ($0 Free tier); có công tắc đổi sang `gemini_imagen` |

---

## 2. Bước Bắt Buộc Trước Khi Triển Khai: Đồng Bộ D1 `database_id` & Schema

> **Lưu ý sự cố thực tế đã ghi nhận:** Khi chạy `wrangler d1 execute chualanh-db --remote`, tài khoản hiện tại có thể đang trỏ tới `database_id = 77100ca9-8616-423e-9272-84287a7fe0da` (chưa có bảng `categories`) thay vì `37341aeb-1f95-4c6c-93f8-2a710e685619`.

AI Studio **phải thực hiện kiểm tra và đối chiếu theo đúng thứ tự sau** trước khi chạy `0017_content_worker_queue.sql`:

1. **Xác định đúng `database_id` đang phục vụ `https://chualanh.net/`:**
   - So sánh `[[d1_databases]]` trong `wrangler.toml` của dự án web chính (`chualanh-net`) với kết quả lệnh:
     ```bash
     npx wrangler d1 list
     ```
   - Cập nhật `database_id` trong `workers/content-worker/wrangler.toml` sao cho **trùng khớp 100%** với `chualanh-db` của web chính `chualanh.net`.
2. **Kiểm tra các bảng hiện có trong `chualanh-db`:**
   ```bash
   npx wrangler d1 execute chualanh-db --remote --command "SELECT name FROM sqlite_master WHERE type='table';"
   ```
   - Nếu **chưa có** `categories`, `editorial_teams`, `articles`, `r2_media_assets`: phải chạy `chualanh_net_d1_schema.sql`, `chualanh_net_d1_seed.sql` và `migrations_0003_v2_standardization.sql` (hoặc ánh xạ lại tên bảng/cột trong `src/index.ts` nếu web chính đang dùng schema khác).
   - Nếu **đã có đủ bảng**, xác nhận 6 `categories.slug` hợp lệ:
     - `chua-lanh-tu-nhien`
     - `thuc-duong-hien-dai`
     - `thuc-pham-quan-binh`
     - `loi-song-sinh-hoc`
     - `benh-ly-tham-khao`
     - `duoc-thao-uc`
   - Xác nhận 3 `editorial_teams.slug` hợp lệ:
     - `ban-bien-tap-thuc-duong`
     - `ban-bien-tap-loi-song-sinh-hoc`
     - `ban-bien-tap-duoc-thao-ymyl`
3. **Chạy Migration `0017_content_worker_queue.sql`:**
   - Tạo 2 bảng mới: `content_queue` (hàng đợi chủ đề, FK tới `categories(slug)`) và `content_worker_runs` (nhật ký quota, độ dài bài, số Blocker/Warning, thời gian chạy).
   - Nạp sẵn 6 chủ đề mẫu Wave 3 trải đều 6 trụ cột (gồm 1 chủ đề `high_toxicity_risk` để kiểm thử khóa CTA).

---

## 3. Cấu Trúc Thư Mục Trong Repo `chualanh_net`

Giải nén gói `chualanh_content_worker_pack.zip` vào đúng vị trí monorepo:

```text
chualanh_net/
├── (mã nguồn web chính chualanh-net hiện có)
└── workers/
    └── content-worker/
        ├── wrangler.toml
        ├── package.json
        ├── tsconfig.json
        ├── README_CONTENT_WORKER.md
        ├── migrations/
        │   └── 0017_content_worker_queue.sql
        └── src/
            └── index.ts
```

---

## 4. Luồng Xử Lý Tự Động Của `chualanh-content-worker`

Mỗi lần Cron kích hoạt (hoặc gọi `POST /api/trigger`), Worker thực thi tuần tự 8 bước:

1. **Khóa phân tán (KV Lock):** Đặt khóa `lock:content-worker:active` (TTL 300s) để tránh 2 tiến trình ghi đè nhau.
2. **Kiểm tra hạn mức ngày (ICT / UTC+7):** Đếm bản ghi `status = 'success'` trong `content_worker_runs` của ngày hiện tại. Nếu `>= DAILY_ARTICLE_LIMIT` (1–3), ghi trạng thái `skipped_quota` và dừng sạch.
3. **Lấy chủ đề hoặc tự đề xuất (Auto-Ideation):** Lấy 1 dòng `status = 'queued'` có `priority` thấp nhất trong `content_queue`. Nếu hàng đợi trống, đọc 100 bài mới nhất từ `articles` và gọi Gemini đề xuất 1 chủ đề mới không trùng lặp.
4. **Lấy ngữ cảnh liên kết nội bộ:** Truy vấn 18 bài `status = 'published'` gần nhất từ D1 để Gemini chèn 2–3 liên kết nội bộ chính xác (`/<category_slug>/<slug>`).
5. **Gọi Gemini API (`gemini-2.5-flash` + `google_search` grounding):**
   - Xuất JSON thuần chứa metadata SEO, `geo_direct_answer`, 2 prompt tạo ảnh, `svg_diagram` (hỗ trợ `[data-theme="night"]`), `body_html` chuẩn **10 khối YMYL**, `micro_habit_swap`, `outline_sections`, 5 `faq` và ít nhất 2 `references` có URL thật.
6. **Tạo & tải 2 ảnh lên R2:**
   - Gọi song song `env.AI.run("@cf/black-forest-labs/flux-1-schnell", ...)` (hoặc `imagen-3.0-generate-002` nếu `IMAGE_PROVIDER = "gemini_imagen"`).
   - Tính SHA-256 bằng Web Crypto API, tải lên `articles/auto-<slug>/cover.<ext>` và `inline.<ext>` trong `chualanh-r2`.
7. **Cổng kiểm duyệt YMYL bắt buộc (`auditArticle`):**
   - Kiểm tra độ dài `>= 1.600` từ, đủ 10 class HTML (`.cl-story`, `.cl-geo-answer`, `.cl-red-flags`, `.cl-counterpoint`, `.cl-inline-figure`, `.cl-table`, `.cl-three-pillars`, `.cl-experiment`, `.cl-faq`, `.cl-ymyl-banner`), tối thiểu 2 nguồn y khoa.
   - **Quy tắc an toàn `high_toxicity_risk`:** Bắt buộc có `data-cta-locked="true"`, cấm tuyệt đối `.cl-cta-box` thương mại, và **luôn ép trạng thái `review`** (không bao giờ tự xuất bản).
8. **Ghi nguyên tử D1 + Xóa cache KV + Thông báo:**
   - Ghi đồng thời 5 câu lệnh trong `env.DB.batch([...])`: `articles` (`status` thuộc `'review' | 'draft' | 'published'`, `editorial_team_slug` ánh xạ tự động theo trụ cột), 2 dòng `r2_media_assets` (`entity_type = 'article'`), cập nhật `content_queue`, và ghi nhật ký `content_worker_runs`.
   - Nếu xuất bản (`published`), xóa ngay các khóa KV: `cache:home`, `cache:sitemap`, `cache:category:<category_slug>`, `cache:article:<slug>`.
   - Gửi thông báo trạng thái qua Telegram (nếu đã cấu hình Secret).

---

## 5. Biến Môi Trường, Secrets & Giao Diện API Quản Trị

### Biến cấu hình công khai (`[vars]` trong `wrangler.toml`)
- `DAILY_ARTICLE_LIMIT`: `"1"`, `"2"`, hoặc `"3"` (mặc định `"3"`).
- `PUBLISH_MODE`: `"pending_review"` (khuyến nghị an toàn YMYL — lưu trạng thái `review` chờ duyệt) hoặc `"auto_publish"` (tự đăng với bài `moderate_ymyl` đạt 0 Blocker).
- `GEMINI_MODEL`: `"gemini-2.5-flash"`.
- `IMAGE_PROVIDER`: `"workers_ai"` (miễn phí nội mạng) hoặc `"gemini_imagen"`.
- `R2_PUBLIC_URL`: `"https://media.chualanh.net"`.
- `SITE_URL`: `"https://chualanh.net"`.

### Secrets bắt buộc (KHÔNG lưu trong Git — cài trên Cloudflare Dashboard hoặc Wrangler CLI)
- `GEMINI_API_KEY`: API key từ Google AI Studio.
- `ADMIN_API_SECRET`: Chuỗi ngẫu nhiên >= 32 ký tự để xác thực `Authorization: Bearer <ADMIN_API_SECRET>`.
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` *(tùy chọn)*.

### Endpoints quản trị của Worker
- `GET /health` — Kiểm tra tình trạng Worker và ngày hiện tại theo giờ ICT (không cần token).
- `GET /api/status` — Xem quota đã viết trong ngày, thống kê `content_queue` và 10 lượt chạy gần nhất.
- `POST /api/queue` — Nạp danh sách chủ đề mới (`{ "items": [{ "topic_title", "category_slug", "target_keywords", "risk_level", "priority" }] }`).
- `POST /api/trigger` — Kích hoạt chạy thủ công ngay 1 bài để kiểm thử end-to-end.
- `POST /api/approve/:slug` — Duyệt xuất bản bài đang ở trạng thái `review`/`draft` thành `published`, cập nhật `published_at` và xóa cache KV.

---

## 6. Yêu Cầu Tích Hợp Phía Web Chính `chualanh.net` (Cho AI Studio)

Để bài viết do Worker sinh ra hiển thị mượt mà ngay trên `https://chualanh.net/`, AI Studio kiểm tra và đồng bộ 3 điểm sau ở dự án web chính:

1. **Đồng bộ khóa Cache KV:** Đảm bảo web chính `chualanh-net` dùng chung các khóa KV (`cache:home`, `cache:sitemap`, `cache:category:<slug>`, `cache:article:<slug>`) hoặc cập nhật lại hàm `purgeCaches()` trong `workers/content-worker/src/index.ts` theo đúng quy ước khóa cache hiện tại của `chualanh-net`.
2. **Hiển thị đầy đủ CSS cho 10 khối HTML + `.cl-toxicity-alert`:** Kiểm tra stylesheet của `chualanh.net` đã hỗ trợ render đẹp các class `.cl-story`, `.cl-geo-answer`, `.cl-red-flags`, `.cl-counterpoint`, `.cl-inline-figure`, `.cl-table`, `.cl-three-pillars`, `.cl-experiment`, `.cl-faq`, `.cl-cta-box`, `.cl-toxicity-alert`, `.cl-ymyl-banner` trên cả chế độ sáng và tối (`[data-theme="night"]`).
3. **Tùy chọn mở rộng (Giai đoạn 2):** Thêm trang nội bộ `/admin/content-factory` trên `chualanh.net` (bảo vệ bằng Cloudflare Access hoặc Bearer token) gọi trực tiếp sang các endpoint `/api/status`, `/api/queue`, `/api/trigger`, `/api/approve/:slug` của `chualanh-content-worker` để duyệt bài bằng 1 cú bấm chuột.

---

## 7. Trình Tự Lệnh Triển Khai & Tiêu Chí Nghiệm Thu

Chạy từng lệnh riêng lẻ (không dán dòng chú thích `#` vào Terminal `zsh` trên macOS):

```bash
cd workers/content-worker
npm install
npm run typecheck
npm run migrate:remote
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ADMIN_API_SECRET
```

### Tiêu chí nghiệm thu (Definition of Done)
- [ ] `GET https://chualanh-content-worker.<subdomain>.workers.dev/health` trả về `{"ok": true}`.
- [ ] `GET /api/status` (có Bearer token) trả về `queueSummary` có 6 chủ đề `queued`.
- [ ] Gọi `POST /api/trigger` tạo thành công 1 bài viết: `ok: true`, `blockers: []`, `wordCount >= 1600`, 2 ảnh truy cập được tại `https://media.chualanh.net/articles/auto-<slug>/cover.jpg` và `inline.jpg`.
- [ ] Kiểm tra D1 `articles` thấy bài mới ở trạng thái `review` (khi `PUBLISH_MODE = "pending_review"`).
- [ ] Gọi `POST /api/approve/<slug>` chuyển bài sang `published`, bài hiển thị đúng giao diện 10 khối trên `https://chualanh.net/<category_slug>/<slug>`.
- [ ] Bài `high_toxicity_risk` xác nhận có `data-cta-locked="true"`, không chứa `.cl-cta-box` và không tự xuất bản.
