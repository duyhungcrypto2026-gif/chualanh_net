# KẾ HOẠCH NÂNG CẤP TOÀN DIỆN FRONTEND v3 — CHUALANH.NET
**Phạm vi:** Giao diện "Morning Dew & Botanical Sanctuary" • Hệ thống Watermark độc bản • Bộ ảnh chống trùng lặp • Nâng cấp UX & Lòng tin (E-E-A-T / YMYL)
**Cơ sở đối chiếu:** `README_chualanh.md` + `chualanh_net-main.zip` + bộ ảnh WebP đã nén `chualanh_webp_images_v1.zip` (716,4 KB desktop + 227,8 KB mobile)

---

## 1. 7 RÀNG BUỘC KỸ THUẬT BẤT BIẾN (KHÔNG ĐƯỢC VI PHẠM)

1. **Hệ màu "Morning Dew & Botanical Sanctuary" (60–30–10):**
   - **Light Mode:** Nền `#F6F7F4`, bề mặt `#FCFDFB` / `#ECEFE9`, viền mảnh `#DCE2D7`, chữ chính `#1D241F`, chữ phụ `#536058`, nhấn `#1E4D3B` (hover `#163B2D`), cảnh báo YMYL `#9A3434` trên `#FBF2F2`.
   - **Forest Night Mode** (`html[data-theme="sepia-night"]` & `html[data-theme="night"]`): Nền `#151A17`, card `#1B211D`, bề mặt phụ `#232B26`, chữ `#EAE5DA`, nhấn sage-mint `#8BC4A4`.
2. **Quy ước bố cục & Mobile:**
   - **Cấm `border-l-4`** trên callout (`.cl-story`, `.cl-counterpoint`, `.cl-experiment`, `.cl-redflag`) — chỉ dùng viền mảnh hairline `1px`.
   - **`LiveCircadianBanner.tsx` phải in-flow (KHÔNG sticky)** để thanh cố định trên mobile ≤ 15% viewport.
   - **`TopHeader`** đúng 3 vùng: Wordmark (`chualanh.net`) — 5 liên kết 1 dòng (`Trang chủ`, `Thực phẩm`, `Dược thảo`, `Phác đồ`, `Trắc nghiệm`) — 1 nút `Tìm kiếm ⌘K`. Lối vào Admin nằm kín ở `SiteFooter`.
3. **Khóa cứng an toàn YMYL (`src/shared/ymyl.ts`):**
   - Dược thảo `high_toxicity_risk` **tuyệt đối không hiện giá / CTA `/go/`** (`resolveSafeHerbCtaSlug` trả về `null`, thay bằng `ToxicityAlertCard`).
   - Bài viết `health_sensitive = true` **bắt buộc hiển thị 2 banner YMYL** (đầu & cuối bài).
   - Giữ nguyên 10 khối Editorial v2.0 (`src/shared/articleAudit.ts`).
4. **AdSense & SEO Integrity:** Giữ nguyên script AdSense trong `index.html`, `public/ads.txt`, và logic `HTMLRewriter` gỡ AdSense trên route `noindex` trong `src/worker.ts`.
5. **Zero-LLM Public Runtime:** Không gọi LLM ở các route công khai; `@google/genai` chỉ nằm trong Admin AI Studio / Cron.
6. **Cloudflare Bindings & Dual-Server Parity:** Giữ nguyên bindings (`ASSETS`, `DB`, `KV`, `R2`) trong `wrangler.jsonc`. Đổi API phải cập nhật đồng bộ cả `src/worker.ts` và `server.ts`.
7. **Quy tắc D1 SQL (cho migration mới `0006+`):** Không sửa đè `0001`–`0005`. Không dùng comment `--` và không dùng CTE (`WITH ... AS (...)`).

---

## 2. HỆ THỐNG WATERMARK ĐẶC TRƯNG RIÊNG CHO CHUALANH.NET

Mục tiêu: **Tinh tế như dấu ấn tạp chí Kinfolk/Cereal**, không che chủ thể, không gây rối mắt, đồng thời bảo vệ bản quyền hình ảnh biên tập.

