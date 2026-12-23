# Chuẩn Hóa Database, Code Tối Ưu Cloudflare Free & Kế Hoạch Sản Xuất Sâu 7 Bước (5–6 Bài/Bước) cho `chualanh.net`

> **Trọng tâm tài liệu:**
> 1. **Phần A:** Chuẩn hóa kiến trúc Database (25 bảng + 6 Covering Indexes), quy chuẩn Code Modular Monolith và chiến lược **né sạch mọi giới hạn gói Cloudflare Free** (đặc biệt là trần 1.000 KV writes/ngày và D1 `rows_read`).
> 2. **Phần B:** Kế hoạch sản xuất sâu **7 Bước (5–6 bài/bước)** cho trọn bộ **36 bài viết**, kèm yêu cầu độ sâu chuyên môn cho từng bài (**1.500–2.200 từ/bài**, 4 góc nhìn Đông–Tây y–Thực dưỡng–Ông bà, **chống viết cạn**) và Prompt Copy-Paste cho Google AI Studio.

---

## PHẦN A: CHUẨN HÓA DATABASE, CODE & TỐI ƯU HẠ TẦNG CLOUDFLARE FREE

### 1. Bảng Ngân Sách Cloudflare Free (`chualanh`) & Chiến Lược Tối Ưu Sống Còn

| Tài nguyên đã khởi tạo | Giới hạn Cloudflare Free | Nút thắt dễ gặp | Chuẩn kiến trúc bắt buộc trong Code `chualanh.net` |
| :--- | :--- | :--- | :--- |
| **Workers (`chualanh`)** | 100.000 req/ngày, 10ms CPU/req | Import thư viện nặng, không tách route | Thuần Web Standards, 0 import `fs/path/os`; Static Assets (`./dist`) phục vụ trực tiếp không tính CPU Worker |
| **D1 (`chualanh-db`)** | 5M rows read/ngày, 100k rows write/ngày | Full table scan (`SELECT *`), `OFFSET` lớn, ghi click từng dòng không gom | Dùng 6 **Covering Indexes** (`migrations_0003_v2_standardization.sql`), **Keyset Pagination**, `env.DB.batch([...])` gom nhiều query trong 1 round-trip |
| **KV (`5e80acd6...`)** | 100k reads/ngày, **chỉ 1.000 writes/ngày** | Ghi KV mỗi lần miss hoặc ghi rate-limit cho mọi request public | **Dùng `caches.default` (Edge Cache) làm Tầng 1**; KV làm Tầng 2 với TTL dài (1–12 giờ); **chỉ chạy Rate Limit KV trên `/api/auth/verify` và API ghi `/api/admin/*`**; phân vùng tiền tố `core:`, `thucpham:`, `hoitho:`, `go:` |
| **R2 (`chualanh-r2`)** | 10 GB lưu trữ, **0đ phí egress** | Lưu ảnh trùng, ảnh nặng > 1 MB | Chống trùng lặp **SHA-256 (`content_hash`)** + nén WebP **≤ 60–80 KB** + `Cache-Control: public, max-age=31536000, immutable` |

### 2. Chuẩn hóa Cơ sở dữ liệu (25 Bảng — Đã kiểm chứng SQLite/D1)
Chạy tuần tự 3 file migration đầu tiên bằng `npx wrangler d1 migrations apply chualanh-db --remote`:
1. `migrations/0001_initial_schema.sql` (`chualanh_net_d1_schema.sql`) — 22 bảng lõi (Tri thức, CMS, SEO/GEO, Phễu, AI Workflow, FTS5).
2. `migrations/0002_seed_chualanh.sql` (`chualanh_net_d1_seed.sql`) — Kho tri thức độc lập của **Ban Biên Tập chualanh.net**.
3. `migrations/0003_v2_standardization.sql` (`migrations_0003_v2_standardization.sql`) — Bổ sung `articles.health_sensitive`, `r2_media_assets.content_hash`, bảng `media_usage_log`, bảng `glossary_terms` (15 thuật ngữ), bảng `diagrams` (18 biểu đồ SVG) và **6 Covering Indexes** giảm `rows_read`.

