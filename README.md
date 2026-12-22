# chualanh.net — Nền tảng Tri thức Lối sống Thuận tự nhiên & Habit OS

Kiến trúc **Modular Monolith + Clean Architecture (10 Module)** tối ưu triển khai trên **Cloudflare Workers + Static Assets (`./dist`) + D1 (`chualanh-db`) + KV + R2 (`chualanh-r2`)** với chi phí $0/tháng trên Cloudflare Free. Toàn bộ nội dung đứng tên **Ban Biên Tập chualanh.net**, tuân thủ nghiêm ngặt tiêu chuẩn an toàn thông tin YMYL.

## 1. Khởi tạo Cloudflare D1 & Secrets

```bash
# 1. Tạo 22 bảng SQLite + chỉ mục FTS5 trên Cloudflare D1
npm run db:init

# 2. Nạp dữ liệu tri thức nền tảng độc lập
npm run db:seed

# 3. Cài đặt Secret bảo mật trên Cloudflare Worker "chualanh"
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put GEMINI_API_KEY

# 4. Build giao diện (./dist) và triển khai lên Cloudflare
npm run build && npm run deploy
```

## 2. Chạy phát triển cục bộ (AI Studio / Local)

```bash
npm install
npm run dev
```

Ứng dụng chạy trên cổng `3000`, bao gồm đầy đủ API `/api/*`, Edge Redirector `/go/:ctaSlug`, SEO/GEO (`/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`), Admin CMS (`/admin`) và AI Content Studio (`/admin/ai-studio`).

## 3. Cấu hình Phễu Đại Dương Sâu trước khi Go-Live

Mở mục **Quản trị (`/admin`) → Phễu Đại Dương Sâu** và cập nhật 3 đích bán hàng tập trung:
- `[DOMAIN_BAN_HANG_THUC_DUONG]` — Đường dẫn trang bán hàng Thực dưỡng Câu số 5.
- `[DOMAIN_BAN_HANG_DUOC_THAO_UC]` — Đường dẫn trang bán hàng Dược thảo Úc chung.
- `[LINK_ZALO_HOAC_FORM_TU_VAN]` — Kênh tư vấn lộ trình ăn uống & nhịp sinh học.
