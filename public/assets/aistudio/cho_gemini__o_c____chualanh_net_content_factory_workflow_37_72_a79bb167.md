# Quy Trình Tự Động Hóa Sản Xuất Nội Dung `chualanh.net` (Đợt 2: Bài 37 → 72)

> **Mục đích tài liệu:** Đây là **Sổ tay Quy trình Chuẩn hóa (Automation Playbook / SOP)** tổng hợp toàn bộ kiến trúc, tiêu chuẩn biên tập, kiểm định kỹ thuật và cơ chế chống trùng lặp đã dùng để xây dựng thành công **36 bài viết đầu tiên (Bài 01–36)**. Khi bắt đầu sản xuất **Bài 37 → 72**, chỉ cần đính kèm file này vào phiên làm việc để hệ thống thực thi tự động từng bước từ nghiên cứu nguồn y khoa → tạo ảnh WebP & SVG → dựng HTML 10 khối → kiểm định D1 SQL → đóng gói Master `.zip` sẵn sàng import vào Google AI Studio và deploy lên Cloudflare Workers.

---

## 1. Thông Số Cố Định Của Hệ Thống & Thương Hiệu (Bất Biến)

### 1.1. Hạ tầng Cloudflare & AI Studio
- **Dự án / Worker:** `chualanh-net` (Project: `chualanh`)
- **Cloudflare D1 Database:** `chualanh-db` — ID: `37341aeb-1f95-4c6c-93f8-2a710e685619`
- **Cloudflare KV Namespace ID:** `5e80acd6811646889778f885845338e6`
- **Cloudflare R2 Bucket:** `chualanh-r2` (Public URL: `https://media.chualanh.net`)
- **Quy ước đặt tên Migration nối tiếp:**
  - Đợt 1 đã chốt từ `0003_v2_standardization.sql` → `0010_batch7_articles_32_36.sql`.
  - **Đợt 2 (Bài 37–72)** đánh số migration nối tiếp từ **`0011_batch8_articles_37_42.sql`** → **`0016_batch13_articles_67_72.sql`** (mỗi batch 5–6 bài, tổng 6 batch = 36 bài).

### 1.2. Thương hiệu Độc lập & Ranh giới YMYL
- **Tác giả duy nhất:** `Ban Biên Tập chualanh.net` (`https://chualanh.net`).
- **Cấm tuyệt đối (Blocker):** Không nhắc bất kỳ tên cá nhân, kênh YouTube, câu lạc bộ hay cửa hàng bên thứ ba nào trong nội dung, metadata hay URL.
- **6 trụ cột danh mục (`pillar_slug` / `category_slug`) hợp lệ trong D1:**
- `benh-ly-tham-khao`: **7 bài**
- `duoc-thao-uc`: **5 bài**
- `loi-song-sinh-hoc`: **7 bài**
- `nen-tang-triet-ly`: **5 bài**
- `thuc-duong-hien-dai`: **5 bài**
- `thuc-pham-quan-binh`: **7 bài**
- **Quy tắc khóa cứng CTA (`cta_locked = true`):** Với mọi bài có rủi ro độc tính cấp, dược liệu cấm hoặc nguy cơ tự dùng gây hại (`risk_level: "high_toxicity_risk"`), **khóa cứng 100% CTA thương mại**, thay Khối 9 bằng hộp cảnh báo độc tính `cl-toxicity-alert` (`data-cta-locked="true"`).

---

## 2. Cơ Chế Chống Trùng Lặp & Mở Rộng Hệ Sinh Thái (Anti-Duplication Engine)

Trước khi viết bất kỳ bài nào trong dải **Bài 37–72**, bắt buộc phải chạy **Kiểm tra 5 lớp chống trùng lặp** dựa trên Sổ đăng ký 36 bài đã xuất bản ở **Mục 6**:

1. **Chống trùng Slug & Từ khóa chính (Keyword Cannibalization):**
   - Mỗi bài mới phải có `slug` và `primary_keyword` hoàn toàn mới, không trùng lặp với 36 bài trước.
   - Nếu cùng chủ đề lớn (ví dụ: Giấc ngủ, Đường huyết, Tiêu hóa, Dược thảo), bài mới phải đi vào **ngách chuyên sâu, đối tượng đặc thù hoặc tình huống thực hành khác** (ví dụ: Bài 18 nói về Giờ Vàng giấc ngủ tổng quát → Bài mới đi sâu vào *Vệ sinh giấc ngủ cho người làm ca đêm* hoặc *Giấc ngủ giai đoạn tiền mãn kinh*).
