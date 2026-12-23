# Kế Hoạch Triển Khai 5 Đợt (Rollout Waves) cho 36 Bài Viết, 72 Ảnh WebP & 18 Biểu Đồ SVG trên Google AI Studio (`chualanh.net`)

> **Tư duy triển khai:** Thay vì dồn cả 36 bài viết + 72 ảnh + 18 biểu đồ vào một phiên Google AI Studio (dễ quá tải ngữ cảnh, viết nông và lặp ảnh), kế hoạch này chia thành **5 Đợt sản xuất khép kín (6–8 bài/đợt)**. Mỗi đợt tối ưu trọn gói **Nội dung 8 phần → Ảnh WebP nén chuẩn → Biểu đồ SVG sắc nét → Chống trùng SHA-256 → Kiểm duyệt YMYL → Nạp D1/KV**.

---

## 1. Quy Trình Chuẩn 4 Bước Lặp Lại Trong Mỗi Đợt

```mermaid
flowchart LR
    S1["1. Chuẩn bị Ảnh & SVG<br/>(optimize-and-upload-r2.mjs<br/>≤80KB WebP, ≤25KB SVG)"] --> S2["2. Kiểm tra Chống Trùng<br/>(SHA-256 + media_usage_log<br/>0 trùng ảnh bìa)"]
    S2 --> S3["3. Nạp AI Studio Viết 6–8 Bài<br/>(Đủ 8 khối + 4 góc nhìn +<br/>Shortcode [diagram])"]
    S3 --> S4["4. Audit YMYL & Xuất Bản<br/>(articleAudit = 0 Blocker<br/>→ D1 + FTS5 + Xóa KV)"]
```

### Tiêu chuẩn cứng bắt buộc đạt trước khi kết thúc mỗi Đợt
- **Nội dung:** Đủ 8 khối chuẩn (`geo_direct_answer` 40–60 từ, Tây y + Red Flags, Đông y + Ông bà, Lộ trình 3 cột, `MicroHabitSwapCard`, FAQ 3–5 câu, `FunnelCtaBox` an toàn, `YmylDisclaimerBanner`), 100% đứng tên **Ban Biên Tập chualanh.net**.
- **Hình ảnh:** 100% ảnh bìa (`cover-XX`) độc nhất (không dùng lại giữa các bài); ảnh bìa `1200×675` **≤ 80 KB WebP**, ảnh trong bài `960×600` **≤ 60 KB WebP**, biểu đồ SVG **≤ 25 KB** tương thích cả Light Mode & Warm Night Mode.
- **YMYL & SEO/GEO:** Chạy `auditArticleDraft()` đạt **0 Blocker**, cập nhật tự động `search_index_fts`, `/sitemap.xml` và `/llms.txt`.

---

## 2. Lộ Trình Chi Tiết 5 Đợt Sản Xuất (Tổng 36 Bài, 72 Ảnh, 18 Biểu Đồ)

### Đợt 1 — Nền Tảng Thương Hiệu & Hệ Quy Chiếu 4 Góc Nhìn (Bài 01–08)
- **Mục tiêu:** Dựng xong bộ bài Pillar trụ cột giúp `chualanh.net` có ngay bản sắc độc lập, chuẩn SEO/GEO và đủ nội dung để Go-Live phiên bản đầu tiên.
- **Khối lượng:** **8 bài viết** (Bài 01–08) | **16 ảnh WebP** (`cover-01..08`, `inline-01..08`) | **6 biểu đồ SVG nền tảng** (`dia-4-goc-nhin`, `dia-cap-tinh-vs-man-tinh`, `dia-thap-ti-le-bua-an`, `dia-pho-am-duong-bep-viet`, `dia-6-dau-hieu-tu-soi`, `dia-b12-sat-thuc-duong`).
- **Tối ưu đặc thù Đợt 1:**
  - Xây dựng bộ CSS variables chuẩn Zen-Botanical cho SVG (`--cl-ink`, `--cl-leaf`, `--cl-cream`, `--cl-warn`) để 12 biểu đồ ở các đợt sau chỉ cần kế thừa.
  - Chuẩn hóa bộ `glossary_terms` (15 thuật ngữ) để ngay khi xuất bản 8 bài đầu, tính năng **Từ điển chạm-để-xem** hoạt động mượt.