### 2.1. Thiết kế dấu ấn "Botanical Seal"
- **Hình thái:** Một huy hiệu mảnh kết hợp biểu tượng **chiếc lá/giọt sương** từ `public/icon.svg` + dòng chữ `chualanh.net` bằng font `Playfair Display` (nghiêng nhẹ hoặc chữ in hoa tracking rộng `+0.18em`).
- **Tỷ lệ & Vị trí:** Đặt ở **góc dưới bên phải**, cách mép ảnh `12px–16px` (mobile) / `16px–20px` (desktop), kích thước nhỏ gọn `≤ 8%` chiều rộng ảnh.
- **Sắc độ:** Trắng ngà `#FCFDFB` độ mờ `55%–70%` kèm `text-shadow` / `drop-shadow` rất mảnh (`0 1px 4px rgba(21,26,23,0.35)`) để đọc rõ trên cả nền sáng (gạo, vải linen) lẫn nền tối (gỗ, lá xanh đậm).

### 2.2. Triển khai kép (Hiển thị Web + Đóng dấu file gốc)
1. **Lớp Watermark động trên giao diện (`src/web/components/CoreEditorialBlocks.tsx`):**
   - Nâng cấp component `EditorialImage` để nhận thêm prop tùy chọn `watermarked?: boolean` (mặc định `true` cho ảnh biên tập/cover, `false` cho icon nhỏ/ảnh thumbnail `< 120px`).
   - Phủ một lớp `pointer-events-none select-none` chứa SVG/text watermark ở góc dưới phải ảnh, tự động ẩn khi mở bản in (`@media print`).
2. **Đóng dấu cứng khi nén/upload ảnh lên R2 (`scripts/compress-src-assets.mjs` & `src/modules/media-r2/`):**
   - Tích hợp bước **composite SVG watermark** bằng `sharp` ngay trong script `scripts/compress-src-assets.mjs` (thêm cờ `--watermark`) để file WebP tải về hoặc chia sẻ lên mạng xã hội vẫn mang dấu ấn `chualanh.net`.
   - **Lưu ý SEO:** Với ảnh dùng làm `og:image`, vẫn giữ watermark ở góc dưới phải tinh tế, tránh đặt ở giữa ảnh để không làm xấu thumbnail khi chia sẻ Facebook/Zalo.

---

## 3. CHIẾN LƯỢC THIẾT KẾ & BỔ SUNG BỘ ẢNH ĐỘC BẢN (CHỐNG TRÙNG LẶP)

### 3.1. Bộ quy tắc Art Direction thống nhất ("Chữ ký thị giác")
Để mọi ảnh trên `chualanh.net` nhìn vào là nhận ra ngay không bị rời rạc như ảnh stock:
- **Ánh sáng:** Ánh sáng tự nhiên ban mai xuyên nhẹ qua rèm linen (directional soft morning light), bóng đổ mềm, không dùng đèn flash gắt.
- **Bảng màu đạo cụ:** Đồng điệu tuyệt đối với palette web — gốm men tro/ngà, gỗ sồi hoặc óc chó mộc, vải linen màu cát/rêu nhạt, đá tự nhiên, lá khuynh diệp / sả / gạo lứt.
- **Góc chụp:** Kết hợp luân phiên 3 góc: *Flat-lay 90°* (bảng so sánh nguyên liệu), *45° Editorial* (bàn ăn thực dưỡng), và *Macro close-up* (hạt ngũ cốc, lá thảo mộc, tách trà bốc khói).
- **Kỹ thuật:** Xuất bản **WebP `1200w` (`q=78`)** cho desktop và **`640w` (`q=74`)** cho mobile (`<picture>`/`srcSet`), bắt buộc chạy kiểm tra **SHA-256 deduplication** sẵn có trong `media-r2` để không bao giờ lưu trùng 2 ảnh giống nhau.