2. **Chống trùng Góc tiếp cận & Khung câu chuyện (Story Hook Diversity):**
   - Mỗi bài dùng một tình huống đời sống Việt Nam khác nhau (độ tuổi, nghề nghiệp, bối cảnh bếp/văn phòng/gia đình không lặp lại).
3. **Chống trùng Biểu đồ SVG & Hình ảnh:**
   - Mỗi bài có 2 ảnh WebP độc nhất (`cover-XX.webp`, `inline-XX.webp`) và 1 biểu đồ SVG độc nhất (`dia-<ten-duy-nhat>.svg`) với cơ chế/sơ đồ mới, không sao chép cấu trúc biểu đồ cũ.
4. **Nguyên tắc Bổ trợ & Liên kết nội bộ (Hub-and-Spoke Expansion):**
   - Mỗi bài mới (37–72) nên dẫn chiếu tự nhiên **1–2 bài nền tảng trong nhóm 01–36** (ví dụ: *"áp dụng nguyên tắc nhai kỹ ở Bài 04"* hoặc *"rà soát 5 nhóm cần hỏi bác sĩ ở Bài 34"*) để tạo mạng lưới tri thức liền mạch thay vì viết lặp lại kiến thức cơ bản.
5. **Phân bổ đều 6 Trụ cột cho Đợt 2 (Gợi ý khung mở rộng 36 bài mới: 6 bài/trụ cột):**
   - **`chua-lanh-tu-nhien` (6 bài):** Phục hồi thần kinh thực vật, quản lý stress mạn, tiếp đất & thiên nhiên, vệ sinh môi trường sống (không khí/ánh sáng/tiếng ồn), tâm lý bình an khi mang bệnh nền, xây dựng thói quen cộng đồng gia đình.
   - **`thuc-duong-hien-dai` (6 bài):** Thực đơn 7 ngày cho người đi làm bận rộn, bữa sáng quân bình 10 phút, đọc nhãn thực phẩm siêu chế biến (UPF), lên men tự nhiên an toàn tại nhà (dưa muối ít natri, miso, natto), chuyển đổi ăn uống theo 4 mùa khí hậu Việt Nam, nấu ăn giữ dưỡng chất (hấp/ninh/áp chảo).
   - **`thuc-pham-quan-binh` (6 bài):** Các loại đậu hạt Việt Nam (đậu đen xanh lòng, đậu đỏ, đậu gà & kỹ thuật ngâm giảm phytate), rong biển & lưu ý tuyến giáp (I-ốt), chất béo lành mạnh (dầu mè, dầu lạc ép lạnh, hạt óc chó), trà thảo mộc không caffeine (trà gạo lứt rang, trà đậu đen, hoa cúc), gia vị chống viêm tự nhiên, cách chọn & bảo quản gạo lứt tránh mốc Aflatoxin.
   - **`loi-song-sinh-hoc` (6 bài):** Giấc ngủ cho người làm ca kíp/ngủ muộn, vận động kháng lực bảo toàn cơ bắp (Sarcopenia) sau tuổi 40, giãn cơ cổ-vai-gáy dân văn phòng, quản lý ánh sáng xanh & cortisol buổi tối, tắm ấm/ngâm chân thảo dược trước ngủ, nhịp ăn uống theo đồng hồ sinh học (Time-Restricted Eating an toàn).
   - **`benh-ly-tham-khao` (6 bài):** Acid uric cao & phòng ngừa cơn Gout cấp, sỏi thận & chế độ uống nước/Oxalate, hội chứng ruột kích thích (IBS) & thực phẩm FODMAP, tiền mãn kinh & sức khỏe xương khớp phụ nữ trung niên, thiếu máu thiếu sắt ở người ăn thiên thực vật, bảo vệ mắt & thoái hóa điểm vàng ở người dùng màn hình nhiều.
   - **`duoc-thao-uc` (6 bài):** Cảnh báo ngộ độc thảo dược chứa Aristolochic Acid / Pyrrolizidine (khóa CTA nếu độc tính cao), cách bảo quản dược thảo trong khí hậu nóng ẩm Việt Nam, đọc hiểu chứng nhận GMP & kiểm nghiệm kim loại nặng/COA, tương tác giữa thảo dược với thực phẩm hàng ngày (bưởi chùm, trà đặc, rượu), phân biệt chiết xuất chuẩn hóa (standardized extract) và bột nghiền thô, lập nhật ký theo dõi đáp ứng 30 ngày khi dùng sản phẩm hỗ trợ.

