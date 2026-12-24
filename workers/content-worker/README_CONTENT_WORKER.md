# `chualanh-content-worker` — Worker Tự Động Viết & Xuất Bản 1–3 Bài/Ngày trên Cloudflare

Worker độc lập nằm **cùng tài khoản Cloudflare** với `chualanh-net`, kết nối trực tiếp (zero-egress, độ trễ thấp) vào toàn bộ hạ tầng có sẵn:

| Hạ tầng Cloudflare | Binding trong Worker | Vai trò trong dây chuyền tự động |
|---|---|---|
| **Cloudflare Cron Triggers** | `scheduled()` (`0 1,5,9 * * *`) | Kích hoạt 3 nhịp/ngày (08:00, 12:00, 16:00 giờ VN), mỗi nhịp viết **1 bài** tránh timeout |
| **Cloudflare D1 (`chualanh-db`)** | `env.DB` (`37341aeb-...`) | Đọc hàng đợi `content_queue`, chống trùng slug, lấy liên kết nội bộ, ghi atomic vào `articles` & `r2_media_assets` |
| **Cloudflare R2 (`chualanh-r2`)** | `env.MEDIA_BUCKET` | Lưu trực tiếp ảnh bìa & ảnh minh họa phục vụ qua `https://media.chualanh.net` |
| **Cloudflare KV** | `env.CACHE_KV` (`5e80acd6-...`) | Khóa phân tán chống chạy trùng Cron & tự động xóa cache trang chủ/chuyên mục/sitemap sau khi đăng |
| **Cloudflare Workers AI** | `env.AI` | Tạo ảnh minh họa miễn phí nội mạng (`flux-1-schnell`), hoặc chuyển sang `gemini_imagen` qua biến môi trường |
| **Gemini API** | `GEMINI_API_KEY` | Nghiên cứu có dẫn nguồn (`google_search` grounding), viết đủ 10 khối HTML YMYL, FAQ, SVG & JSON cấu trúc |

## 1. Cài đặt & Triển khai (5 phút)

```bash
# 1. Giải nén vào thư mục workers/content-factory trong repo chualanh_net
unzip chualanh_content_worker_pack.zip -d workers/content-factory
cd workers/content-factory
npm install

# 2. Chạy migration 0017 tạo bảng content_queue & content_worker_runs trên chualanh-db
npm run migrate:remote

# 3. Nạp các khóa bí mật (Secrets)
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ADMIN_API_SECRET
# (Tùy chọn) nhận thông báo mỗi khi viết xong bài qua Telegram:
# npx wrangler secret put TELEGRAM_BOT_TOKEN
# npx wrangler secret put TELEGRAM_CHAT_ID

# 4. Triển khai Worker lên Cloudflare
npm run deploy
```

## 2. Điều chỉnh 1–3 bài/ngày và Chế độ Duyệt An Toàn YMYL

Trong `wrangler.toml`:
- **`DAILY_ARTICLE_LIMIT`**: đặt `"1"`, `"2"` hoặc `"3"` để giới hạn số bài viết mỗi ngày.
- **`PUBLISH_MODE`**:
  - `"pending_review"` *(khuyến nghị)*: Worker viết xong, tạo ảnh lên R2, kiểm duyệt 10 khối rồi lưu ở trạng thái `draft` trên D1 chờ bạn bấm duyệt qua API `/api/approve/:slug`.
  - `"auto_publish"`: Tự động đăng thẳng (`status = 'published'`) và xóa KV cache nếu bài đạt **0 Blocker**. Riêng bài gắn nhãn `high_toxicity_risk` **luôn khóa cứng CTA thương mại** và bắt buộc chờ duyệt.

## 3. Các API Quản Trị (Kèm `Authorization: Bearer <ADMIN_API_SECRET>`)

```bash
# Kiểm tra hạn mức hôm nay, hàng đợi & 10 lần chạy gần nhất
curl -H "Authorization: Bearer YOUR_SECRET" https://chualanh-content-worker.<subdomain>.workers.dev/api/status

# Nạp thêm chủ đề vào hàng đợi D1
curl -X POST -H "Authorization: Bearer YOUR_SECRET" -H "Content-Type: application/json" \
  -d '{"items":[{"topic_title":"...","category_slug":"thuc-duong-hien-dai","target_keywords":["..."]}]}' \
  https://chualanh-content-worker.<subdomain>.workers.dev/api/queue

# Kích hoạt viết thử NGAY 1 bài (không cần đợi Cron)
curl -X POST -H "Authorization: Bearer YOUR_SECRET" \
  https://chualanh-content-worker.<subdomain>.workers.dev/api/trigger

# Duyệt xuất bản 1 bài đang pending_review & xóa KV cache
curl -X POST -H "Authorization: Bearer YOUR_SECRET" \
  https://chualanh-content-worker.<subdomain>.workers.dev/api/approve/<slug-bai-viet>
```