- **Prompt nạp vào Google AI Studio (Đợt 1):**
  ```text
  Triển khai Đợt 1 nội dung & tài sản hình ảnh cho chualanh.net (đính kèm 09_EDITORIAL_FRAMEWORK_AND_TOPICS.md và 10_MEDIA_DIAGRAMS_AND_DEDUP_SPEC.md):
  1. Tạo 6 biểu đồ SVG tối ưu (≤ 25KB mỗi file, hỗ trợ Light Mode & Warm Night Mode qua CSS variables) trong `src/web/shared/diagrams/`: `dia-4-goc-nhin`, `dia-cap-tinh-vs-man-tinh`, `dia-thap-ti-le-bua-an`, `dia-pho-am-duong-bep-viet`, `dia-6-dau-hieu-tu-soi`, `dia-b12-sat-thuc-duong`.
  2. Tạo tệp `migrations/0005_wave1_articles_01_08.sql` nạp đầy đủ Bài 01 đến Bài 08 (Trụ cột 1) kèm `seo_geo_metadata`, `micro_habit_swap_json`, `faq_json`, shortcode `[diagram slug="..."]`, và bản ghi `r2_media_assets` + `media_usage_log` cho 16 mã ảnh (`cover-01..08`, `inline-01..08`).
  3. Chạy kiểm tra tự động bằng `auditArticleDraft()` đảm bảo 8/8 bài đạt 0 Blocker YMYL, không trùng ảnh bìa và đứng tên Ban Biên Tập chualanh.net.
  ```
- **DoD Đợt 1:** 8 bài lên sóng trên `/`, 6 biểu đồ SVG hiển thị sắc nét trên smartphone 375px ở cả 2 chế độ sáng/tối; `/llms.txt` nhận đủ 8 bài Pillar.

---

### Đợt 2 — Thực Phẩm Câu 3 / Câu 5 & Kỹ Thuật Bếp Núc (Bài 09–16)
- **Mục tiêu:** Thu hút lượng tìm kiếm tự nhiên (organic traffic) lớn nhất từ nhu cầu đi chợ, nấu gạo lứt, Cháo Nano, Spirulina và dẫn phễu trực tiếp về nhóm Thực dưỡng (`mua-thuc-pham-cau-5`).
- **Khối lượng:** **8 bài viết** (Bài 09–16) | **16 ảnh WebP** (`cover-09..16`, `inline-09..16`) | **3 biểu đồ SVG** (`dia-bang-cau-3-vs-cau-5`, `dia-quy-trinh-gao-lut-chao-nano`, `dia-len-men-vi-sinh`).
- **Tối ưu đặc thù Đợt 2:**
  - Mọi bảng đối chiếu thực phẩm trong bài (≥ 3 cột) phải dùng đúng cấu trúc `<thead>/<tbody>` để tự động biến thành **Thẻ dọc (Table-to-Card)** trên smartphone.
  - Gắn liên kết nội bộ chéo sang vệ tinh `thucpham.chualanh.net` và hộp `FunnelCtaBox` trỏ `go.chualanh.net/mua-thuc-pham-cau-5`.
- **Prompt nạp vào Google AI Studio (Đợt 2):**
  ```text
  Triển khai Đợt 2 (Bài 09–16 — Thực phẩm Câu 3/5 & Bếp núc) cho chualanh.net:
  1. Tạo 3 biểu đồ SVG tối ưu (≤ 25KB): `dia-bang-cau-3-vs-cau-5`, `dia-quy-trinh-gao-lut-chao-nano`, `dia-len-men-vi-sinh`.
  2. Tạo tệp `migrations/0006_wave2_articles_09_16.sql` chứa đủ 8 bài chuẩn 8 khối (ưu tiên bảng so sánh chuẩn `<thead>/<tbody>` để tự chuyển thành thẻ trên mobile), gắn `cover-09..16` độc nhất (đối chiếu `media_usage_log` không trùng Đợt 1) và CTA phễu `mua-thuc-pham-cau-5`.
  3. Cập nhật `search_index_fts` và kiểm tra 0 Blocker qua `auditArticleDraft()`.
  ```
- **DoD Đợt 2:** Tổng 16 bài; tra cứu "gao lut", "chao nano", "cau 3", "tao xoan" qua `/api/search` trả kết quả < 50ms; 100% ảnh Đợt 2 qua `optimize-and-upload-r2.mjs` có dung lượng ≤ 80 KB.

---

