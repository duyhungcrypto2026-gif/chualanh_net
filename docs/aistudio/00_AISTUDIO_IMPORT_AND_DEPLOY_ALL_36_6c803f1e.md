# Hướng Dẫn Import & Deploy Trọn Bộ 36 Bài Viết lên chualanh.net (Dành cho Google AI Studio)

> **Chỉ thị trực tiếp cho Google AI Studio:** Khi người dùng tải gói file `.zip` này lên workspace, hãy đọc toàn bộ tài liệu này và thực hiện tuần tự từ **Bước 1 → Bước 6** để đồng bộ trọn bộ **36 bài viết HTML 10 khối**, **72 ảnh WebP tối ưu**, **36 biểu đồ SVG (Light & Warm Night Mode)**, **CSS + Audit + Compiler**, và **chuỗi D1 SQL Migrations (`0003` → `0010`)** vào dự án **`chualanh.net`**, sau đó kiểm thử và triển khai lên Cloudflare Workers.

---

## 1. Thông tin Hạ tầng Cloudflare (Đã khởi tạo sẵn)

- **Dự án / Cloudflare Worker:** `chualanh-net` (Project: `chualanh`)
- **Cloudflare D1 Database:** `chualanh-db` — ID: `37341aeb-1f95-4c6c-93f8-2a710e685619`
- **Cloudflare KV Namespace ID:** `5e80acd6811646889778f885845338e6`
- **Cloudflare R2 Bucket:** `chualanh-r2` (Public media domain: `https://media.chualanh.net`)
- **Thương hiệu độc lập:** `Ban Biên Tập chualanh.net` (tuyệt đối giữ nguyên thương hiệu độc lập, không thêm tên cá nhân hay kênh/cửa hàng bên thứ ba).
- **Trạng thái kiểm định:** Toàn bộ 36 bài viết đã vượt qua kiểm duyệt tự động (**0 Blocker, 0 Warning**) và chuỗi migration `0001` → `0010` đã kiểm thử `PRAGMA foreign_keys = ON` với **0 lỗi khóa ngoại** (40 bài viết trong D1, 99 tài nguyên trong bảng `r2_media_assets`).

---

## 2. Cấu trúc Thư mục trong Gói Master `.zip` & Đích đặt trong Repo

| Thư mục / File trong gói `.zip` | Đích đặt trong Repo | Số lượng & Vai trò |
|---|---|---|
| `00_AISTUDIO_IMPORT_AND_DEPLOY_ALL_36.md` | `docs/00_AISTUDIO_IMPORT_AND_DEPLOY_ALL_36.md` | Tài liệu hướng dẫn import & deploy tổng (file này) |
| `articles/01-*.html` … `articles/36-*.html` | `content/articles/` | **36 bài viết HTML độc lập** chuẩn 10 khối biên tập + JSON-LD (`Article` & `FAQPage`) + `#chualanh-article-meta` |
| `media/articles/01/` … `media/articles/36/` | `public/media/articles/` (+ upload lên R2 `chualanh-r2`) | **72 ảnh WebP** (`cover-XX.webp` 1200×675 ≤ 80 KB, `inline-XX.webp` 960×540 ≤ 60 KB) |
| `src/web/shared/diagrams/*.svg` | `src/web/shared/diagrams/` | **36 biểu đồ SVG** thiết kế riêng (≤ 25 KB, hỗ trợ Light & Warm Night Mode `[data-theme="night"]`, đã nhúng sẵn inline trong HTML) |
| `src/web/styles/article-editorial-blocks.css` | `src/web/styles/article-editorial-blocks.css` | Bộ CSS 10 khối biên tập (`cl-story`, `cl-geo-answer`, `cl-red-flags`, `cl-counterpoint`, `cl-three-pillars`, `cl-experiment`, `cl-faq`, `cl-cta-box`, `cl-ymyl-banner`) |
| `src/worker/domain/articleAudit.ts` | `src/worker/domain/articleAudit.ts` | Bộ kiểm duyệt tự động thương hiệu độc lập, cấu trúc 10 khối, YMYL & khóa CTA |
| `scripts/html-articles-to-d1.mjs` | `scripts/html-articles-to-d1.mjs` | Script biên dịch lại HTML → D1 SQL nếu cần chỉnh sửa nội dung sau này |
| `migrations/0003_v2_standardization.sql` | `migrations/0003_v2_standardization.sql` | Chuẩn hóa schema D1 v2 (idempotent, chạy trước khi nạp các batch bài viết) |
| `migrations/0004_batch1_articles_01_05.sql` | `migrations/0004_batch1_articles_01_05.sql` | Batch 1: Bài 01–05 |
| `migrations/0005_batch2_articles_06_10.sql` | `migrations/0005_batch2_articles_06_10.sql` | Batch 2: Bài 06–10 |
| `migrations/0006_batch3_articles_11_16.sql` | `migrations/0006_batch3_articles_11_16.sql` | Batch 3: Bài 11–16 |
| `migrations/0007_batch4_articles_17_21.sql` | `migrations/0007_batch4_articles_17_21.sql` | Batch 4: Bài 17–21 |
| `migrations/0008_batch5_articles_22_26.sql` | `migrations/0008_batch5_articles_22_26.sql` | Batch 5: Bài 22–26 |
| `migrations/0009_batch6_articles_27_31.sql` | `migrations/0009_batch6_articles_27_31.sql` | Batch 6: Bài 27–31 |
| `migrations/0010_batch7_articles_32_36.sql` | `migrations/0010_batch7_articles_32_36.sql` | Batch 7: Bài 32–36 (gồm Bài 35 khóa cứng 100% CTA) |

