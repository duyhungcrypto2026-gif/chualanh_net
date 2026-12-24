# Hệ Thống Ảnh Minh Họa, Biểu Đồ Nội Dung, Chống Trùng Lặp & Tối Ưu Dung Lượng cho 36 Bài Viết (`chualanh.net`)

> **Mục tiêu:** Chuẩn hóa toàn bộ tài sản hình ảnh (Ảnh bìa độc nhất, Ảnh minh họa trong bài, Biểu đồ SVG/Mermaid chuẩn hóa) cho trọn bộ **36 bài viết** trong `09_EDITORIAL_FRAMEWORK_AND_TOPICS.md`, đồng thời xây dựng **cơ chế chống trùng lặp 2 tầng (SHA-256 + Usage Lock)** và **pipeline tối ưu dung lượng ảnh (≤ 60–80 KB/ảnh WebP, ≤ 25 KB/biểu đồ SVG)** đồng bộ với `chualanh-r2` và `chualanh-db`.

---

## 1. Cơ Chế Chống Trùng Lặp Ảnh 2 Tầng (Zero-Duplicate Media Architecture)

### Tầng 1: Chống trùng lặp nhị phân bằng `SHA-256` (Ở tầng Upload R2 & Script Batch)
- Mọi ảnh tải lên qua `POST /api/upload` (Cloudflare Worker) hoặc script `optimize-and-upload-r2.mjs` đều được tính mã băm **`SHA-256`** bằng Web Crypto API (`crypto.subtle.digest('SHA-256', buffer)`).
- Tra cứu cột `content_hash` (ràng buộc `UNIQUE`) trong bảng `r2_media_assets`:
  - **Nếu đã tồn tại `content_hash`:** Không ghi đè hay tạo file rác mới trên `chualanh-r2`, mà trả ngay `asset_id` và URL `/api/files/<r2_key>` hiện có kèm cờ `deduplicated: true`.
  - **Nếu chưa tồn tại:** Lưu lên `chualanh-r2` theo đường dẫn chuẩn hóa `uploads/<category>/<slug>-<hash8>.webp` và ghi bản ghi mới vào `r2_media_assets`.

### Tầng 2: Chống trùng lặp ngữ nghĩa giữa các bài viết (Editorial Usage Lock)
- **Ảnh bìa (`role = 'cover'`):** Quy tắc **1-1 tuyệt đối** — mỗi bài trong 36 bài bắt buộc có `cover_asset_id` riêng biệt. Trong `articleAudit.ts` và bước `save_for_review` của AI Content Factory, tự động kiểm tra nếu `cover_asset_id` đã gắn cho bài khác sẽ bật cảnh báo **Blocker** không cho trùng ảnh bìa.
- **Biểu đồ chuẩn hóa (`role = 'diagram'`):** Quản lý tập trung trong bảng `diagrams` và chèn bằng shortcode `[diagram slug="..." format="svg"]`. Nhiều bài cùng chủ đề có thể tái sử dụng **cùng 1 biểu đồ gốc** (sửa 1 lần cập nhật toàn site, không lưu nhân bản file).
- **Ảnh minh họa trong bài (`role = 'inline'`):** Mọi liên kết sử dụng ảnh được ghi vào bảng `media_usage_log` để CMS hiển thị rõ *"Đang dùng ở X bài viết"*, giúp biên tập viên tránh chọn lặp lại ảnh đã dùng gần đây.

### Migration SQL bổ sung (`migrations/0004_media_dedup_and_usage.sql`)
```sql
ALTER TABLE r2_media_assets ADD COLUMN content_hash TEXT;
ALTER TABLE r2_media_assets ADD COLUMN width INTEGER;
ALTER TABLE r2_media_assets ADD COLUMN height INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS idx_r2_media_content_hash ON r2_media_assets(content_hash);

CREATE TABLE IF NOT EXISTS media_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,      -- 'article' | 'food' | 'herb' | 'protocol'
  entity_id TEXT NOT NULL,
  role TEXT NOT NULL,             -- 'cover' | 'inline' | 'diagram'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(asset_id, entity_type, entity_id, role)
);

CREATE INDEX IF NOT EXISTS idx_media_usage_role ON media_usage_log(role, asset_id);
```

---