### Đợt 3 — Nhịp Sinh Học, Giấc Ngủ Giờ Vàng & Hơi Thở (Bài 17–23)
- **Mục tiêu:** Kích hoạt trọn vẹn trải nghiệm **Interactive Habit OS** — giữ chân người dùng quay lại mỗi ngày và kết nối chặt với vệ tinh `hoitho.chualanh.net`.
- **Khối lượng:** **7 bài viết** (Bài 17–23) | **14 ảnh WebP** (`cover-17..23`, `inline-17..23`) | **4 biểu đồ SVG** (`dia-dong-ho-sinh-hoc-24h`, `dia-quy-tac-4-tieng-truoc-ngu`, `dia-tho-co-hoanh-4-thi`, `dia-nang-sang-vitamin-d3`).
- **Tối ưu đặc thù Đợt 3:**
  - Thiết kế kỹ nhất biểu đồ **`dia-dong-ho-sinh-hoc-24h`** (giao thoa Melatonin/Cortisol Tây y ↔ Giờ Tạng Phủ Đông y) và **`dia-tho-co-hoanh-4-thi`** — đây là 2 biểu đồ dễ được chia sẻ mạnh nhất trên mạng xã hội.
  - Gắn thẳng nút hành động trong bài nối với **Live Circadian Banner**, **Checklist 7 ngày** và nút *"Thực hành ngay tại hoitho.chualanh.net"*.