---

## 3. Quy trình Thực thi Từng Bước cho AI Studio

### Bước 1: Đồng bộ File vào Repo & Gắn CSS 10 Khối
1. Chép toàn bộ các file theo đúng bảng ánh xạ tại **Mục 2**.
2. Trong file CSS gốc hoặc trang chi tiết bài viết (ví dụ `src/web/styles/global.css` hoặc `ArticleDetailPage`), import:
   ```css
   @import "./article-editorial-blocks.css";
   ```
3. Đảm bảo trang chi tiết bài viết hỗ trợ thuộc tính `data-theme="light"` và `data-theme="night"` trên thẻ `<html>` để đồng bộ màu nền dịu mắt cho cả bài viết và 36 biểu đồ SVG inline.
4. **Quy tắc bảo vệ Bài 35 (`cta_locked = 1`):** Tuyệt đối không render component nút mua hàng, banner affiliate hoặc CTA thương mại trên các bài có `cta_locked = 1` hoặc `risk_level = 'high_toxicity_risk'`.

### Bước 2: Upload 72 ảnh WebP lên Cloudflare R2 (`chualanh-r2`)
Mỗi bài viết dùng đúng 2 ảnh theo đường dẫn R2 `articles/XX/cover-XX.webp` và `articles/XX/inline-XX.webp` (`XX` từ `01` đến `36`). Chạy vòng lặp upload toàn bộ 72 ảnh lên bucket `chualanh-r2`:

```bash
for f in public/media/articles/*/*.webp; do
  key="${f#public/media/}"
  npx wrangler r2 object put "chualanh-r2/$key" \
    --file="$f" \
    --content-type="image/webp" \
    --cache-control="public, max-age=31536000, immutable" \
    --remote
done
```

### Bước 3: Nạp Chuỗi Migrations `0003` → `0010` vào D1 (`chualanh-db`)
Chạy lần lượt trên môi trường local (kiểm thử trước) rồi lên remote production:

```bash
# Kiểm thử Local D1 trước
for m in \
  migrations/0003_v2_standardization.sql \
  migrations/0004_batch1_articles_01_05.sql \
  migrations/0005_batch2_articles_06_10.sql \
  migrations/0006_batch3_articles_11_16.sql \
  migrations/0007_batch4_articles_17_21.sql \
  migrations/0008_batch5_articles_22_26.sql \
  migrations/0009_batch6_articles_27_31.sql \
  migrations/0010_batch7_articles_32_36.sql; do
  npx wrangler d1 execute chualanh-db --local --file="$m"
done

# Áp dụng lên Production Remote D1
for m in \
  migrations/0003_v2_standardization.sql \
  migrations/0004_batch1_articles_01_05.sql \
  migrations/0005_batch2_articles_06_10.sql \
  migrations/0006_batch3_articles_11_16.sql \
  migrations/0007_batch4_articles_17_21.sql \
  migrations/0008_batch5_articles_22_26.sql \
  migrations/0009_batch6_articles_27_31.sql \
  migrations/0010_batch7_articles_32_36.sql; do
  npx wrangler d1 execute chualanh-db --remote --file="$m"
done
```