---

## 3. Quy Trình Tự Động Hóa 7 Bước Cho Mỗi Đợt (Batch 2–3 Bài / Lượt)

Mỗi lượt sản xuất chỉ chạy **2–3 bài** để đảm bảo chiều sâu học thuật (2.200–3.200 từ/bài), hình ảnh riêng biệt và không bị nén chất lượng:

### Bước 1: Chốt Phạm vi & Kiểm chứng Chống Trùng Lặp
- Chọn 2–3 bài tiếp theo (ví dụ: Bài 37, 38, 39), gán `article_number`, `slug`, `pillar_slug`, `risk_level` (`standard`, `ymyl-high`, hoặc `high_toxicity_risk`), `cta_locked` (`true`/`false`), `health_sensitive` (`true` cho mọi bài YMYL).
- Đối chiếu với **Mục 6** để xác nhận không trùng slug, từ khóa chính, biểu đồ SVG hay tình huống mở bài.

### Bước 2: Nghiên cứu Nguồn Y khoa & Pháp lý Kiểm chứng (Web Search)
- Tìm kiếm trực tiếp các nguồn chính thống (WHO, NIH/NCCIH, FDA, FSANZ, TGA, EFSA, AHA, ADA, KDIGO, NKF, Mayo Clinic, PubMed/PMC, Bộ Y tế VN).
- Chỉ trích dẫn số liệu, ngưỡng an toàn và URL thực sự có trong kết quả tìm kiếm; tuyệt đối không tự suy diễn số liệu hay bịa URL.

### Bước 3: Tạo 2 Ảnh WebP Độc Nhất Cho Mỗi Bài
- Tạo 2 ảnh tỷ lệ `16:9` mang phong cách nhiếp ảnh biên tập tự nhiên (không chữ, không logo, không watermark):
  - `cover-XX.webp`: kích thước chuẩn **`1200×675 px`**, dung lượng **`≤ 80 KB`**.
  - `inline-XX.webp`: kích thước chuẩn **`960×540 px`**, dung lượng **`≤ 60 KB`**.
- Chuyển đổi và nén bằng Python Pillow (`quality` tự động giảm từ `86` xuống đến khi đạt ngưỡng dung lượng mục tiêu).
- Lưu vào `media/cover-XX.webp` và `media/inline-XX.webp`; tính động `byte_size` và `sha256` từ đĩa khi dựng HTML.

### Bước 4: Thiết kế Biểu đồ SVG Độc Bản (`diagrams/dia-*.svg`)
- Dung lượng **`≤ 25 KB`**, có `viewBox="0 0 840 ..."`, `role="img"`, `<title>`, `<desc>`.
- Hỗ trợ đồng bộ cả **Light Mode** và **Warm Night Mode** (`[data-theme="night"]`) qua CSS nội tuyến trong `<svg>`.
- Nội dung biểu đồ phải cô đọng cơ chế sinh học, thang phân tầng an toàn hoặc quy trình thực hành của chính bài viết đó.