### 3.2. Danh sách ảnh độc bản cần bổ sung (Chống lặp với 7 ảnh hiện có)
Hiện tại dự án đã có 7 ảnh WebP nền tảng (`cover_01` đến `cover_03`, `foods_whole_grains`, `herbs_australian_botanical`, `hero_macrobiotic_table`, `protocol_morning_breath`). Để không dùng đi dùng lại 1 ảnh cho nhiều bài viết/chuyên mục, cần tạo bổ sung **8 ảnh độc bản mới** theo tỷ lệ `16:10` hoặc `16:9`:

| Mã ảnh đề xuất | Chuyên mục / Vị trí dùng | Mô tả chủ thể độc bản (Prompt gợi ý) |
| :--- | :--- | :--- |
| `food_fermented_miso.webp` | Thực phẩm — Nhóm lên men | Chén súp miso nóng, hũ mơ muối umeboshi và rong biển wakame trên khay gỗ mộc, ánh sáng sương mai |
| `food_root_vegetables.webp` | Thực phẩm — Âm dương Câu 5 | Củ sen, ngưu bàng, bí đỏ và cà rốt hữu cơ cắt lát nghệ thuật trên mặt đá xám nhạt, giọt nước đọng |
| `herb_eucalyptus_tea.webp` | Dược thảo Úc — Nhóm an toàn | Nhánh khuynh diệp Úc tươi cạnh ấm trà thủy tinh màu hổ phách trên nền vải linen xanh rêu |
| `herb_caution_macro.webp` | Dược thảo Úc — Cảnh báo khoa học | Ảnh chụp macro tối giản hạt mơ khô trong chén gốm xám, bố cục tĩnh lặng mang tính tư liệu giáo dục |
| `protocol_circadian_sun.webp` | Phác đồ — Nhịp sinh học sáng | Bàn tay cầm tách nước ấm đón tia nắng sớm bên cửa sổ gỗ, không gian tĩnh tại tối giản |
| `protocol_sleep_sanctuary.webp` | Phác đồ — Giấc ngủ sâu | Góc phòng ngủ thiền định buổi tối với đèn vàng ấm dịu, trà hoa cúc, cuốn sổ tay giấy mộc |
| `quiz_yin_yang_balance.webp` | Trang Trắc nghiệm 30s | Cân bằng thị giác giữa hai chén thực phẩm (ngũ cốc ấm vs rau lá xanh tươi) nhìn từ trên xuống |
| `trust_editorial_desk.webp` | Trang Giới thiệu / Quy trình biên tập | Bàn nghiên cứu gồm sách dinh dưỡng mở sẵn, bút máy, lá thảo mộc khô ép trên giấy, tách trà xanh |

---

## 4. ĐỀ XUẤT NÂNG CẤP TRẢI NGHIỆM NGƯỜI DÙNG (UX) & TĂNG LÒNG TIN (TRUST / YMYL)

### 4.1. Nhóm nâng cấp Lòng tin & Minh bạch chuyên môn (E-E-A-T)
1. **Thẻ "Hồ sơ kiểm duyệt biên tập" cuối đầu bài (`ArticleDetailPage.tsx`):**
   - Hiển thị gọn 1 dòng dưới tiêu đề: *Biên soạn: Ban Biên Tập chualanh.net • Ngày cập nhật • Số tài liệu tham khảo (Knowledge Units)* kèm liên kết bấm sang `/quy-trinh-bien-tap`.
2. **Chỉ số "Mức độ bằng chứng" (Evidence Badge) trực quan:**
   - Gắn nhãn phân tầng tinh tế cho từng dược thảo / thực phẩm: *Truyền thống lâu đời*, *Nghiên cứu tiền lâm sàng*, *Cần thận trọng / Nguy cơ độc tính* (thay vì nói chung chung).
3. **Nút "Sao chép trích dẫn nguồn" & "Lưu bài đọc offline":**
   - Cho phép người dùng hoặc chuyên gia khác sao chép nhanh nguồn bài viết (kèm URL chuẩn `chualanh.net`), nâng tầm uy tín học thuật.