*(Ghi chú: Nếu `0003_v2_standardization.sql` đã từng chạy trước đó trên DB production và báo cột đã tồn tại, hãy bỏ qua file `0003` và chạy tiếp từ `0004` → `0010`.)*

### Bước 4: Xác minh Dữ liệu trên D1 sau khi Import
```bash
npx wrangler d1 execute chualanh-db --remote --command="SELECT COUNT(*) AS total_articles FROM articles WHERE status='published';"
npx wrangler d1 execute chualanh-db --remote --command="SELECT slug, health_sensitive, status FROM articles WHERE slug = 'canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin';"
```
Kết quả mong đợi:
- Tổng số bài `published` ≥ 36 (cộng thêm các bài seed ban đầu nếu còn giữ).
- Bài 35 (`canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin`) có `health_sensitive = 1`, `status = 'published'`, và trong HTML nội dung có `data-cta-locked="true"` (khóa cứng 100% CTA thương mại).

### Bước 5: Build & Deploy Cloudflare Worker (`chualanh-net`)
```bash
npm run build
npx wrangler deploy
```

### Bước 6: Kiểm thử Nhanh Sau Deploy (Smoke Test)
1. Mở trang chủ `https://chualanh.net` và 6 trang trụ cột (`chua-lanh-tu-nhien`, `thuc-duong-hien-dai`, `thuc-pham-quan-binh`, `loi-song-sinh-hoc`, `duoc-thao-uc`, `benh-ly-tham-khao`).
2. Kiểm tra ảnh WebP tải nhanh từ `https://media.chualanh.net/articles/XX/cover-XX.webp` (HTTP 200).
3. Bật nút chuyển đổi **Sáng / Đêm dịu mắt** trên một bài bất kỳ để kiểm tra biểu đồ SVG và bảng đáp ứng mobile (`data-label`).
4. Mở trực tiếp **Bài 35** (`/bai-viet/canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin`) xác nhận hộp cảnh báo độc tính hiển thị rõ ràng và **không có bất kỳ nút CTA thương mại nào**.

---

## 4. Danh mục Đầy đủ 36 Bài viết trong Gói Master