## 2. Chuẩn Tối Ưu Dung Lượng Ảnh & Biểu Đồ (Performance Budget)

| Loại tài sản | Kích thước chuẩn | Định dạng ưu tiên | Trần dung lượng | Quy tắc hiển thị Frontend |
| :--- | :--- | :--- | :--- | :--- |
| **Ảnh bìa bài viết (Hero)** | `1200×675` (desktop) + `640×360` (mobile `srcset`) | WebP (q=80) / AVIF (q=65) | **≤ 80 KB** | `fetchpriority="high"`, `width="1200" height="675"`, không lazy |
| **Ảnh minh họa trong bài** | `960×600` (`16:10`) hoặc `800×600` (`4:3`) | WebP (q=78), xóa sạch EXIF | **≤ 60 KB** | `loading="lazy"`, `decoding="async"`, bọc Lightbox `ImageViewer` |
| **Biểu đồ nội dung (Diagrams)** | Vector tự co giãn (`viewBox` 16:9 hoặc 4:3) | **SVG tối ưu (SVGO)** | **≤ 25 KB** | Hỗ trợ CSS variables để tự thích ứng **Light Mode & Warm Night Mode** |
| **Ảnh thực phẩm / Dược thảo** | `800×800` (`1:1`) + thumb `400×400` | WebP (q=80) | **≤ 45 KB** | `aspect-square`, cache Edge `max-age=31536000, immutable` |

### Quy trình xử lý tự động trước khi đẩy lên `chualanh-r2` (`scripts/optimize-and-upload-r2.mjs`)
1. Đọc ảnh gốc trong thư mục cục bộ `media-inbox/<group>/`.
2. Dùng `sharp` tự động: xóa toàn bộ EXIF/GPS, chuyển không gian màu `sRGB`, tạo 2 biến thể kích thước (`1200w` và `640w`), nén WebP (giảm chất lượng lặp `82 → 74 → 68` nếu vượt trần 80 KB).
3. Tính `SHA-256`, đối chiếu manifest `media-manifest.json` để bỏ qua ảnh trùng.
4. Đẩy lên bucket `chualanh-r2` qua `wrangler r2 object put chualanh-r2/<key> --file=... --content-type=image/webp` và tự sinh câu lệnh SQL `INSERT OR IGNORE INTO r2_media_assets ...`.

---

## 3. Kho 18 Biểu Đồ Nội Dung Chuẩn Hóa (Canonical SVG Diagrams — Chèn qua `[diagram ...]`)

Thiết kế 18 biểu đồ SVG nền tảng mang phong cách **Zen-Botanical** (dùng biến CSS `--ink`, `--leaf`, `--cream`, `--warn` để tự đổi màu đẹp ở cả chế độ Ban ngày lẫn *Warm Night Mode*):