### Bước 5: Dựng File HTML 10 Khối Chuẩn SEO/GEO (`articles/XX-<slug>.html`)
Mỗi file HTML phải là một trang độc lập hoàn chỉnh, nhúng CSS `article-editorial-blocks.css`, JSON-LD (`@type: Article` + `@type: FAQPage`), thẻ `<script type="application/json" id="chualanh-article-meta">` và **đủ 10 khối bắt buộc**:
1. **Khối 1 — Story Hook (`cl-story`, `data-block="story"`):** Câu chuyện mở đầu gần gũi đời sống Việt Nam.
2. **Khối 2 — GEO Direct Answer (`cl-geo-answer`, `data-block="geo-answer"`):** Tóm tắt trực diện 40–70 từ chuẩn trích dẫn AI Search.
3. **Khối 3 — Cơ chế Tây y + Cờ Đỏ (`cl-red-flags`, `data-block="red-flags"`):** Cơ chế sinh học chuẩn xác + dấu hiệu cấp cứu bắt buộc đi viện.
4. **Khối 4 — Phản biện 4 nhịp (`cl-counterpoint`, `data-block="counterpoint"`):** Thái cực 1 vs. Thái cực 2 ↔ Điểm cân bằng Thực dưỡng hiện đại → Hành động đúng.
5. **Khối 5 — Đông y / Lối sống Việt + Ảnh Inline (`cl-inline-figure`):** Góc nhìn Y học cổ truyền chính thống, cách ứng dụng thực tế tại căn bếp/gia đình Việt.
6. **Khối 6 — Bảng đối chiếu (`<thead>/<tbody>` có `data-label`) + Biểu đồ SVG inline (`cl-diagram`).**
7. **Khối 7 — Lộ trình 3 Trụ cột (`cl-three-pillars`) + Thực hành tự kiểm chứng 3–7 ngày (`cl-experiment`, `data-block="experiment"`).**
8. **Khối 8 — 5 Câu hỏi thường gặp (`cl-faq`, `<details>`)** khớp 100% với `faq_json` trong JSON-LD.
9. **Khối 9 — CTA An toàn (`cl-cta-box`) HOẶC Hộp Cảnh báo Độc tính Khóa CTA (`cl-toxicity-alert`, `data-cta-locked="true"`).**
10. **Khối 10 — Miễn trừ Y khoa YMYL (`cl-ymyl-banner`) + Danh mục Tài liệu tham khảo có link kiểm chứng.**

### Bước 6: Kiểm duyệt Tự động, Biên dịch D1 SQL & Kiểm thử Khóa ngoại SQLite
- Chạy biên dịch & audit bằng Node:
  ```bash
  node upgrade_code/html-articles-to-d1.mjs --dir=../intermediate/batchX_src --out=migrations/00XX_batchY_articles_A_B.sql
  ```
- Điều kiện đạt bắt buộc: **`Blockers: 0`**, **`Warnings: 0`** cho mọi bài trong batch.
- Chạy kiểm thử toàn chuỗi SQL từ `0001` (schema + seed) → `0003` → migration mới nhất bằng Python `sqlite3` với `PRAGMA foreign_keys = ON;`:
  - Xác nhận `PRAGMA foreign_key_check;` trả về `[]` (0 lỗi).
  - Xác nhận đúng tổng số bài trong bảng `articles` và số tài nguyên trong bảng `r2_media_assets`.
- **Quy tắc bảo toàn chỉnh sửa Canvas:** Trước khi chốt migration cuối cùng của mỗi batch hoặc đóng gói Master `.zip`, luôn lấy trực tiếp file HTML mới nhất từ thư mục `articles/` (không ghi đè đè bản người dùng đã sửa trong Canvas).

### Bước 7: Hiển thị Canvas & Đóng gói Master `.zip` cho Google AI Studio
- Sau mỗi lượt 2–3 bài: Mở từng bài HTML trong Canvas để người dùng duyệt trực tiếp.
- Khi hoàn tất cả Đợt 2 (Bài 37–72):
  1. Tạo file hướng dẫn gốc `00_AISTUDIO_IMPORT_AND_DEPLOY_37_72.md` (ghi rõ hạ tầng Cloudflare, bảng ánh xạ 36 bài mới, lệnh upload 72 ảnh WebP lên R2, lệnh nạp `0011` → `0016` vào D1, lệnh kiểm chứng và `npx wrangler deploy`).
  2. Đóng gói `chualanh_batch2_articles_37_72_aistudio_pack.zip` gồm: file hướng dẫn `.md` ở thư mục gốc, 36 file HTML (`articles/37..72`), 72 ảnh WebP (`media/articles/37..72/`), 36 SVG (`src/web/shared/diagrams/`), bộ code CSS/audit/compiler và chuỗi migrations `0011` → `0016`.
  3. Kiểm tra toàn vẹn file nén (`zipfile.testzip() is None`) và xuất file chip để tải xuống.

---

## 4. Mẫu Câu Lệnh Kích Hoạt Nhanh Cho Phiên Làm Việc Bài 37 → 72

Khi bạn mở cuộc trò chuyện mới để làm tiếp **Bài 37 → 72**, hãy tải lên file hướng dẫn này kèm câu lệnh mẫu sau:

