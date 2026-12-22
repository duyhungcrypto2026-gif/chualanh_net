# Phase 5–6: Admin CMS Chuyên Nghiệp (`/admin`) & AI Autonomous Content Factory

> **Điều kiện tiên quyết:** Đã hoàn thành **Bước 1–4**. Đính kèm file này vào Google AI Studio và chạy lần lượt **Prompt Bước 5** → **Prompt Bước 6**.

---

## 1. Prompt Bước 5 (Phase 5): Hệ thống Admin CMS (`/admin`) bảo vệ bởi `ADMIN_TOKEN`

Mục tiêu: Xây dựng khu vực quản trị chuyên nghiệp, chạy mượt trên cả máy tính lẫn smartphone, đồng bộ hoàn toàn với cơ chế xác thực `Authorization: Bearer <ADMIN_TOKEN>` và `sessionStorage` của hạ tầng `chualanh`.

Copy nguyên văn khối sau dán vào Google AI Studio:

```text
Tiếp tục Bước 5 — xây dựng hệ thống Admin CMS chuyên nghiệp tại `/admin` cho chualanh.net:

1. Cơ chế Bảo mật & API Client (`src/web/hooks/useAdminAuth.ts` & `src/web/services/adminApi.ts`):
   - Đọc `ADMIN_TOKEN` từ `sessionStorage`. Mọi request `POST`, `PUT`, `DELETE` tới `/api/admin/*` và `/api/upload` bắt buộc gắn header `Authorization: Bearer <ADMIN_TOKEN>`.
   - Nếu server trả `401 Unauthorized`, tự xóa token cũ trong `sessionStorage` và bật lại Modal đăng nhập "Quản trị (Admin)".
   - Ở Backend (`src/worker.ts` & `src/modules/admin-auth/`), mọi thao tác ghi thành công đều ghi 1 dòng lịch sử vào bảng `cms_audit_logs` (action, entity_type, entity_id, timestamp).

2. Backend CRUD APIs (tất cả yêu cầu `verifyAdminToken` và tự động gọi `ctx.waitUntil` xóa cache `env.KV` + đồng bộ bảng `search_index_fts`):
   - `GET /api/admin/dashboard`: Tổng số bài viết theo trạng thái (`draft`, `review`, `published`), số thực phẩm/dược thảo/phác đồ, và thống kê lượt click Phễu Đại Dương Sâu từ `funnel_click_events` (7 ngày gần nhất, theo CTA và thiết bị).
   - CRUD Bài viết (`/api/admin/articles`): Tạo, sửa, đổi trạng thái (`draft` → `review` → `published`), chỉnh sửa `micro_habit_swap_json`, xóa.
   - CRUD Thực phẩm (`/api/admin/foods`), Dược thảo (`/api/admin/herbs`), Phác đồ (`/api/admin/protocols`), Kho tri thức gốc (`/api/admin/knowledge-units`).
   - CRUD Phễu (`/api/admin/funnel/destinations` & `/api/admin/funnel/ctas`): Cho phép cập nhật 3 tên miền đích trong `funnel_destinations` (Thực dưỡng, Dược thảo Úc, Tư vấn) một lần áp dụng cho toàn website.
   - Quản trị SEO/GEO (`/api/admin/seo-geo` & `POST /api/admin/cache/purge`): Sửa `geo_direct_answer`, `faq_json`, `llms_txt_priority` và nút xóa sạch cache `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` trên `env.KV`.

3. Giao diện Admin CMS Full Responsive (`src/web/pages/admin/`):
   - Sidebar thu gọn thành Drawer trên smartphone, thanh thao tác rõ ràng:
     * **Tổng quan (`/admin`)**: Thẻ KPI + bảng Top CTA Phễu có lượt bấm cao nhất.
     * **Quản lý Nội dung (`/admin/articles`, `/admin/foods`, `/admin/herbs`, `/admin/knowledge`)**: Bảng danh sách có tìm kiếm, bộ lọc trạng thái và form chỉnh sửa trực quan (tích hợp nút chọn/upload ảnh R2 gọi `POST /api/upload`).
     * **Quản trị Phễu Đại Dương Sâu (`/admin/funnel`)**: Form nổi bật cho phép điền 3 đường dẫn bán hàng thực tế thay thế `[DOMAIN_BAN_HANG_THUC_DUONG]`, `[DOMAIN_BAN_HANG_DUOC_THAO_UC]`, `[LINK_ZALO_HOAC_FORM_TU_VAN]`.
     * **Quản trị SEO/GEO (`/admin/seo-geo`)**: Chỉnh Answer-First, FAQ và nút "Làm mới Cache & llms.txt".
```

### Tiêu chí nghiệm thu (DoD) Bước 5
- Gọi thử `POST /api/admin/articles` không có `Authorization` → trả `401`.
- Đăng nhập bằng Modal **Quản trị (Admin)** → tạo/sửa 1 bài viết → bài mới xuất hiện ngay trên trang Public và tìm thấy qua `/api/search`.
- Đổi URL đích trong `/admin/funnel` → truy cập `/go/mua-immune-reviver` chuyển hướng ngay sang URL mới.
- Commit lên GitHub: `feat: phase 5 admin cms, funnel manager & audit logs`.

---

## 2. Prompt Bước 6 (Phase 6): Module AI Tự Động Viết Bài (`ai-content-factory`) & Cron Worker

Mục tiêu: Xây dựng quy trình AI tự động viết bài có định hướng giáo dục thói quen lành mạnh, bám sát 100% kho tri thức nội bộ trong `env.DB` (chống ảo giác), kiểm duyệt YMYL tự động và duyệt xuất bản 1 chạm trên điện thoại.

Copy nguyên văn khối sau dán vào Google AI Studio:

```text
Tiếp tục Bước 6 — xây dựng module `src/modules/ai-content-factory` và kích hoạt Cron `scheduled()` trong `src/worker.ts`:

1. Pipeline AI 6 bước khép kín (gọi Gemini REST API trực tiếp bằng `fetch` với `env.GEMINI_API_KEY`, tuyệt đối không dùng thư viện Node.js thuần):
   - Dữ liệu đầu vào từ `env.DB`: Đọc job từ `ai_editorial_jobs`, cấu hình trụ cột từ `ai_content_pillars`, mẫu prompt từ `ai_prompt_templates` và nạp tri thức gốc từ `knowledge_units`, `food_items`, `australian_herbs`, `healing_protocols` (Grounded RAG nội bộ).
   - **Bước 1 (`outline_brief`)**: Lập dàn ý hướng tới hành động thay đổi thói quen ăn uống/lối sống lành mạnh, không cực đoan.
   - **Bước 2 (`draft_writer`)**: Viết bài Markdown hoàn chỉnh + đối tượng JSON `micro_habit_swap_json` (Thói quen cũ → Thói quen mới), đứng tên **Ban Biên Tập chualanh.net**, tuyệt đối không chèn tên cá nhân hay kênh ngoài.
   - **Bước 3 (`ymyl_fact_checker`)**: Kiểm tra tự động cả bằng quy tắc cứng (`YmylSafetyGuard` đối chiếu `forbidden_claims_json`) lẫn AI rà soát để đảm bảo không có cam kết chữa khỏi 100%, không khuyên bỏ thuốc bác sĩ và không gắn nút mua cho `high_toxicity_risk`. Gán `ymyl_check_passed` (1 hoặc 0) và lưu ghi chú kiểm duyệt.
   - **Bước 4 (`seo_geo_optimizer`)**: Sinh `meta_title`, `meta_description`, `geo_direct_answer` (40–60 từ), `faq_json` để lưu vào `seo_geo_metadata`.
   - **Bước 5 (`funnel_cta_weaver`)**: Chọn CTA phù hợp nhất từ `funnel_cta_mappings` (chỉ gắn khi `ymyl_check_passed = 1` và không vi phạm độc tính cao).
   - **Bước 6 (`save_for_review`)**: Lưu bài vào `articles` với `status = 'review'`, liên kết `seo_geo_metadata`, cập nhật job sang `pending_human_review`.
   - Ghi đầy đủ đầu vào/đầu ra, số token ước tính và trạng thái từng bước vào bảng `ai_job_step_logs`.

2. Kích hoạt Cloudflare Cron Trigger trong `src/worker.ts`:
   - Export `async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext)` trong `src/worker.ts` (khớp lịch `0 1 * * *` trong `wrangler.jsonc`).
   - Mỗi lần Cron chạy, nếu có `env.GEMINI_API_KEY`, tự động lấy tối đa 1 job có `status = 'queued'` ưu tiên cao nhất và chạy Pipeline 6 bước.

3. Màn hình AI Content Studio (`/admin/ai-studio` — bảo vệ bằng `ADMIN_TOKEN`):
   - **Hàng đợi AI (`ai_editorial_jobs`)**: Tạo job mới (chọn trụ cột giáo dục, nhập chủ đề/từ khóa mục tiêu), nút **"Chạy AI viết ngay"** (`POST /api/admin/ai/jobs/:id/run`).
   - **Trình sửa Prompt (`ai_prompt_templates`)**: Xem và chỉnh sửa system prompt/hướng dẫn cho từng bước ngay trong CMS.
   - **Màn hình Duyệt 1 chạm trên Smartphone**: Hiển thị bản nháp bài viết, `MicroHabitSwapCard`, `geo_direct_answer`, huy hiệu xanh/đỏ của `ymyl_check_passed` và log 6 bước (`ai_job_step_logs`) → 1 nút **"Duyệt & Xuất bản ngay"** (`POST /api/admin/ai/jobs/:id/approve`) tự chuyển bài sang `published`, cập nhật `search_index_fts` và xóa cache `env.KV`.
```

### Tiêu chí nghiệm thu (DoD) Bước 6
- Cấu hình `GEMINI_API_KEY` trong `.dev.vars` (local) hoặc `wrangler secret put GEMINI_API_KEY` (production).
- Chạy thử job có sẵn `job-0001-thoi-quen-gao-lut-7-ngay` trong `/admin/ai-studio`.
- Kiểm tra `ai_job_step_logs` ghi đủ 6 bước, bài nháp có `MicroHabitSwapCard`, báo cáo YMYL xanh và không chứa bất kỳ từ cấm hay tên cá nhân nào.
- Bấm **"Duyệt & Xuất bản ngay"** → bài hiển thị trên trang Public và có mặt trong `/llms.txt` & `/api/search`.
- Commit lên GitHub: `feat: phase 6 grounded ai content factory & cron scheduled worker`.