| Mã Shortcode (`slug`) | Tên biểu đồ & Dạng trực quan | Dùng cho nhóm bài |
| :--- | :--- | :--- |
| `dia-4-goc-nhin` | **Sơ đồ 4 Góc Nhìn Hợp Nhất** (Vòng tròn giao thoa Tây y – Đông y – Thực dưỡng – Ông bà) | Bài 1, 2, 8 |
| `dia-cap-tinh-vs-man-tinh` | **Lưu đồ Phân luồng Cấp tính (Bệnh viện) vs. Mạn tính (Lối sống)** + Hộp Cờ đỏ | Bài 2, 7, 26, 27 |
| `dia-thap-ti-le-bua-an` | **Đĩa ăn Quân bình Hiện đại** (50% Ngũ cốc nguyên cám – 35% Rau củ – 15% Đạm tự nhiên) | Bài 1, 5, 10, 23 |
| `dia-pho-am-duong-bep-viet` | **Thước đo Phổ Âm – Quân Bình – Dương** của các nhóm thực phẩm Việt | Bài 3, 9, 15 |
| `dia-6-dau-hieu-tu-soi` | **Infographic 6 Dấu Hiệu Tự Theo Dõi Sức Khỏe** (Ngủ, Tiêu hóa, Phân, Tiểu, Năng lượng, Tâm trạng) | Bài 4, 23, 30 |
| `dia-b12-sat-thuc-duong` | **Biểu đồ So sánh nguồn Vitamin B12 & Sắt** (Ăn số 7 cực đoan vs. Thực dưỡng có cá nhỏ/tảo) | Bài 1, 6, 13 |
| `dia-bang-cau-3-vs-cau-5` | **Ma trận Đối chiếu Nhanh Câu 3 (Tạm tránh) ↔ Câu 5 (Ưu tiên)** | Bài 9, 10, 25 |
| `dia-quy-trinh-gao-lut-chao-nano` | **Lưu đồ 4 bước Nấu Gạo Lứt & Cháo Nano Áp Suất** (kèm cảnh báo không ngâm quá lâu) | Bài 11, 12 |
| `dia-len-men-vi-sinh` | **Sơ đồ Hệ Vi Sinh Đường Ruột & Thực Phẩm Lên Men** (Natto, Miso, Tamari) | Bài 14, 26 |
| `dia-dong-ho-sinh-hoc-24h` | **Đồng hồ Sinh học 24 Giờ: Tây y (Melatonin/Cortisol) ↔ Giờ Tạng Phủ Đông y** | Bài 17, 24 |
| `dia-quy-tac-4-tieng-truoc-ngu` | **Trục thời gian 18:00 → 22:00 → 02:00** (Ăn tối – Tiêu hóa – Tắt màn hình – Ngủ sâu) | Bài 17, 18, 26 |
| `dia-tho-co-hoanh-4-thi` | **Sơ đồ Hít Thở Cơ Hoành 4 Thì** (Hít phình bụng – Giữ – Thở xẹp – Nghỉ) + 12 câu vè | Bài 19, 21 |
| `dia-nang-sang-vitamin-d3` | **Biểu đồ Khung giờ Phơi nắng Tổng hợp Vitamin D3** & Mốc 10.000 bước/ngày | Bài 20, 29 |
| `dia-lo-trinh-3-cot-chuyen-hoa` | **Lộ Trình 3 Cột cho Mỡ máu – Gan nhiễm mỡ – Đường huyết** (Mâm cơm / Vận động / Chỉ số) | Bài 25, 28 |
| `dia-xu-tri-huyet-ap-mua-lanh` | **Sơ đồ Giữ ấm, Ăn nhạt & Cờ đỏ Huyết áp Mùa lạnh** | Bài 27 |
| `dia-thang-bac-tpcn-vs-thuoc` | **Thang phân biệt 3 tầng: Bữa ăn nền tảng → Trợ phương thảo dược → Thuốc điều trị** | Bài 31, 33 |
| `dia-doc-nhan-tga-uc` | **Infographic Cách đọc 5 thông số bắt buộc trên nhãn Dược thảo Úc chuẩn TGA** | Bài 32 |
| `dia-canh-bao-tuong-tac-doc-tinh` | **Bảng Cảnh báo Tương tác Thuốc & Vùng Đỏ Độc tính Cao (Amygdalin / Hạt mơ đắng)** | Bài 34, 35, 36 |

---

## 4. Kế Hoạch Ảnh Bìa Độc Nhất, Ảnh Minh Họa & Biểu Đồ cho Từng Bài (36 Bài)

> Quy ước: Mỗi bài dùng **1 mã ảnh bìa duy nhất** (`cover-01` → `cover-36`, tuyệt đối không trùng lặp), **1 ảnh minh họa thực tế trong bài** (`inline-XX`), và **1–2 biểu đồ SVG** gọi bằng shortcode `[diagram slug="..."]`.