```text
Đọc kỹ file CHUALANH_NET_CONTENT_FACTORY_WORKFLOW_37_72.md đính kèm.
Hãy lên kế hoạch danh mục chi tiết 36 bài tiếp theo (Bài 37 đến Bài 72, chia đều 6 trụ cột, không trùng lặp với Sổ đăng ký Bài 01–36 mà bổ trợ và mở rộng chiều sâu).
Sau khi mình duyệt danh mục, chúng ta sẽ chạy tự động từng đợt 3 bài/lượt theo đúng quy trình 7 bước (HTML 10 khối, 2 ảnh WebP, 1 SVG, 0 Blocker/0 Warning, kiểm thử SQLite FK cho migrations 0011–0016) và cuối cùng xuất gói Master .zip kèm file .md hướng dẫn cho Google AI Studio import & deploy.
```

---

## 5. Checklist Tự Kiểm Tra Chất Lượng Trước Khi Xuất Bản

- [ ] Thương hiệu 100% độc lập (`Ban Biên Tập chualanh.net`), 0 tên cá nhân/kênh ngoài.
- [ ] Không trùng `slug`, `primary_keyword`, `diagram_slug` với bất kỳ bài nào trong Bài 01–36.
- [ ] Có dẫn chiếu chéo tự nhiên sang ít nhất 1–2 bài nền tảng trong Đợt 1 để tăng chiều sâu liên kết nội bộ.
- [ ] Đủ 10 khối HTML, độ dài 2.200–3.200 từ, bảng `<thead>/<tbody>` có `data-label`, 5 FAQ khớp JSON-LD.
- [ ] Ảnh `cover-XX.webp` (`1200×675` ≤ 80 KB), `inline-XX.webp` (`960×540` ≤ 60 KB), `byte_size` và `sha256` khớp file thật.
- [ ] Biểu đồ SVG ≤ 25 KB, hiển thị tốt cả Light Mode và `[data-theme="night"]`.
- [ ] Bài độc tính cao đã đặt `risk_level: "high_toxicity_risk"`, `cta_locked: true`, khóa 100% CTA thương mại.
- [ ] Audit trả về `0 Blocker / 0 Warning` và chuỗi SQLite `PRAGMA foreign_key_check` trả về `[]`.

---

## 6. Sổ Đăng Ký 36 Bài Đã Xuất Bản (Bài 01–36 — Dùng Để Chống Trùng Lặp)