### 3. Quy chuẩn Code Modular Monolith & Bảo mật
- **Dual `tsconfig`:** Tách `tsconfig.web.json` (DOM + React 19) và `tsconfig.worker.json` (`@cloudflare/workers-types`), chạy `tsc -b --noEmit` để không bao giờ lẫn kiểu.
- **Dependency Rule:** `interface (HTTP/Zod)` → `application (Use Cases)` → `domain (Pure TS: ymylGuard, articleAudit, diagramShortcode)`. Mọi truy cập `env.DB`, `env.KV`, `env.R2` nằm trong `infrastructure/` và được tiêm qua 1 điểm duy nhất `src/worker/container.ts`.
- **Cache 2 tầng + Weak ETag (`src/worker/core/http/cache.ts`):** Request GET → kiểm tra `If-None-Match` (FNV-1a Weak ETag → `304`) → kiểm tra L1 `caches.default` → kiểm tra L2 `env.KV` (có `inFlight` Map chống Thundering Herd) → mới đọc `env.DB`.
- **Bảo mật:** Constant-time `verifyAdminToken` cho mọi `POST`/`PUT`/`DELETE` & `/api/upload`; `public/_headers` khóa chặt CSP, HSTS, `X-Frame-Options: DENY` (trừ `/embed/*`), `X-Robots-Tag: noindex, nofollow` cho `/admin/*`.

---

## PHẦN B: KẾ HOẠCH SẢN XUẤT SÂU 7 BƯỚC (5–6 BÀI/BƯỚC — CHỐNG VIẾT CẠN)

> **Tại sao chia 5–6 bài/bước (7 bước cho 36 bài)?**
> Một bài viết chuẩn 4 góc nhìn (Tây y + Red Flags, Đông y, Thực dưỡng hiện đại, Kinh nghiệm ông bà) có chiều sâu thực sự cần **1.500–2.200 từ**, bảng so sánh cụ thể, 1–2 biểu đồ SVG, `MicroHabitSwapCard` và 4–5 FAQ. Nếu ép 10–15 bài vào 1 lượt prompt, AI Studio sẽ tự động rút gọn thành bài 400–500 từ rất cạn. Chia **5–6 bài/bước** đảm bảo mọi bài đều sâu sắc, giàu giá trị thực hành và không trùng lặp ý.

### Quy tắc "Chống Viết Cạn" bắt buộc đưa vào mọi Prompt
- Mỗi bài tối thiểu **1.500 từ**, đủ **8 khối chuẩn** (xem `09_EDITORIAL_FRAMEWORK_AND_TOPICS.md`).
- **Không viết chung chung:** Phải có ít nhất **1 bảng đối chiếu cụ thể** (chuẩn `<thead>/<tbody>` để tự chuyển thành thẻ trên mobile), **1 tình huống đời thực** (ví dụ bữa ăn dân văn phòng, cách xử lý khi đi tiệc), và **3–5 chỉ dẫn định lượng/thời gian rõ ràng** (ví dụ 22:00–02:00, cách ngủ 4 tiếng, tỉ lệ 50-35-15).
- **Mỗi bước xuất đúng 1 file migration SQL riêng** (`0004` → `0010`) + nhóm file SVG biểu đồ của bước đó + danh sách kiểm tra ảnh bìa độc nhất (`media_usage_log`).

---

### BƯỚC 1: 5 Bài Nền Tảng Triết Lý & Hệ Quy Chiếu 4 Góc Nhìn (Bài 01–05)
- **Danh sách bài:**
  - `01` Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan?
  - `02` Đông y, Tây y và Thực dưỡng: Khi nào cấp cứu bệnh viện, khi nào dưỡng bằng lối sống?
  - `03` Hiểu đúng Âm–Dương trong căn bếp Việt dưới góc nhìn dinh dưỡng học hiện đại
  - `04` 4 nguyên tắc Vấn lộ và 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng
  - `05` Vì sao tỷ lệ bữa ăn *Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên* dễ duy trì lâu dài?