### Trụ cột 1: Nền tảng Hợp nhất Đông – Tây Y & Thực dưỡng Không Cực Đoan (Bài 01–08)
| # | Tiêu đề bài viết | Ảnh bìa độc nhất (`cover_key` — 1200×675 WebP) | Ảnh minh họa trong bài (`inline_key`) | Biểu đồ nội dung (`[diagram]`) |
| :---: | :--- | :--- | :--- | :--- |
| 01 | Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan? | `cover-01`: Mâm cơm thực dưỡng hiện đại đủ màu (gạo lứt, rau xanh, cá kho nhỏ) đặt cạnh bát cơm muối mè đơn độc | `inline-01`: Cận cảnh 3 loại ngũ cốc lứt nguyên cám | `dia-4-goc-nhin`, `dia-thap-ti-le-bua-an` |
| 02 | Đông y, Tây y và Thực dưỡng: Khi nào đi viện, khi nào dưỡng? | `cover-02`: Ống nghe y tế cạnh bó thảo mộc và bát ngũ cốc trong ánh sáng ấm | `inline-02`: Sổ theo dõi sức khỏe định kỳ đặt trên bàn gỗ | `dia-cap-tinh-vs-man-tinh`, `dia-4-goc-nhin` |
| 03 | Hiểu đúng Âm–Dương trong căn bếp Việt | `cover-03`: Bố cục đối xứng rau củ tính mát (bầu, bí) và gia vị tính ấm (gừng, nghệ, tiêu) | `inline-03`: Bàn sơ chế gia vị Việt truyền thống | `dia-pho-am-duong-bep-viet` |
| 04 | 4 nguyên tắc Vấn lộ & 6 dấu hiệu tự lắng nghe cơ thể | `cover-04`: Người ngồi thư thái uống trà ấm buổi sáng bên cửa sổ có nắng | `inline-04`: Cuốn sổ nhật ký sức khỏe buổi sáng | `dia-6-dau-hieu-tu-soi` |
| 05 | Tỷ lệ bữa ăn Ngũ cốc > Rau củ > Đạm tự nhiên | `cover-05`: Chụp từ trên xuống (flat-lay) đĩa cơm chia 3 vùng tỉ lệ 50-35-15 | `inline-05`: Hộp cơm mang đi làm cân bằng cho dân văn phòng | `dia-thap-ti-le-bua-an` |
| 06 | Ăn chay, thực dưỡng và phòng thiếu B12, sắt | `cover-06`: Các thực phẩm giàu sắt/B12 tự nhiên (cá nhỏ, trứng gà ta, rau xanh đậm, tảo) | `inline-06`: Minh họa chuẩn bị bữa ăn bổ sung vi chất | `dia-b12-sat-thuc-duong` |
| 07 | Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên | `cover-07`: Bảng chỉ số xét nghiệm tổng quát cạnh bình nước lọc và đôi giày đi bộ | `inline-07`: Cách ghi chép so sánh chỉ số 3–6 tháng | `dia-cap-tinh-vs-man-tinh` |
| 08 | Giải mã 7 kinh nghiệm ăn uống của ông bà | `cover-08`: Gian bếp gỗ Việt ấm áp với niêu đất, gừng, tía tô và rau theo mùa | `inline-08`: Bữa cơm gia đình nhiều thế hệ ăn chậm | `dia-4-goc-nhin` |

### Trụ cột 2: Cẩm nang Thực phẩm Câu 3 – Câu 5 & Kỹ thuật Bếp núc (Bài 09–16)
| # | Tiêu đề bài viết | Ảnh bìa độc nhất (`cover_key`) | Ảnh minh họa trong bài (`inline_key`) | Biểu đồ nội dung (`[diagram]`) |
| :---: | :--- | :--- | :--- | :--- |
| 09 | Danh sách thực phẩm Câu số 3 nên tạm giảm | `cover-09`: Nhóm đồ ngọt tinh luyện, đồ chiên rán, thức uống lạnh đặt tông màu trầm nhẹ | `inline-09`: Bảng đối chiếu thay thế đồ ăn vặt hằng ngày | `dia-bang-cau-3-vs-cau-5`, `dia-pho-am-duong-bep-viet` |
| 10 | Danh sách thực phẩm Câu số 5 nên ưu tiên hằng ngày | `cover-10`: Giỏ mây đựng rau củ bản địa tươi, gạo lứt, đậu hạt, rong biển | `inline-10`: Cách phân loại nguyên liệu Câu 5 trong tủ lạnh | `dia-bang-cau-3-vs-cau-5`, `dia-thap-ti-le-bua-an` |
| 11 | Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu | `cover-11`: Nồi cơm gạo lứt vừa mở nắp bốc khói, hạt tơi mềm bóng đẹp | `inline-11`: So sánh hạt gạo lứt ngâm đúng giờ vs. ngâm quá lâu | `dia-quy-trinh-gao-lut-chao-nano` |
| 12 | Cháo Nano gạo lứt nấu áp suất | `cover-12`: Bát cháo gạo lứt sánh mịn màu nâu hồng ấm nóng kèm thìa gỗ | `inline-12`: Thao tác nấu nồi áp suất & lọc váng cháo mịn | `dia-quy-trinh-gao-lut-chao-nano` |
| 13 | Tảo xoắn Spirulina: Vi chất & cách dùng an toàn | `cover-13`: Bột và viên tảo xoắn xanh đậm tự nhiên trên đĩa gốm trắng | `inline-13`: Ly nước lọc cùng khẩu phần tảo chuẩn mỗi ngày | `dia-b12-sat-thuc-duong` |
| 14 | Đậu tương lên men (Natto, Miso, Tamari) | `cover-14`: Bộ 3 gia vị lên men tự nhiên (bát Miso, hũ Tamari, đậu Natto kéo sợi) | `inline-14`: Cách nêm Miso sau khi tắt bếp giữ lợi khuẩn | `dia-len-men-vi-sinh` |
| 15 | Trái cây nhiệt đới & người đường huyết/huyết áp cao | `cover-15`: Các loại trái cây ít ngọt (ổi, bơ, thanh long) đặt cạnh dĩa trái cây quá ngọt | `inline-15`: Khẩu phần trái cây hợp lý ăn xa bữa chính | `dia-pho-am-duong-bep-viet` |
| 16 | Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ) | `cover-16`: Mẹt tre đầy lá tía tô, diếp cá, củ gừng, củ nghệ tươi vừa hái | `inline-16`: Tách trà gừng ấm pha lát mỏng vừa đủ | `dia-4-goc-nhin` |