4. **Khu vực "Chúng tôi KHÔNG làm gì" (Trust Promise) ở Footer / Trang Giới thiệu:**
   - Nêu rõ 3 cam kết ngắn gọn: *Không bán thuốc thần kỳ • Không nhận quảng cáo dược thảo độc hại • Dữ liệu thói quen của bạn chỉ lưu tại máy bạn (`localStorage`).*

### 4.2. Nhóm nâng cấp Trải nghiệm đọc & Giữ chân người dùng (UX)
1. **Hỗ trợ ảnh đáp ứng `<picture>` + `srcSet` (`1200w` / `640w`):**
   - Tận dụng bộ ảnh `mobile-640w/` trong `chualanh_webp_images_v1.zip` để thiết bị di động tải nhanh gấp 3 lần, giảm LCP dưới `2.0s`.
2. **Chống giật bố cục (CLS = 0) & Chống nháy sáng (FOUC):**
   - Inline script trong `<head>` của `index.html` đọc `chualanh_reader_prefs_v1` gắn `data-theme="sepia-night"` trước khi React hydrate.
   - Đặt `min-height` giữ chỗ cho `ins.adsbygoogle` và `aspect-ratio` cố định cho mọi ảnh bìa.
3. **Thước đo "Hơi thở & Dấu trang" nhẹ nhàng:**
   - Trong `ArticleDetailPage.tsx`, thêm nút lưu bài (`Bookmark`) ngay trên thanh đọc nổi siêu mảnh ở mobile để người dùng dễ quay lại đọc tiếp.
4. **Gợi ý bài viết tiếp theo theo 3 Trụ cột (Thay vì ngẫu nhiên):**
   - Cuối mỗi bài viết, hiển thị đúng 3 gợi ý theo hành trình chữa lành: *1 Thực phẩm nên ăn • 1 Dược thảo an toàn • 1 Thói quen 7 ngày liên quan*.

---

## 5. LỘ TRÌNH THỰC HIỆN THEO 4 GIAI ĐOẠN (CHO AI STUDIO)

### Pha 1: Nền tảng sạch, Chống FOUC, Ảnh WebP & Bảo mật tài liệu
- Di chuyển `public/assets/aistudio/` ra khỏi `public/` (sang `docs/aistudio/`) để không lọt tài liệu nội bộ ra `dist/`.
- Chèn bộ 7 ảnh WebP (`src/assets/images/*.webp`) + `migrations/0006_webp_editorial_images.sql` từ `chualanh_webp_images_v1.zip`, xóa 7 file `.jpg` cũ và đổi tham chiếu `.jpg` → `.webp` tại 5 file `.ts` (`seedData.ts`, `batch1Articles01to03.ts`, `server.ts`, `pipeline.ts`, `generators.ts`).
- Thêm inline script chống FOUC dark mode trong `index.html`; dọn `!important` dư thừa trong `src/index.css`; thêm `min-height` giữ khung `ins.adsbygoogle`.
- Đồng bộ mã màu Morning Dew trên `manifest.webmanifest`, `icon.svg`, `ImageLightbox.tsx`, `PwaControls.tsx`, `MediaPickerModal.tsx`, `EmbedPages.tsx`.

### Pha 2: Watermark độc bản & Dark Mode cho 36 Biểu đồ SVG
- Nâng cấp `EditorialImage` (`CoreEditorialBlocks.tsx`) thêm lớp Watermark "Botanical Seal" `chualanh.net` góc dưới phải (tinh tế, `pointer-events-none`, ẩn khi in).
- Cập nhật `src/web/shared/diagrams/canonicalDiagrams.ts` + `src/index.css` để toàn bộ 36 biểu đồ SVG thích nghi mượt với chế độ Đêm ấm (`#151A17` / `#8BC4A4`), không chói trắng.