- **Yêu cầu chiều sâu bắt buộc:** Bài 01 phải phân tích rõ cơ chế thiếu hụt năng lượng/vi chất khi ăn số 7 kéo dài và đối chiếu 3 mô hình ăn (số 7 cực đoan vs. ăn tạp công nghiệp vs. thực dưỡng hiện đại). Bài 02 phải có bảng phân luồng cấp tính (đau ngực, yếu liệt, sốt cao...) vs. mạn tính. Bài 03–05 phải có bảng phân loại thực phẩm Việt quen thuộc và thực đơn mẫu 1 ngày cho người đi làm.
- **Tài sản hình ảnh & Biểu đồ:** 5 ảnh bìa (`cover-01..05`) + 5 ảnh trong bài (`inline-01..05`) + **5 biểu đồ SVG** (`dia-4-goc-nhin`, `dia-cap-tinh-vs-man-tinh`, `dia-thap-ti-le-bua-an`, `dia-pho-am-duong-bep-viet`, `dia-6-dau-hieu-tu-soi`).
- **Prompt cho Google AI Studio (Bước 1):**
  ```text
  Thực hiện Bước 1 sản xuất nội dung chuyên sâu (Bài 01–05) cho chualanh.net (đính kèm 09_EDITORIAL_FRAMEWORK_AND_TOPICS.md và 10_MEDIA_DIAGRAMS_AND_DEDUP_SPEC.md):
  1. Tạo 5 file biểu đồ SVG tối ưu (≤ 25KB/file, dùng CSS variables hỗ trợ Light & Warm Night Mode) trong `src/web/shared/diagrams/`: `dia-4-goc-nhin.svg`, `dia-cap-tinh-vs-man-tinh.svg`, `dia-thap-ti-le-bua-an.svg`, `dia-pho-am-duong-bep-viet.svg`, `dia-6-dau-hieu-tu-soi.svg`.
  2. Tạo `migrations/0004_batch1_articles_01_05.sql` chứa đủ 5 bài viết (mỗi bài 1.500–2.000 từ, tuyệt đối không viết tóm tắt cạn), đủ 8 khối chuẩn (geo_direct_answer 40–60 từ, Tây y + Red Flags, Đông y + Ông bà, Lộ trình 3 cột, bảng so sánh <thead>/<tbody>, MicroHabitSwapCard JSON, 4–5 FAQ JSON, shortcode [diagram ...], CTA phễu an toàn) + cập nhật `seo_geo_metadata`, `media_usage_log` (cover-01..05 độc nhất) và `search_index_fts`.
  3. Toàn bộ đứng tên Ban Biên Tập chualanh.net; chạy `auditArticleDraft()` đạt 0 Blocker.
  ```

---

### BƯỚC 2: 5 Bài Dinh Dưỡng Khoa Học, Khám Định Kỳ & Cẩm Nang Câu 3 / Câu 5 (Bài 06–10)
- **Danh sách bài:**
  - `06` Ăn chay trường, ăn thực dưỡng và nguy cơ thiếu vitamin B12, sắt: Cách phòng tránh khoa học
  - `07` Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên: Cách theo dõi chỉ số khách quan
  - `08` Giải mã 7 kinh nghiệm ăn uống của ông bà: Điều nào khoa học chứng minh, điều nào nên bỏ?
  - `09` Danh sách thực phẩm Câu số 3 nên tạm giảm khi cơ thể mệt mỏi — Lý giải theo Đông & Tây y
  - `10` Danh sách thực phẩm Câu số 5 nên ưu tiên hằng ngày cho người bận rộn