### Trụ cột 3: Nhịp Sinh Học, Giấc Ngủ Giờ Vàng, Hơi Thở & Dưỡng Tâm (Bài 17–23)
| # | Tiêu đề bài viết | Ảnh bìa độc nhất (`cover_key`) | Ảnh minh họa trong bài (`inline_key`) | Biểu đồ nội dung (`[diagram]`) |
| :---: | :--- | :--- | :--- | :--- |
| 17 | Giấc ngủ Giờ Vàng 22:00–02:00 | `cover-17`: Phòng ngủ tối giản, đèn ngủ ánh sáng vàng ấm, đồng hồ chỉ 21:45 | `inline-17`: Không gian ngủ không đặt điện thoại đầu giường | `dia-dong-ho-sinh-hoc-24h`, `dia-quy-tac-4-tieng-truoc-ngu` |
| 18 | Quy tắc ăn tối cách giờ ngủ 4 tiếng | `cover-18`: Bữa tối thanh đạm dọn lúc ánh chiều tà (17:45) bên cửa sổ | `inline-18`: So sánh bữa tối nhẹ bụng vs. bữa khuya nhiều đạm | `dia-quy-tac-4-tieng-truoc-ngu` |
| 19 | Hít thở cơ hoành 4 thì & 12 câu vè luyện thở | `cover-19`: Tư thế ngồi lưng thẳng, 1 tay đặt ngực 1 tay đặt bụng cảm nhận hơi thở | `inline-19`: Tư thế nằm ngửa kê gối nhẹ tập thở bụng trước ngủ | `dia-tho-co-hoanh-4-thi` |
| 20 | Đi bộ 10.000 bước, phơi nắng sáng & Vitamin D3 | `cover-20`: Con đường công viên rợp bóng cây trong nắng sớm 7:00 sáng | `inline-20`: Đôi giày thể thao và đồng hồ đếm bước chân | `dia-nang-sang-vitamin-d3` |
| 21 | Thiền quán hơi thở 5 phút giữa giờ làm việc | `cover-21`: Góc bàn làm việc gọn gàng, người nhắm mắt thả lỏng vai lúc nghỉ trưa | `inline-21`: Không gian xanh nhỏ giúp mắt nghỉ giữa ca | `dia-tho-co-hoanh-4-thi` |
| 22 | Uống nước đúng cách theo nhu cầu cơ thể | `cover-22`: Bình thủy tinh nước ấm đặt trên bàn gỗ sáng tự nhiên | `inline-22`: Thói quen uống từng ngụm nhỏ thay vì uống dồn | `dia-6-dau-hieu-tu-soi` |
| 23 | Lộ trình 7 ngày *"Ăn lành – Ngủ đủ – Tập đều – Sống vui"* | `cover-23`: Bảng kế hoạch 7 ngày màu xanh lá – kem đặt cạnh ly trà thảo mộc | `inline-23`: Giao diện Checklist 7 ngày trên smartphone | `dia-thap-ti-le-bua-an`, `dia-6-dau-hieu-tu-soi` |