| STT | Tiêu đề | Slug (URL đích) | Trụ cột (`pillar_slug`) | Trạng thái YMYL / CTA |
|---|---|---|---|---|
| **01** | Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan? | `thuc-duong-hien-dai-khac-gi-gao-lut-muoi-me-cuc-doan` | `nen-tang-triet-ly` | Chuẩn YMYL |
| **02** | Đông y, Tây y và Thực dưỡng: Khi nào cấp cứu bệnh viện, khi nào dưỡng bằng lối sống? | `dong-y-tay-y-va-thuc-duong-khi-nao-cap-cuu-khi-nao-duong` | `nen-tang-triet-ly` | Chuẩn YMYL |
| **03** | Hiểu đúng Âm–Dương trong căn bếp Việt dưới góc nhìn dinh dưỡng học hiện đại | `hieu-dung-am-duong-trong-can-bep-viet-goc-nhin-dinh-duong` | `nen-tang-triet-ly` | Chuẩn YMYL |
| **04** | 4 nguyên tắc Vấn lộ và 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng | `4-nguyen-tac-van-lo-va-6-dau-hieu-tu-lang-nghe-co-the` | `nen-tang-triet-ly` | Chuẩn YMYL |
| **05** | Vì sao tỷ lệ bữa ăn Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên dễ duy trì lâu dài? | `vi-sao-ty-le-bua-an-ngu-coc-rau-cu-dam-de-duy-tri` | `nen-tang-triet-ly` | Chuẩn YMYL |
| **06** | Ăn chay trường, ăn thực dưỡng và nguy cơ thiếu vitamin B12, sắt: Hiểu đúng để bền vững | `an-chay-truong-thuc-duong-va-nguy-co-thieu-vitamin-b12-sat` | `thuc-duong-hien-dai` | Chuẩn YMYL |
| **07** | Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên: Đừng chỉ dựa vào cảm giác 'thấy khỏe' | `kham-suc-khoe-dinh-ky-ket-hop-loi-song-thuan-tu-nhien` | `thuc-duong-hien-dai` | Chuẩn YMYL |
| **08** | Giải mã 7 kinh nghiệm ăn uống của ông bà: Điều nào giữ, điều nào bỏ? | `giai-ma-7-kinh-nghiem-an-uong-cua-ong-ba-dieu-nao-giu-dieu-nao-bo` | `thuc-duong-hien-dai` | Chuẩn YMYL |
| **09** | Thực phẩm Câu số 3 nên tạm giảm khi cơ thể mệt mỏi: Áp dụng linh hoạt không cực đoan | `thuc-pham-cau-so-3-nen-tam-giam-khi-co-the-met-moi` | `thuc-duong-hien-dai` | Chuẩn YMYL |
| **10** | Thực phẩm Câu số 5 nên ưu tiên hằng ngày cho người bận rộn: Đi chợ 1 lần, nấu 15 phút | `thuc-pham-cau-so-5-nen-uu-tien-hang-ngay-cho-nguoi-ban-ron` | `thuc-duong-hien-dai` | Chuẩn YMYL |
| **11** | Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu & lưu ý an toàn khi ngâm gạo | `ky-thuat-nau-gao-lut-mem-deo-de-tieu-va-luu-y-khi-ngam-gao` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **12** | Cháo Nano gạo lứt nấu áp suất: Cách làm mịn nhừ & đối tượng phù hợp | `chao-nano-gao-lut-nau-ap-suat-cach-lam-va-doi-tuong-phu-hop` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **13** | Tảo xoắn Spirulina: Giá trị vi chất thực sự & cách dùng an toàn không nóng ruột | `tao-xoan-spirulina-gia-tri-vi-chat-va-cach-dung-an-toan` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **14** | Đậu tương lên men (Natto, Miso, Tamari): Vi sinh, Đông y & cảnh báo Vitamin K2 – Warfarin | `dau-tuong-len-men-natto-miso-tamari-vi-sinh-va-dong-y` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **15** | Trái cây nhiệt đới & người đường huyết cao, huyết áp cao: Ăn gì, lượng bao nhiêu, giờ nào? | `trai-cay-nhiet-doi-va-nguoi-duong-huyet-cao-huyet-ap-cao` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **16** | Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ): Giá trị & liều dùng hợp lý trong bữa cơm | `rau-gia-vi-vuon-nha-tia-to-gung-diep-ca-nghe-lieu-hop-ly` | `thuc-pham-quan-binh` | Chuẩn YMYL |
| **17** | Giấc ngủ Giờ Vàng 22:00–02:00: Đồng hồ sinh học Tây y gặp Giờ Tạng phủ Đông y | `giac-ngu-gio-vang-22h-02h-dong-ho-sinh-hoc-tay-y-gap-dong-y` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **18** | Quy tắc ăn tối cách giờ ngủ 4 tiếng: Vì sao giúp dạ dày êm & ngủ sâu hơn? | `quy-tac-an-toi-cach-gio-ngu-4-tieng-vi-sao-giup-da-day-em` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **19** | Hướng dẫn Hít thở cơ hoành 4 thì & 12 câu vè luyện thở dưỡng sinh | `huong-dan-hit-tho-co-hoanh-4-thi-va-12-cau-ve-luyen-tho` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **20** | Đi bộ 10.000 bước, phơi nắng sáng & tổng hợp Vitamin D3 tự nhiên an toàn | `di-bo-10000-buoc-phoi-nang-sang-va-tong-hop-vitamin-d3` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **21** | Thiền quán hơi thở 5 phút giữa giờ làm việc: Cắt chuỗi Cortisol thay ly cà phê chiều | `thien-quan-hoi-tho-5-phut-giua-gio-lam-viec` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **22** | Uống nước đúng cách: Đừng ép uống quá nhiều hay nhịn khát cực đoan | `uong-nuoc-dung-cach-dung-ep-uong-qua-nhieu-hay-nhin-khat` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **23** | Lộ trình 7 ngày xây dựng nếp sống "Ăn lành – Ngủ đủ – Tập đều – Sống vui" | `lo-trinh-7-ngay-xay-dung-nep-song-an-lanh-ngu-du-tap-deu-song-vui` | `loi-song-sinh-hoc` | Chuẩn YMYL |
| **24** | Rối loạn giấc ngủ & tỉnh giấc lúc 1–3h sáng: Đừng vội quy cho bệnh gan hay lạm dụng thuốc ngủ | `roi-loan-giac-ngu-va-tinh-giac-luc-1-3h-sang` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **25** | Mỡ máu cao & gan nhiễm mỡ ở người trẻ: Vì sao người gầy ít ăn mỡ vẫn dính? | `mo-mau-cao-va-gan-nhiem-mo-o-nguoi-tre` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **26** | Tiêu hóa kém, đầy hơi, trào ngược dạ dày: Vì sao uống thuốc đỡ 2 tuần rồi lại tái phát? | `tieu-hoa-kem-day-hoi-trao-nguoc-da-day` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **27** | Huyết áp dao động theo mùa lạnh: Lá chắn kép từ thuốc đều đặn, giữ ấm và quy trình 3 phút thức dậy | `huyet-ap-dao-dong-theo-mua-lanh` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **28** | Đường huyết cận ngưỡng tiểu đường (Tiền tiểu đường): Cửa sổ vàng đảo ngược bằng thứ tự ăn & đi bộ 15 phút | `duong-huyet-can-nguong-tieu-duong` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **29** | Đau mỏi xương khớp ở người trung niên: Vì sao cố chạy bộ càng sưng, còn nằm im càng yếu? | `dau-moi-xuong-khop-o-nguoi-trung-nien` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **30** | Phục hồi thể lực sau ốm hoặc căng thẳng kéo dài: Lộ trình 3 pha tránh bẫy 'tẩm bổ quá đà' & kiệt sức tái phát | `phuc-hoi-the-luc-sau-om-hoac-cang-thang-keo-dai` | `benh-ly-tham-khao` | Chuẩn YMYL |
| **31** | Trợ phương thảo dược là gì? Phân biệt rạch ròi Thực phẩm, TPCN và Thuốc điều trị để không mất tiền oan | `tro-phuong-thao-duoc-la-gi-phan-biet-tpcn-va-thuoc-dieu-tri` | `duoc-thao-uc` | Chuẩn YMYL |
| **32** | Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA: Phân biệt AUST L, AUST R và hàm lượng chiết xuất | `cach-doc-nhan-thanh-phan-duoc-thao-uc-chuan-tga` | `duoc-thao-uc` | Chuẩn YMYL |
| **33** | Nguyên tắc phối hợp đa thảo dược (Đông y) trong viên nang chuẩn hóa: Lý luận Quân–Thần–Tá–Sứ gặp kiểm định WHO | `nguyen-tac-phoi-hop-da-thao-duoc-dong-y-trong-vien-nang-chuan-hoa` | `duoc-thao-uc` | Chuẩn YMYL |
| **34** | 5 nhóm người BẮT BUỘC hỏi ý kiến bác sĩ trước khi dùng dược thảo (Đặc biệt 2 tuần trước phẫu thuật) | `5-nhom-nguoi-can-hoi-y-kien-bac-si-truoc-khi-dung-duoc-thao` | `duoc-thao-uc` | Chuẩn YMYL |
| **35** | Cảnh báo an toàn về Hạt mơ đắng Úc (Apricot Kernel) & Amygdalin | `canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin` | `duoc-thao-uc` | 🔒 Khóa 100% CTA |
| **36** | Canh dưỡng sinh rau củ truyền thống: Cách nấu chuẩn & lưu ý người bệnh thận | `canh-duong-sinh-rau-cu-truyen-thong-cach-nau-chuan-va-luu-y-benh-than` | `thuc-pham-quan-binh` | Chuẩn YMYL |
