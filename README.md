# chualanh.net — Nền tảng Tri thức Lối sống Thuận Tự Nhiên & Thực dưỡng Hiện đại

Ứng dụng Full-Stack độc lập của **Ban Biên Tập chualanh.net**, xây dựng trên kiến trúc **Cloudflare Workers (`chualanh-net`) + D1 (`chualanh-db`) + KV + R2 (`chualanh-r2`) + Cron Triggers** kết hợp React 19, Vite, Tailwind CSS v4, SEO/GEO (`/llms.txt`, `/llms-full.txt`, JSON-LD), Phễu Đại Dương Sâu (`/go/:ctaSlug`), các trang minh bạch YMYL và Nhà máy Nội dung AI có kiểm duyệt.

---

## 1. Cài đặt & Chạy Local

```bash
git clone <YOUR_GITHUB_REPO_URL>
cd chualanh
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.
Kiểm thử chất lượng mã nguồn, hợp đồng API và build trước khi triển khai:

```bash
npm run typecheck
npm run test
npm run build
```

---

## 2. Khởi tạo Migration & Nạp dữ liệu an toàn cho Cloudflare D1 (`chualanh-db`)

Schema D1 được quản lý theo migration bất biến trong thư mục `migrations/` (`0001_init.sql`, `0002_trust_and_grounding.sql`) và tách biệt dữ liệu lõi (`seed/bootstrap.sql` dùng `INSERT OR IGNORE`, tuyệt đối không ghi đè dữ liệu đang chạy) với dữ liệu mẫu local (`seed/sample-content.sql`).

```bash
# Đăng nhập Wrangler
npx wrangler login

# 1) Áp dụng migration & nạp dữ liệu lõi an toàn lên Production (Remote)
npm run db:migrate:remote
npm run db:seed:bootstrap:remote

# 2) Hoặc chạy cục bộ trên D1 Local kèm dữ liệu mẫu
npm run db:migrate:local
npm run db:seed:bootstrap:local
npm run db:seed:sample:local
```

---

## 3. Cài đặt Secrets trên Cloudflare Workers

Không lưu khóa bí mật trong mã nguồn hay `wrangler.jsonc`. Thiết lập trực tiếp qua Wrangler CLI:

```bash
# Mã xác thực Admin CMS (Bearer Token cho /admin và các API ghi/xóa)
npx wrangler secret put ADMIN_TOKEN

# Khóa API Gemini cho AI Content Factory & Cron Trigger tự động
npx wrangler secret put GEMINI_API_KEY
```

Triển khai trực tiếp từ máy:

```bash
npm run build
npm run deploy
```

---

## 4. Thiết lập CI/CD GitHub Actions

Workflow `.github/workflows/deploy.yml` chạy trên **Node.js 22** với khóa `concurrency` tự động thực hiện chuỗi:
`typecheck → vitest (unit + API contract) → vite build → wrangler d1 migrations apply chualanh-db --remote → wrangler deploy`.

Vào **GitHub Repo → Settings → Secrets and variables → Actions**, thêm 2 secret:
- `CLOUDFLARE_API_TOKEN` (quyền Workers Scripts, D1, KV, R2)
- `CLOUDFLARE_ACCOUNT_ID`

---

## 5. Gắn tên miền `chualanh.net` & Kích hoạt Phễu Đại Dương Sâu

1. Trong **Cloudflare Dashboard → Workers & Pages → `chualanh-net` → Settings → Domains & Routes**, thêm Custom Domain **`chualanh.net`** và **`www.chualanh.net`**.
2. Truy cập trang web → bấm **Quản trị** → nhập `ADMIN_TOKEN` → mở **`/admin/funnel`** và thay thế 3 đích bán hàng thật thay cho các biến giữ chỗ (hệ thống sẽ hiển thị cảnh báo đỏ cho tới khi thay xong):
   - `[DOMAIN_BAN_HANG_THUC_DUONG]`
   - `[DOMAIN_BAN_HANG_DUOC_THAO_UC]`
   - `[LINK_ZALO_HOAC_FORM_TU_VAN]`
3. Bấm **Dựng lại chỉ mục FTS5** và **Làm mới Cache & llms.txt** trong `/admin/seo-geo` sau khi cập nhật nội dung đầu tiên.