### Trụ cột 4: Chăm sóc Sức khỏe Theo Nhóm Vấn Đề Phổ Biến (`health_sensitive` — Bài 24–30)
| # | Tiêu đề bài viết | Ảnh bìa độc nhất (`cover_key`) | Ảnh minh họa trong bài (`inline_key`) | Biểu đồ nội dung (`[diagram]`) |
| :---: | :--- | :--- | :--- | :--- |
| 24 | Rối loạn giấc ngủ & tỉnh giấc lúc 1–3h sáng | `cover-24`: Đèn ngủ dịu nhẹ bên tách trà thảo mộc không caffeine lúc tối muộn | `inline-24`: Môi trường ngủ thoáng khí, nhiệt độ mát dịu | `dia-dong-ho-sinh-hoc-24h` |
| 25 | Mỡ máu cao & gan nhiễm mỡ ở người trẻ | `cover-25`: Mâm ăn giàu chất xơ hòa tan (yến mạch, rau xanh, đậu) & giày chạy bộ | `inline-25`: Bảng đối chiếu chất béo tốt vs. chất béo chuyển hóa | `dia-lo-trinh-3-cot-chuyen-hoa`, `dia-bang-cau-3-vs-cau-5` |
| 26 | Tiêu hóa kém, đầy hơi, trào ngược dạ dày | `cover-26`: Bát cháo ấm mềm, đĩa rau củ hấp chín kỹ và tách trà gừng loãng | `inline-26`: Tư thế kê cao đầu nhẹ và ăn chậm nhai kỹ | `dia-len-men-vi-sinh`, `dia-quy-tac-4-tieng-truoc-ngu` |
| 27 | Huyết áp dao động theo mùa lạnh | `cover-27`: Máy đo huyết áp tại nhà đặt cạnh khăn choàng ấm và bát canh nóng ít muối | `inline-27`: Tư thế ngồi nghỉ 5 phút đúng chuẩn trước khi đo | `dia-xu-tri-huyet-ap-mua-lanh`, `dia-cap-tinh-vs-man-tinh` |
| 28 | Đường huyết cận ngưỡng tiểu đường | `cover-28`: Đĩa ăn theo thứ tự ăn rau trước – đạm – tinh bột nguyên cám sau cùng | `inline-28`: So sánh chỉ số đường huyết cơm trắng vs. gạo lứt | `dia-lo-trinh-3-cot-chuyen-hoa` |
| 29 | Đau mỏi xương khớp ở người trung niên | `cover-29`: Khung cảnh hồ bơi buổi sáng hoặc bài tập giãn cơ nhẹ nhàng ngoài trời | `inline-29`: Bữa ăn giàu canxi thực vật (mè đen, cải xanh, cá nhỏ) | `dia-nang-sang-vitamin-d3` |
| 30 | Phục hồi thể lực sau ốm & căng thẳng kéo dài | `cover-30`: Khay bữa ăn phục hồi nhẹ bụng (cháo, súp rau củ, nước ấm) trong nắng sớm | `inline-30`: Góc nghỉ ngơi yên tĩnh tái tạo năng lượng | `dia-6-dau-hieu-tu-soi` |