- **Prompt nạp vào Google AI Studio (Đợt 3):**
  ```text
  Triển khai Đợt 3 (Bài 17–23 — Nhịp sinh học, Giấc ngủ Giờ Vàng & Hơi thở) cho chualanh.net:
  1. Tạo 4 biểu đồ SVG sắc nét (≤ 25KB, tối ưu Warm Night Mode): `dia-dong-ho-sinh-hoc-24h`, `dia-quy-tac-4-tieng-truoc-ngu`, `dia-tho-co-hoanh-4-thi`, `dia-nang-sang-vitamin-d3`.
  2. Tạo `migrations/0007_wave3_articles_17_23.sql` cho Bài 17–23 chuẩn 8 khối, đảm bảo mỗi bài có `micro_habit_swap_json` cụ thể đẩy được vào Checklist 7 ngày trên `localStorage`, gắn `cover-17..23` độc nhất và liên kết thực hành sang `https://hoitho.chualanh.net`.
  3. Kiểm tra bằng `auditArticleDraft()` và cập nhật `search_index_fts` + xóa cache KV.
  ```
- **DoD Đợt 3:** Tổng 23 bài; 4 biểu đồ mới hiển thị chuẩn trong Lightbox phóng to; bấm *"Tôi sẽ thử hôm nay"* ở cả 7 bài đều thêm đúng vào Checklist 7 ngày.

---

### Đợt 4 — Nhóm Vấn Đề Sức Khỏe Phổ Biến (`health_sensitive` — Bài 24–30)
- **Mục tiêu:** Đánh chiếm nhóm từ khóa có nhu cầu tìm hiểu cao nhất (mất ngủ, mỡ máu, trào ngược, huyết áp, đường huyết, xương khớp) với chuẩn mực an toàn y khoa cao nhất.
- **Khối lượng:** **7 bài viết** (Bài 24–30) | **14 ảnh WebP** (`cover-24..30`, `inline-24..30`) | **2 biểu đồ SVG** (`dia-lo-trinh-3-cot-chuyen-hoa`, `dia-xu-tri-huyet-ap-mua-lanh`).
- **Tối ưu đặc thù Đợt 4 (Siết chặt YMYL):**
  - Toàn bộ 7 bài bắt buộc bật cờ **`health_sensitive = 1`**, hiển thị `YmylDisclaimerBanner` ở **cả đầu và cuối bài**, và có hộp **Dấu hiệu Cờ đỏ (Red Flags)** rõ ràng ở Khối 2.
  - Khối 4 trình bày đúng **Lộ Trình 3 Cột** (Mâm cơm Câu 5 / Thói quen nhịp sinh học / Trợ phương tham khảo), nhấn mạnh **không tự ý ngưng thuốc kê đơn**.
- **Prompt nạp vào Google AI Studio (Đợt 4):**
  ```text
  Triển khai Đợt 4 (Bài 24–30 — Nhóm chủ đề health_sensitive) cho chualanh.net:
  1. Tạo 2 biểu đồ SVG tối ưu (≤ 25KB): `dia-lo-trinh-3-cot-chuyen-hoa`, `dia-xu-tri-huyet-ap-mua-lanh`.
  2. Tạo `migrations/0008_wave4_articles_24_30.sql` cho Bài 24–30:
     - BẮT BUỘC đặt `health_sensitive = 1`, có hộp Red Flags Tây y rõ ràng, tuyệt đối không có cam kết chữa khỏi hay khuyên bỏ thuốc bác sĩ.
     - Trình bày Khối 4 theo cấu trúc Lộ Trình 3 Cột và gắn `cover-24..30` độc nhất.
  3. Chạy `auditArticleDraft()` xác nhận 7/7 bài đạt 0 Blocker và 0 Warning thiếu cờ `health_sensitive`.
  ```
- **DoD Đợt 4:** Tổng 30 bài; kiểm tra thủ công 7 bài đều có Disclaimer đầu + cuối bài và hộp Red Flags nổi bật trên smartphone.

---

### Đợt 5 — Dược Thảo Úc, Trợ Phương & Cổng An Toàn Độc Tính (Bài 31–36)
- **Mục tiêu:** Hoàn thiện mắt xích chuyển đổi cuối cùng của **Phễu Đại Dương Sâu** sang nhóm trang bán hàng Dược thảo Úc với độ minh bạch và uy tín cao nhất.
- **Khối lượng:** **6 bài viết** (Bài 31–36) | **12 ảnh WebP** (`cover-31..36`, `inline-31..36`) | **3 biểu đồ SVG** (`dia-thang-bac-tpcn-vs-thuoc`, `dia-doc-nhan-tga-uc`, `dia-canh-bao-tuong-tac-doc-tinh`).
- **Tối ưu đặc thù Đợt 5:**
  - **Bài 35 (*Hạt mơ đắng Úc & Amygdalin*)**: Bắt buộc gắn `risk_level = 'high_toxicity_risk'`, **khóa cứng 100% nút mua hàng/CTA**, chỉ hiển thị `ToxicityAlertCard` đỏ.
  - Các bài 31, 32, 33, 34, 36 gắn CTA phễu an toàn trỏ `go.chualanh.net/duoc-thao-uc` kèm lưu ý tương tác thuốc rõ ràng.
- **Prompt nạp vào Google AI Studio (Đợt 5):**
  ```text
  Triển khai Đợt 5 (Bài 31–36 — Dược thảo Úc, Trợ phương & An toàn YMYL) cho chualanh.net:
  1. Tạo 3 biểu đồ SVG tối ưu (≤ 25KB): `dia-thang-bac-tpcn-vs-thuoc`, `dia-doc-nhan-tga-uc`, `dia-canh-bao-tuong-tac-doc-tinh`.
  2. Tạo `migrations/0009_wave5_articles_31_36.sql` cho Bài 31–36 (tất cả `health_sensitive = 1`, gắn `cover-31..36` độc nhất).
     - RÀNG BUỘC CỨNG: Bài 35 (Hạt mơ đắng Úc) khóa tuyệt đối CTA mua hàng và kích hoạt `ToxicityAlertCard`.
  3. Chạy kiểm toán toàn bộ hệ thống: kiểm tra đủ 36 bài viết, 18 biểu đồ SVG, 0 ảnh bìa trùng lặp trong `media_usage_log`, 0 Blocker YMYL và xuất mới `/sitemap.xml` + `/llms-full.txt`.
  ```
- **DoD Đợt 5 (Hoàn tất 100%):** Đủ **36 bài viết** + **72 ảnh WebP tối ưu** + **18 biểu đồ SVG**; chạy `npm run typecheck && npm test && npm run build` xanh tuyệt đối; Lighthouse Mobile Performance ≥ 90, SEO = 100.

---

## 3. Lệnh Kiểm Toán Tự Động Sau Mỗi Đợt (Chạy Trước Khi Deploy)

```bash
# 1. Nén ảnh đợt mới, kiểm tra SHA-256 chống trùng và đẩy lên chualanh-r2
node scripts/optimize-and-upload-r2.mjs --wave=1

# 2. Chạy migration nạp bài viết đợt mới lên Cloudflare D1
npx wrangler d1 migrations apply chualanh-db --remote

# 3. Kiểm thử YMYL, Dedup và deploy lên Cloudflare Workers
npm run typecheck && npm test && npm run build && npx wrangler deploy

# 4. Làm mới Cache KV cho sitemap.xml và llms.txt (dùng ADMIN_TOKEN)
curl -X POST https://chualanh.net/api/admin/cache/purge \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```