### Pha 3: Vá đứt luồng điều hướng & Hoàn thiện Trust Blocks
- Truyền `onNavigate` từ `src/App.tsx` xuống `FoodsPage.tsx`, `HerbsPage.tsx`, `ProtocolsPage.tsx` và gắn liên kết điều hướng từ thẻ danh sách vào trang chi tiết `/:slug`.
- Thêm dòng **Hồ sơ kiểm duyệt biên tập**, **Evidence Badge** và **3 cam kết minh bạch** vào `ArticleDetailPage.tsx` / `HerbsPage.tsx` / `SiteFooter`.

### Pha 4: Tinh chỉnh Sanctuary & Kiểm thử Gate
- Nâng cấp khoảng thở, typography, chuyển động compositor-only (`prefers-reduced-motion` safe) cho `HomePage.tsx`, `QuizPage.tsx`, `BreathingSanctuaryCard.tsx`.
- Chạy bắt buộc 4 lệnh kiểm thử trước khi commit:
```bash
npm run lint
npm run test
npx --yes tsx --test src/shared/core.test.ts
npm run build
```

---

## 6. PROMPT GIAO VIỆC TRỰC TIẾP CHO AI STUDIO

> Copy nguyên đoạn dưới đây gửi kèm `README_chualanh.md` và `chualanh_ui_upgrade_plan.md`:

```text
Bạn là Senior Frontend Architect & Art Director cho dự án chualanh.net.
Hãy thực hiện nâng cấp theo `chualanh_ui_upgrade_plan.md` (v3) và tuân thủ nghiêm ngặt `README_chualanh.md`.

7 quy tắc bất biến:
1. Giữ bảng màu "Morning Dew & Botanical Sanctuary": Light (#F6F7F4, #FCFDFB, #ECEFE9, #DCE2D7, #1D241F, #536058, #1E4D3B, #9A3434) và Night (#151A17, #1B211D, #232B26, #EAE5DA, #8BC4A4).
2. Cấm `border-l-4` cho callout; giữ `LiveCircadianBanner` in-flow (KHÔNG sticky); giữ `TopHeader` 3 vùng và link Admin trong `SiteFooter`.
3. Giữ nguyên khóa cứng YMYL (`high_toxicity_risk` không hiện giá/CTA `/go/`, bài `health_sensitive` có đủ 2 banner YMYL, cấu trúc 10 khối Audit v2.0).
4. Giữ nguyên AdSense trong `index.html`, `public/ads.txt` và logic `HTMLRewriter` gỡ AdSense trong `src/worker.ts`.
5. Zero-LLM ở route công khai; giữ nguyên bindings Cloudflare (`ASSETS`, `DB`, `KV`, `R2`).
6. Đổi API phải cập nhật đồng bộ cả `src/worker.ts` lẫn `server.ts`.
7. Không sửa đè migrations `0001`–`0005`.

Hạng mục cần triển khai:
- Pha 1: Dời `public/assets/aistudio/` sang `docs/aistudio/`; đổi 5 file `.ts` từ `.jpg` sang `.webp`; thêm script chống FOUC dark mode vào `index.html`; dọn `!important` dư thừa trong `src/index.css` + thêm min-height cho `ins.adsbygoogle`; đồng bộ màu Morning Dew trên các file còn lệch.
- Pha 2: Thêm Watermark "Botanical Seal" tinh tế (góc dưới phải, `pointer-events-none`, ẩn khi print) vào `EditorialImage` trong `CoreEditorialBlocks.tsx`; làm 36 biểu đồ SVG trong `canonicalDiagrams.ts` dịu mắt ở chế độ Night Mode.
- Pha 3: Truyền `onNavigate` từ `src/App.tsx` xuống `FoodsPage.tsx`, `HerbsPage.tsx`, `ProtocolsPage.tsx` để bấm thẻ sang `/:slug`; thêm dòng Hồ sơ kiểm duyệt biên tập + Evidence Badge + Trust Promise để tăng lòng tin YMYL.
- Pha 4: Tinh chỉnh spacing, typography và hover mượt (compositor-only, `prefers-reduced-motion` safe).

Sau khi xong, chạy và báo cáo kết quả:
`npm run lint && npm run test && npx --yes tsx --test src/shared/core.test.ts && npm run build`.
```