| STT | Tiêu đề | Slug | Trụ cột (`pillar_slug`) | Từ khóa chính | Biểu đồ SVG | CTA / YMYL |
|---|---|---|---|---|---|---|
| 01 | Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan? | `thuc-duong-hien-dai-khac-gi-gao-lut-muoi-me-cuc-doan` | `nen-tang-triet-ly` | thực dưỡng hiện đại khác gì gạo lứt muối mè | `dia-4-goc-nhin` | Chuẩn YMYL |
| 02 | Đông y, Tây y và Thực dưỡng: Khi nào cấp cứu bệnh viện, khi nào dưỡng bằng lối sống? | `dong-y-tay-y-va-thuc-duong-khi-nao-cap-cuu-khi-nao-duong` | `nen-tang-triet-ly` | đông y tây y và thực dưỡng khi nào đi viện | `dia-cap-tinh-vs-man-tinh` | Chuẩn YMYL |
| 03 | Hiểu đúng Âm–Dương trong căn bếp Việt dưới góc nhìn dinh dưỡng học hiện đại | `hieu-dung-am-duong-trong-can-bep-viet-goc-nhin-dinh-duong` | `nen-tang-triet-ly` | hiểu đúng âm dương thực phẩm trong bếp việt | `dia-pho-am-duong-bep-viet` | Chuẩn YMYL |
| 04 | 4 nguyên tắc Vấn lộ và 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng | `4-nguyen-tac-van-lo-va-6-dau-hieu-tu-lang-nghe-co-the` | `nen-tang-triet-ly` | 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng | `dia-6-dau-hieu-tu-soi` | Chuẩn YMYL |
| 05 | Vì sao tỷ lệ bữa ăn Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên dễ duy trì lâu dài? | `vi-sao-ty-le-bua-an-ngu-coc-rau-cu-dam-de-duy-tri` | `nen-tang-triet-ly` | tỷ lệ bữa ăn ngũ cốc rau củ đạm | `dia-thap-ti-le-bua-an` | Chuẩn YMYL |
| 06 | Ăn chay trường, ăn thực dưỡng và nguy cơ thiếu vitamin B12, sắt: Hiểu đúng để bền vững | `an-chay-truong-thuc-duong-va-nguy-co-thieu-vitamin-b12-sat` | `thuc-duong-hien-dai` | ăn chay trường thực dưỡng thiếu vitamin B12 sắt | `dia-b12-sat-thuc-duong` | Chuẩn YMYL |
| 07 | Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên: Đừng chỉ dựa vào cảm giác 'thấy khỏe' | `kham-suc-khoe-dinh-ky-ket-hop-loi-song-thuan-tu-nhien` | `thuc-duong-hien-dai` | khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên | `dia-6-chi-so-xet-nghiem-nen` | Chuẩn YMYL |
| 08 | Giải mã 7 kinh nghiệm ăn uống của ông bà: Điều nào giữ, điều nào bỏ? | `giai-ma-7-kinh-nghiem-an-uong-cua-ong-ba-dieu-nao-giu-dieu-nao-bo` | `thuc-duong-hien-dai` | kinh nghiệm ăn uống của ông bà điều nào đúng điều nào sai | `dia-7-meo-ong-ba-khoa-hoc` | Chuẩn YMYL |
| 09 | Thực phẩm Câu số 3 nên tạm giảm khi cơ thể mệt mỏi: Áp dụng linh hoạt không cực đoan | `thuc-pham-cau-so-3-nen-tam-giam-khi-co-the-met-moi` | `thuc-duong-hien-dai` | thực phẩm câu số 3 nên tạm giảm khi mệt mỏi | `dia-bang-cau-3-vs-cau-5` | Chuẩn YMYL |
| 10 | Thực phẩm Câu số 5 nên ưu tiên hằng ngày cho người bận rộn: Đi chợ 1 lần, nấu 15 phút | `thuc-pham-cau-so-5-nen-uu-tien-hang-ngay-cho-nguoi-ban-ron` | `thuc-duong-hien-dai` | thực phẩm câu số 5 cho người bận rộn | `dia-gio-di-cho-cau-5-tuan` | Chuẩn YMYL |
| 11 | Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu & lưu ý an toàn khi ngâm gạo | `ky-thuat-nau-gao-lut-mem-deo-de-tieu-va-luu-y-khi-ngam-gao` | `thuc-pham-quan-binh` | kỹ thuật nấu gạo lứt mềm dẻo dễ tiêu | `dia-quy-trinh-gao-lut-chao-nano` | Chuẩn YMYL |
| 12 | Cháo Nano gạo lứt nấu áp suất: Cách làm mịn nhừ & đối tượng phù hợp | `chao-nano-gao-lut-nau-ap-suat-cach-lam-va-doi-tuong-phu-hop` | `thuc-pham-quan-binh` | cháo nano gạo lứt nấu áp suất cách làm | `dia-chao-nano-phoi-bua` | Chuẩn YMYL |
| 13 | Tảo xoắn Spirulina: Giá trị vi chất thực sự & cách dùng an toàn không nóng ruột | `tao-xoan-spirulina-gia-tri-vi-chat-va-cach-dung-an-toan` | `thuc-pham-quan-binh` | tảo xoắn spirulina cách dùng an toàn liều lượng | `dia-tao-xoan-spirulina-an-toan` | Chuẩn YMYL |
| 14 | Đậu tương lên men (Natto, Miso, Tamari): Vi sinh, Đông y & cảnh báo Vitamin K2 – Warfarin | `dau-tuong-len-men-natto-miso-tamari-vi-sinh-va-dong-y` | `thuc-pham-quan-binh` | đậu tương lên men natto miso tamari cảnh báo warfarin | `dia-len-men-vi-sinh` | Chuẩn YMYL |
| 15 | Trái cây nhiệt đới & người đường huyết cao, huyết áp cao: Ăn gì, lượng bao nhiêu, giờ nào? | `trai-cay-nhiet-doi-va-nguoi-duong-huyet-cao-huyet-ap-cao` | `thuc-pham-quan-binh` | trái cây nhiệt đới người đường huyết cao huyết áp cao | `dia-gi-gl-trai-cay-viet` | Chuẩn YMYL |
| 16 | Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ): Giá trị & liều dùng hợp lý trong bữa cơm | `rau-gia-vi-vuon-nha-tia-to-gung-diep-ca-nghe-lieu-hop-ly` | `thuc-pham-quan-binh` | rau gia vị vườn nhà tía tô gừng diếp cá nghệ liều hợp lý | `dia-4-gia-vi-vuon-nha` | Chuẩn YMYL |
| 17 | Giấc ngủ Giờ Vàng 22:00–02:00: Đồng hồ sinh học Tây y gặp Giờ Tạng phủ Đông y | `giac-ngu-gio-vang-22h-02h-dong-ho-sinh-hoc-tay-y-gap-dong-y` | `loi-song-sinh-hoc` | giấc ngủ giờ vàng 22h 02h đồng hồ sinh học | `dia-dong-ho-sinh-hoc-24h` | Chuẩn YMYL |
| 18 | Quy tắc ăn tối cách giờ ngủ 4 tiếng: Vì sao giúp dạ dày êm & ngủ sâu hơn? | `quy-tac-an-toi-cach-gio-ngu-4-tieng-vi-sao-giup-da-day-em` | `loi-song-sinh-hoc` | quy tắc ăn tối cách giờ ngủ 4 tiếng | `dia-quy-tac-4-tieng-truoc-ngu` | Chuẩn YMYL |
| 19 | Hướng dẫn Hít thở cơ hoành 4 thì & 12 câu vè luyện thở dưỡng sinh | `huong-dan-hit-tho-co-hoanh-4-thi-va-12-cau-ve-luyen-tho` | `loi-song-sinh-hoc` | hít thở cơ hoành 4 thì 12 câu vè luyện thở | `dia-tho-co-hoanh-4-thi` | Chuẩn YMYL |
| 20 | Đi bộ 10.000 bước, phơi nắng sáng & tổng hợp Vitamin D3 tự nhiên an toàn | `di-bo-10000-buoc-phoi-nang-sang-va-tong-hop-vitamin-d3` | `loi-song-sinh-hoc` | đi bộ 10000 bước phơi nắng sáng vitamin d3 | `dia-nang-sang-vitamin-d3` | Chuẩn YMYL |
| 21 | Thiền quán hơi thở 5 phút giữa giờ làm việc: Cắt chuỗi Cortisol thay ly cà phê chiều | `thien-quan-hoi-tho-5-phut-giua-gio-lam-viec` | `loi-song-sinh-hoc` | thiền quán hơi thở 5 phút giữa giờ làm việc | `dia-reset-5-phut-van-phong` | Chuẩn YMYL |
| 22 | Uống nước đúng cách: Đừng ép uống quá nhiều hay nhịn khát cực đoan | `uong-nuoc-dung-cach-dung-ep-uong-qua-nhieu-hay-nhin-khat` | `loi-song-sinh-hoc` | uống nước đúng cách màu nước tiểu nhu cầu nước mỗi ngày | `dia-uong-nuoc-4-muc-mau` | Chuẩn YMYL |
| 23 | Lộ trình 7 ngày xây dựng nếp sống "Ăn lành – Ngủ đủ – Tập đều – Sống vui" | `lo-trinh-7-ngay-xay-dung-nep-song-an-lanh-ngu-du-tap-deu-song-vui` | `loi-song-sinh-hoc` | lộ trình 7 ngày xây dựng nếp sống ăn lành ngủ đủ tập đều sống vui | `dia-lo-trinh-7-ngay-xep-lop` | Chuẩn YMYL |
| 24 | Rối loạn giấc ngủ & tỉnh giấc lúc 1–3h sáng: Đừng vội quy cho bệnh gan hay lạm dụng thuốc ngủ | `roi-loan-giac-ngu-va-tinh-giac-luc-1-3h-sang` | `benh-ly-tham-khao` | tỉnh giấc lúc 1 3h sáng rối loạn giấc ngủ nguyên nhân cách khắc phục | `dia-giac-ngu-1-3h-sang` | Chuẩn YMYL |
| 25 | Mỡ máu cao & gan nhiễm mỡ ở người trẻ: Vì sao người gầy ít ăn mỡ vẫn dính? | `mo-mau-cao-va-gan-nhiem-mo-o-nguoi-tre` | `benh-ly-tham-khao` | mỡ máu cao gan nhiễm mỡ ở người trẻ gầy triglyceride cao | `dia-lo-trinh-3-cot-chuyen-hoa` | Chuẩn YMYL |
| 26 | Tiêu hóa kém, đầy hơi, trào ngược dạ dày: Vì sao uống thuốc đỡ 2 tuần rồi lại tái phát? | `tieu-hoa-kem-day-hoi-trao-nguoc-da-day` | `benh-ly-tham-khao` | trào ngược dạ dày đầy hơi tiêu hóa kém cách khắc phục tại nhà | `dia-co-che-trao-nguoc-nhai-ky` | Chuẩn YMYL |
| 27 | Huyết áp dao động theo mùa lạnh: Lá chắn kép từ thuốc đều đặn, giữ ấm và quy trình 3 phút thức dậy | `huyet-ap-dao-dong-theo-mua-lanh` | `benh-ly-tham-khao` | huyết áp dao động theo mùa lạnh quy trình thức dậy an toàn | `dia-xu-tri-huyet-ap-mua-lanh` | Chuẩn YMYL |
| 28 | Đường huyết cận ngưỡng tiểu đường (Tiền tiểu đường): Cửa sổ vàng đảo ngược bằng thứ tự ăn & đi bộ 15 phút | `duong-huyet-can-nguong-tieu-duong` | `benh-ly-tham-khao` | đường huyết cận ngưỡng tiểu đường tiền tiểu đường ăn gì | `dia-thu-tu-an-duong-huyet` | Chuẩn YMYL |
| 29 | Đau mỏi xương khớp ở người trung niên: Vì sao cố chạy bộ càng sưng, còn nằm im càng yếu? | `dau-moi-xuong-khop-o-nguoi-trung-nien` | `benh-ly-tham-khao` | đau mỏi xương khớp người trung niên tập gì an toàn | `dia-van-dong-an-toan-khop-goi` | Chuẩn YMYL |
| 30 | Phục hồi thể lực sau ốm hoặc căng thẳng kéo dài: Lộ trình 3 pha tránh bẫy 'tẩm bổ quá đà' & kiệt sức tái phát | `phuc-hoi-the-luc-sau-om-hoac-cang-thang-keo-dai` | `benh-ly-tham-khao` | phục hồi thể lực sau ốm mệt mỏi hậu virus ăn gì | `dia-phuc-hoi-the-luc-3-pha` | Chuẩn YMYL |
| 31 | Trợ phương thảo dược là gì? Phân biệt rạch ròi Thực phẩm, TPCN và Thuốc điều trị để không mất tiền oan | `tro-phuong-thao-duoc-la-gi-phan-biet-tpcn-va-thuoc-dieu-tri` | `duoc-thao-uc` | trợ phương thảo dược phân biệt thực phẩm chức năng và thuốc | `dia-thang-bac-tpcn-vs-thuoc` | Chuẩn YMYL |
| 32 | Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA: Phân biệt AUST L, AUST R và hàm lượng chiết xuất | `cach-doc-nhan-thanh-phan-duoc-thao-uc-chuan-tga` | `duoc-thao-uc` | cách đọc nhãn dược thảo úc chuẩn TGA mã AUST L | `dia-doc-nhan-tga-uc` | Chuẩn YMYL |
| 33 | Nguyên tắc phối hợp đa thảo dược (Đông y) trong viên nang chuẩn hóa: Lý luận Quân–Thần–Tá–Sứ gặp kiểm định WHO | `nguyen-tac-phoi-hop-da-thao-duoc-dong-y-trong-vien-nang-chuan-hoa` | `duoc-thao-uc` | phối hợp đa thảo dược đông y viên nang chuẩn hóa quân thần tá sứ | `dia-quan-than-ta-su-chuan-hoa` | Chuẩn YMYL |
| 34 | 5 nhóm người BẮT BUỘC hỏi ý kiến bác sĩ trước khi dùng dược thảo (Đặc biệt 2 tuần trước phẫu thuật) | `5-nhom-nguoi-can-hoi-y-kien-bac-si-truoc-khi-dung-duoc-thao` | `duoc-thao-uc` | 5 nhóm người cần hỏi ý kiến bác sĩ trước khi dùng dược thảo | `dia-canh-bao-tuong-tac-doc-tinh` | Chuẩn YMYL |
| 35 | Cảnh báo an toàn về Hạt mơ đắng Úc (Apricot Kernel) & Amygdalin | `canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin` | `duoc-thao-uc` | hạt mơ đắng Úc Amygdalin | `dia-canh-bao-hat-mo-dang-cyanide` | 🔒 Khóa 100% |
| 36 | Canh dưỡng sinh rau củ truyền thống: Cách nấu chuẩn & lưu ý người bệnh thận | `canh-duong-sinh-rau-cu-truyen-thong-cach-nau-chuan-va-luu-y-benh-than` | `thuc-pham-quan-binh` | canh dưỡng sinh rau củ truyền thống | `dia-canh-duong-sinh-than-trong-than` | Chuẩn YMYL |