### Trụ cột 5: Hiểu Đúng Dược Thảo Úc, Trợ Phương & An Toàn Tương Tác (`health_sensitive` — Bài 31–36)
| # | Tiêu đề bài viết | Ảnh bìa độc nhất (`cover_key`) | Ảnh minh họa trong bài (`inline_key`) | Biểu đồ nội dung (`[diagram]`) |
| :---: | :--- | :--- | :--- | :--- |
| 31 | Trợ phương thảo dược là gì? Phân biệt TPCN & thuốc | `cover-31`: Thảo mộc sấy khô tự nhiên đặt cạnh đĩa thực phẩm sạch trên bàn gỗ | `inline-31`: Minh họa thứ tự ưu tiên Bữa ăn → Lối sống → Trợ phương | `dia-thang-bac-tpcn-vs-thuoc` |
| 32 | Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA | `cover-32`: Cận cảnh kính lúp soi bảng thành phần định lượng rõ ràng trên nhãn lọ | `inline-32`: Các mục cần kiểm tra: mã AUST L, hàm lượng, hạn dùng | `dia-doc-nhan-tga-uc` |
| 33 | Nguyên tắc phối hợp đa thảo dược trong viên nang hiện đại | `cover-33`: Nhiều vị thảo mộc (rễ, lá, hạt) bày gọn trên nền gốm trung tính | `inline-33`: So sánh chiết xuất đơn chất vs. công thức phối hợp | `dia-thang-bac-tpcn-vs-thuoc` |
| 34 | 5 nhóm người cần hỏi bác sĩ trước khi dùng dược thảo | `cover-34`: Cuộc trao đổi tư vấn nhẹ nhàng giữa bệnh nhân và bác sĩ với sổ thuốc | `inline-34`: Danh sách câu hỏi mang theo khi khám bác sĩ | `dia-canh-bao-tuong-tac-doc-tinh` |
| 35 | Cảnh báo an toàn Hạt mơ đắng Úc & Amygdalin *(Khóa CTA)* | `cover-35`: Ảnh khoa học hạt quả mơ khô kèm biểu tượng cảnh báo an toàn trang trọng | `inline-35`: Minh họa phân biệt hạt mơ ngọt vs. hạt mơ đắng | `dia-canh-bao-tuong-tac-doc-tinh` |
| 36 | Canh dưỡng sinh rau củ truyền thống & lưu ý người bệnh thận | `cover-36`: 5 nguyên liệu tươi (củ cải trắng, lá củ cải, cà rốt, ngưu bàng, nấm đông cô) | `inline-36`: Nồi thủy tinh hầm canh dưỡng sinh trong veo | `dia-canh-bao-tuong-tac-doc-tinh` |

---

## 5. Prompt Copy-Paste cho Google AI Studio (Tích hợp Dedup SHA-256, Optimizer & 18 Biểu đồ SVG)

```text
Hãy nâng cấp hệ thống Media & Biểu đồ cho chualanh.net theo thông số trong `10_MEDIA_DIAGRAMS_AND_DEDUP_SPEC.md`:

1. Tạo `migrations/0004_media_dedup_and_usage.sql` thêm cột `content_hash` (UNIQUE), `width`, `height` cho `r2_media_assets` và tạo bảng `media_usage_log(asset_id, entity_type, entity_id, role)`.
2. Nâng cấp `POST /api/upload` (bảo vệ bởi `verifyAdminToken`) trong `src/worker/modules/media-r2/`:
   - Dùng `crypto.subtle.digest('SHA-256', buffer)` tính `content_hash`.
   - Nếu `content_hash` đã tồn tại trong `r2_media_assets`, trả ngay ảnh hiện có với `deduplicated: true` thay vì ghi trùng lên `env.R2`.
   - Nếu là ảnh mới, kiểm tra định dạng ảnh và dung lượng ≤ 5MB, lưu lên `env.R2` và ghi metadata đầy đủ.
3. Nâng cấp `src/shared/articleAudit.ts` và Admin CMS:
   - Kiểm tra bảng `media_usage_log`: nếu `cover_asset_id` đã được dùng làm `role = 'cover'` cho một bài viết khác, hiện Blocker ngăn trùng ảnh bìa.
   - Hiển thị huy hiệu "Đang dùng ở X bài" trong `MediaPickerModal.tsx` để biên tập viên tránh lặp ảnh minh họa.
4. Tạo script cục bộ `scripts/optimize-and-upload-r2.mjs` (dùng `sharp`):
   - Tự xóa EXIF, xuất 2 kích thước WebP (`1200w` ≤ 80KB và `640w` ≤ 40KB), tính SHA-256 bỏ qua ảnh trùng, upload lên `chualanh-r2` qua Wrangler và sinh SQL cập nhật `r2_media_assets`.
5. Tạo thư mục `src/web/shared/diagrams/` cài đặt sẵn 18 biểu đồ SVG chuẩn hóa (`dia-4-goc-nhin` đến `dia-canh-bao-tuong-tac-doc-tinh`) dùng CSS variables để tự tương thích cả Light Mode lẫn Warm Night Mode, tự động render khi bài viết có shortcode `[diagram slug="..."]`.
```