- **Yêu cầu chiều sâu bắt buộc:** Bài 06 nêu rõ ngưỡng chỉ số B12/Ferritin cần kiểm tra, dấu hiệu tê bì/mệt mỏi và cách bổ sung thực tế (cá nhỏ, trứng gà ta, tảo hoặc viên uống khi bác sĩ chỉ định). Bài 07 có bảng 6 chỉ số xét nghiệm nền tảng cần đối chiếu mỗi 3–6 tháng. Bài 08 phân tích công tâm cả 2 chiều (mẹo đúng nên giữ vs. mẹo truyền miệng cần tránh). Bài 09–10 có bảng đi chợ theo nhóm nguyên liệu và mẹo thay thế cụ thể.
- **Tài sản hình ảnh & Biểu đồ:** `cover-06..10`, `inline-06..10` + **2 biểu đồ SVG** (`dia-b12-sat-thuc-duong`, `dia-bang-cau-3-vs-cau-5`).
- **Prompt cho Google AI Studio (Bước 2):**
  ```text
  Thực hiện Bước 2 sản xuất nội dung chuyên sâu (Bài 06–10) cho chualanh.net:
  1. Tạo 2 file biểu đồ SVG tối ưu (≤ 25KB/file): `dia-b12-sat-thuc-duong.svg` và `dia-bang-cau-3-vs-cau-5.svg`.
  2. Tạo `migrations/0005_batch2_articles_06_10.sql` nạp đủ 5 bài (1.500–2.200 từ/bài, đầy đủ bảng đối chiếu định lượng, tình huống đi chợ thực tế, 8 khối chuẩn, `seo_geo_metadata`, `media_usage_log` cho `cover-06..10` không trùng Bước 1, và đồng bộ `search_index_fts`).
  3. Gắn liên kết nội bộ tự nhiên sang `https://thucpham.chualanh.net` và CTA `mua-thuc-pham-cau-5`; kiểm tra 0 Blocker YMYL.
  ```

---

### BƯỚC 3: 6 Bài Kỹ Thuật Bếp Núc Thực Dưỡng & Gia Vị Vườn Nhà (Bài 11–16)
- **Danh sách bài:**
  - `11` Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu và lưu ý khi ngâm gạo tránh kích thích thần kinh
  - `12` Cháo Nano gạo lứt nấu áp suất: Cách làm tại nhà và đối tượng phù hợp
  - `13` Tảo xoắn Spirulina: Giá trị vi chất theo khoa học hiện đại và cách dùng an toàn
  - `14` Đậu tương lên men (Natto, Miso, Tamari) dưới góc nhìn hệ vi sinh đường ruột và Đông y
  - `15` Trái cây nhiệt đới và người đường huyết cao / huyết áp cao: Nên ăn thế nào cho quân bình?
  - `16` Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ): Kinh nghiệm ông bà và liều dùng hợp lý
- **Yêu cầu chiều sâu bắt buộc:** Bài 11–12 hướng dẫn chi tiết tỉ lệ nước, thời gian ngâm/nấu áp suất, cách khắc phục lỗi gạo cứng/khó tiêu và cảnh báo không ngâm quá lâu 22h gây kích thích. Bài 13–14 nêu rõ lưu ý cho người bệnh tuyến giáp/gout/dùng thuốc chống đông (với Natto chứa Vitamin K2). Bài 15–16 có bảng chỉ số đường huyết (GI) trái cây Việt và liều lượng rau gia vị an toàn.
- **Tài sản hình ảnh & Biểu đồ:** `cover-11..16`, `inline-11..16` + **2 biểu đồ SVG** (`dia-quy-trinh-gao-lut-chao-nano`, `dia-len-men-vi-sinh`).
- **Prompt cho Google AI Studio (Bước 3):**
  ```text
  Thực hiện Bước 3 sản xuất nội dung chuyên sâu (Bài 11–16 — Kỹ thuật bếp núc & Gia vị) cho chualanh.net:
  1. Tạo 2 biểu đồ SVG tối ưu (≤ 25KB/file): `dia-quy-trinh-gao-lut-chao-nano.svg` và `dia-len-men-vi-sinh.svg`.
  2. Tạo `migrations/0006_batch3_articles_11_16.sql` nạp đủ 6 bài (1.500–2.000 từ/bài, có bước hướng dẫn thực hành rõ tỉ lệ/thời gian, lưu ý an toàn tương tác như Vitamin K2 trong Natto với thuốc chống đông, đủ 8 khối chuẩn, `cover-11..16` độc nhất, `search_index_fts`).
  3. Kiểm tra `auditArticleDraft()` đạt 0 Blocker.
  ```

---

### BƯỚC 4: 5 Bài Nhịp Sinh Học, Giấc Ngủ Giờ Vàng & Hít Thở Cơ Hoành (Bài 17–21)
- **Danh sách bài:**
  - `17` Giấc ngủ Giờ Vàng 22:00–02:00: Đồng hồ sinh học Tây y gặp gỡ giờ Tạng phủ Đông y
  - `18` Quy tắc ăn tối cách giờ ngủ 4 tiếng: Vì sao giúp dạ dày êm và ngủ sâu hơn?
  - `19` Hướng dẫn Hít thở cơ hoành 4 thì và 12 câu vè luyện thở giúp hạ nhịp thần kinh
  - `20` Đi bộ 10.000 bước, phơi nắng sáng và tổng hợp Vitamin D3 tự nhiên an toàn cho da
  - `21` Thiền quán hơi thở 5 phút giữa giờ làm việc: Giải tỏa căng thẳng không cần dụng cụ
- **Yêu cầu chiều sâu bắt buộc:** Bài 17–18 giải thích cơ chế Melatonin, Cortisol, thời gian làm rỗng dạ dày (3–4 giờ) song song giờ Tạng phủ Đông y và lịch mẫu cho người đi làm về muộn. Bài 19 trích dẫn chuẩn xác kỹ thuật thở 4 thì & 12 câu vè (BS. Nguyễn Khắc Viện), kèm hướng dẫn tư thế ngồi/nằm tránh gồng cổ vai. Bài 20 phân tích khung giờ nắng sáng an toàn (trước 9h) và mốc thay thế Vitamin D3 khi thiếu nắng.
- **Tài sản hình ảnh & Biểu đồ:** `cover-17..21`, `inline-17..21` + **4 biểu đồ SVG** (`dia-dong-ho-sinh-hoc-24h`, `dia-quy-tac-4-tieng-truoc-ngu`, `dia-tho-co-hoanh-4-thi`, `dia-nang-sang-vitamin-d3`).
- **Prompt cho Google AI Studio (Bước 4):**
  ```text
  Thực hiện Bước 4 sản xuất nội dung chuyên sâu (Bài 17–21 — Nhịp sinh học, Giấc ngủ & Hơi thở) cho chualanh.net:
  1. Tạo 4 biểu đồ SVG sắc nét (≤ 25KB/file, tối ưu Warm Night Mode): `dia-dong-ho-sinh-hoc-24h.svg`, `dia-quy-tac-4-tieng-truoc-ngu.svg`, `dia-tho-co-hoanh-4-thi.svg`, `dia-nang-sang-vitamin-d3.svg`.
  2. Tạo `migrations/0007_batch4_articles_17_21.sql` nạp đủ 5 bài (1.600–2.200 từ/bài, đủ 8 khối chuẩn, mỗi bài có `micro_habit_swap_json` đẩy được vào Checklist 7 ngày, gắn liên kết thực hành sang `https://hoitho.chualanh.net`, `cover-17..21` độc nhất, đồng bộ `search_index_fts`).
  3. Kiểm tra 0 Blocker YMYL.
  ```

---

### BƯỚC 5: 5 Bài Thói Quen Nền & Nhóm Bệnh Lý Tiêu Hóa – Giấc Ngủ – Chuyển Hóa (Bài 22–26)
- **Danh sách bài:**
  - `22` Uống nước đúng cách theo nhu cầu cơ thể: Đừng ép uống quá nhiều hay nhịn khát cực đoan
  - `23` Lộ trình 7 ngày xây dựng nếp sống *"Ăn lành – Ngủ đủ – Tập đều – Sống vui"* cho người mới
  - `24` Rối loạn giấc ngủ và tỉnh giấc lúc 1–3h sáng: Góc nhìn Tây y, giờ Can Đởm Đông y và thói quen cải thiện *(health_sensitive = 1)*
  - `25` Mỡ máu cao và gan nhiễm mỡ ở người trẻ: Chỉ số cần theo dõi, thực đơn Câu 5 và vận động *(health_sensitive = 1)*
  - `26` Tiêu hóa kém, đầy hơi, trào ngược dạ dày: Thói quen nhai kỹ, bữa tối sớm và dấu hiệu cần nội soi *(health_sensitive = 1)*
- **Yêu cầu chiều sâu bắt buộc:** Bài 23 có bảng kế hoạch đủ 7 ngày (Sáng/Trưa/Chiều/Tối). Bài 24–26 bắt buộc bật `health_sensitive = 1`, phân tích kỹ chỉ số xét nghiệm (LDL-C, Triglyceride, men gan ALT/AST, dấu hiệu xuất huyết tiêu hóa/nuốt nghẹn cần nội soi), trình bày rõ **Lộ trình 3 cột** và **0 lời khuyên bỏ thuốc**.
- **Tài sản hình ảnh & Biểu đồ:** `cover-22..26`, `inline-22..26` + **1 biểu đồ SVG** (`dia-lo-trinh-3-cot-chuyen-hoa`).
- **Prompt cho Google AI Studio (Bước 5):**
  ```text
  Thực hiện Bước 5 sản xuất nội dung chuyên sâu (Bài 22–26) cho chualanh.net:
  1. Tạo biểu đồ SVG `dia-lo-trinh-3-cot-chuyen-hoa.svg` (≤ 25KB).
  2. Tạo `migrations/0008_batch5_articles_22_26.sql` nạp đủ 5 bài (1.600–2.200 từ/bài, bật `health_sensitive = 1` cho Bài 24–26 kèm hộp Red Flags Tây y chi tiết, bảng kế hoạch 7 ngày ở Bài 23, đủ 8 khối chuẩn, `cover-22..26` độc nhất, đồng bộ `search_index_fts`).
  3. Chạy `auditArticleDraft()` xác nhận 0 Blocker và 0 Warning thiếu cờ `health_sensitive`.
  ```

---

### BƯỚC 6: 5 Bài Nhóm Bệnh Lý Huyết Áp – Đường Huyết – Xương Khớp & Trợ Phương (Bài 27–31)
- **Danh sách bài:**
  - `27` Huyết áp dao động theo mùa lạnh: Khi nào cần uống thuốc đều và cách giữ ấm, ăn nhạt quân bình *(health_sensitive = 1)*
  - `28` Đường huyết cận ngưỡng tiểu đường: Cách chọn tinh bột nguyên cám và kiểm soát sau ăn *(health_sensitive = 1)*
  - `29` Đau mỏi xương khớp ở người trung niên: Dinh dưỡng kháng viêm, tắm nắng, bơi lội và giới hạn vận động *(health_sensitive = 1)*
  - `30` Phục hồi thể lực sau ốm hoặc giai đoạn căng thẳng kéo dài: Bữa ăn nhẹ bụng và nhịp nghỉ hợp lý *(health_sensitive = 1)*
  - `31` Trợ phương thảo dược là gì? Phân biệt rõ thực phẩm bảo vệ sức khỏe và thuốc điều trị *(health_sensitive = 1)*
- **Yêu cầu chiều sâu bắt buộc:** Bài 27 nhấn mạnh tuyệt đối uống thuốc huyết áp đều theo toa bác sĩ, nêu rõ dấu hiệu cơn tăng huyết áp cấp cứu (≥ 180/120 mmHg, đau đầu dữ dội, mờ mắt). Bài 28 giải thích chỉ số HbA1c, thứ tự ăn "rau trước – đạm – tinh bột nguyên cám sau". Bài 29 phân biệt vận động nhẹ an toàn (bơi lội, đi bộ mặt phẳng) với động tác gây hại khớp. Bài 31 phân định minh bạch ranh giới pháp lý & y khoa giữa Thực phẩm – TPCN – Thuốc.
- **Tài sản hình ảnh & Biểu đồ:** `cover-27..31`, `inline-27..31` + **2 biểu đồ SVG** (`dia-xu-tri-huyet-ap-mua-lanh`, `dia-thang-bac-tpcn-vs-thuoc`).
- **Prompt cho Google AI Studio (Bước 6):**
  ```text
  Thực hiện Bước 6 sản xuất nội dung chuyên sâu (Bài 27–31, tất cả `health_sensitive = 1`) cho chualanh.net:
  1. Tạo 2 biểu đồ SVG tối ưu (≤ 25KB/file): `dia-xu-tri-huyet-ap-mua-lanh.svg` và `dia-thang-bac-tpcn-vs-thuoc.svg`.
  2. Tạo `migrations/0009_batch6_articles_27_31.sql` nạp đủ 5 bài (1.600–2.200 từ/bài, đầy đủ chỉ số y khoa thực tế, hộp Red Flags rõ ràng, Lộ trình 3 cột, tuyệt đối không có ngôn từ chữa khỏi/bỏ thuốc, `cover-27..31` độc nhất, đồng bộ `search_index_fts`).
  3. Chạy `auditArticleDraft()` xác nhận 5/5 bài đạt 0 Blocker.
  ```

---

### BƯỚC 7: 5 Bài Chuyên Sâu Dược Thảo Úc, Tương Tác Thuốc & An Toàn Độc Tính (Bài 32–36)
- **Danh sách bài:**
  - `32` Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA: Tránh mua nhầm sản phẩm kém chất lượng *(health_sensitive = 1)*
  - `33` Nguyên tắc phối hợp đa thảo dược (Đông y) trong viên nang chuẩn hóa hiện đại *(health_sensitive = 1)*
  - `34` 5 nhóm người cần hỏi ý kiến bác sĩ trước khi dùng dược thảo (đang uống thuốc chống đông, huyết áp, mang thai...) *(health_sensitive = 1)*
  - `35` Cảnh báo an toàn về Hạt mơ đắng Úc (Apricot Kernel) và hoạt chất Amygdalin *(health_sensitive = 1, **KHÓA CỨNG CTA**)*
  - `36` Canh dưỡng sinh rau củ truyền thống: Thành phần, cách nấu chuẩn và lưu ý cho người bệnh thận *(health_sensitive = 1)*
- **Yêu cầu chiều sâu bắt buộc:** Bài 32 hướng dẫn tra mã `AUST L` trên cơ sở dữ liệu TGA Úc. Bài 34 lập bảng đối chiếu 5 nhóm tương tác thuốc phổ biến (Warfarin/chống đông, thuốc tiểu đường, huyết áp, phụ nữ mang thai/cho con bú, trước phẫu thuật 2 tuần). **Bài 35 khóa tuyệt đối mọi nút mua hàng/phễu**, trình bày khách quan cảnh báo của cơ quan an toàn thực phẩm về Amygdalin/cyanide và kích hoạt `ToxicityAlertCard`. Bài 36 nêu rõ lưu ý lượng Kali cho người suy thận mạn.
- **Tài sản hình ảnh & Biểu đồ:** `cover-32..36`, `inline-32..36` + **2 biểu đồ SVG** (`dia-doc-nhan-tga-uc`, `dia-canh-bao-tuong-tac-doc-tinh`).
- **Prompt cho Google AI Studio (Bước 7):**
  ```text
  Thực hiện Bước 7 — hoàn tất bộ 36 bài (Bài 32–36 — Dược thảo Úc & An toàn YMYL) cho chualanh.net:
  1. Tạo 2 biểu đồ SVG tối ưu (≤ 25KB/file): `dia-doc-nhan-tga-uc.svg` và `dia-canh-bao-tuong-tac-doc-tinh.svg`.
  2. Tạo `migrations/0010_batch7_articles_32_36.sql` nạp đủ 5 bài (1.600–2.200 từ/bài, `health_sensitive = 1`, `cover-32..36` độc nhất, đồng bộ `search_index_fts`).
     - RÀNG BUỘC CỨNG: Bài 35 (Hạt mơ đắng Úc) tuyệt đối KHÔNG gắn CTA mua hàng, kích hoạt `ToxicityAlertCard`.
  3. Chạy kiểm toán cuối cùng toàn dự án: đủ 36 bài viết, 18 biểu đồ SVG, 0 ảnh bìa trùng trong `media_usage_log`, 0 Blocker trong `auditArticleDraft()`, cập nhật `/sitemap.xml` và `/llms-full.txt`.
  ```

---

## PHẦN C: CHECKLIST VẬN HÀNH SAU MỖI BƯỚC (3 PHÚT)

```bash
# 1. Nén & đẩy ảnh WebP của bước vừa xong lên chualanh-r2 (tự kiểm tra SHA-256 chống trùng)
node scripts/optimize-and-upload-r2.mjs --batch=1

# 2. Áp dụng migration SQL mới lên Cloudflare D1 (chualanh-db)
npx wrangler d1 migrations apply chualanh-db --remote

# 3. Kiểm thử tự động, build và deploy Worker "chualanh"
npm run typecheck && npm test && npm run build && npx wrangler deploy

# 4. Làm mới Cache L2 (KV) cho sitemap.xml & llms.txt (chỉ tốn 2–3 lượt ghi KV)
curl -X POST https://chualanh.net/api/admin/cache/purge \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```
