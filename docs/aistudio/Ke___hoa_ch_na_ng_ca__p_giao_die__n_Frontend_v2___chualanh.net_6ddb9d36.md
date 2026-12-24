# KẾ HOẠCH NÂNG CẤP GIAO DIỆN FRONTEND v2 — CHUALANH.NET

**Cơ sở đối chiếu:** `README_chualanh.md` + mã nguồn thực tế `chualanh_net-main.zip` (React 19 + Vite 8 + TypeScript + Tailwind v4 + Cloudflare Worker / Express dual-runtime)  
**Định hướng thẩm mỹ:** **Morning Dew & Botanical Sanctuary** — Tinh tế • Tĩnh tại • Chuẩn tạp chí sống chậm quốc tế (Organic Editorial Minimalism), đạt độ tương phản WCAG AA trên cả chế độ Sáng lẫn Đêm ấm.

---

## 1. 7 RÀNG BUỘC KỸ THUẬT BẤT BIẾN (PHẢI GIỮ NGUYÊN 100%)

Trước khi chỉnh sửa bất kỳ dòng code nào, AI Studio **bắt buộc tuân thủ**:

1. **Hệ màu "Morning Dew & Botanical Sanctuary" (60–30–10):**
   - **Light Mode:** Nền `#F6F7F4`, bề mặt `#FCFDFB` / `#ECEFE9`, viền mảnh `#DCE2D7`, chữ chính `#1D241F`, chữ phụ `#536058`, điểm nhấn `#1E4D3B` (hover `#163B2D`), cảnh báo YMYL `#9A3434` trên nền `#FBF2F2`.
   - **Forest Night Mode** (`html[data-theme="sepia-night"]` và `html[data-theme="night"]`): Nền `#151A17`, card `#1B211D`, bề mặt phụ `#232B26`, chữ `#EAE5DA`, điểm nhấn sage-mint `#8BC4A4`.
2. **Quy ước bố cục & Mobile:**
   - **Cấm `border-l-4`** trên các khối callout (`.cl-story`, `.cl-counterpoint`, `.cl-experiment`, `.cl-redflag`) — chỉ dùng viền mảnh hairline `1px`.
   - **`LiveCircadianBanner.tsx` phải ở dạng in-flow (KHÔNG sticky)** để thanh cố định trên mobile không vượt quá 15% chiều cao viewport.
   - **`TopHeader`** giữ đúng 3 vùng gọn gàng: Wordmark (`chualanh.net`) — 5 liên kết 1 dòng (`Trang chủ`, `Thực phẩm`, `Dược thảo`, `Phác đồ`, `Trắc nghiệm`) — 1 nút `Tìm kiếm ⌘K`. Lối vào Admin nằm kín ở `SiteFooter` (`Cổng Biên tập viên`).
3. **Khóa cứng an toàn YMYL (`src/shared/ymyl.ts`):**
   - Dược thảo mức `high_toxicity_risk` (ví dụ *Hạt mơ đắng Úc*) **tuyệt đối không hiển thị giá hay nút `/go/`** (`resolveSafeHerbCtaSlug` trả về `null`, thay bằng `ToxicityAlertCard`).
   - Bài viết gắn cờ `health_sensitive = true` **bắt buộc hiển thị 2 banner miễn trừ YMYL** (đầu và cuối bài).
   - Giữ nguyên cấu trúc 10 khối Editorial v2.0 (`src/shared/articleAudit.ts`).
4. **AdSense & SEO Integrity:**
   - Giữ nguyên script AdSense (`ca-pub-3870700037968322`) trong `index.html`, file `public/ads.txt`, và **logic gỡ AdSense tự động bằng `HTMLRewriter`** trên các route `noindex` trong `src/worker.ts`.
5. **Zero-LLM Public Runtime:**
   - Không đưa LLM ra bất kỳ route công khai nào; `@google/genai` chỉ nằm trong Admin AI Studio / Cron.
6. **Cloudflare Bindings & Dual-Server Parity:**
   - Không đổi tên bindings (`ASSETS`, `DB`, `KV`, `R2`) trong `wrangler.jsonc`. Mọi thay đổi API phải cập nhật đồng bộ cả `src/worker.ts` lẫn `server.ts`.
7. **Quy tắc D1 SQL (áp dụng cho migration mới `0006+`):**
   - Không sửa đè các migration cũ `0001`–`0005`. Migration mới không dùng comment `--` và không dùng CTE (`WITH ... AS (...)`).

---

## 2. LỘ TRÌNH NÂNG CẤP THEO 4 GIAI ĐOẠN (XỬ LÝ TRIỆT ĐỂ CÁC LỖ HỔNG ĐÃ PHÁT HIỆN)

### Giai đoạn 1: Sửa FOUC, Đồng bộ Design Tokens & Tối ưu tài nguyên tĩnh

1. **Chống nháy sáng khi tải trang (`index.html`):**
   - Thêm inline script siêu nhẹ trong `<head>` đọc trước `localStorage.getItem('chualanh_reader_prefs_v1')` để gắn ngay `data-theme="sepia-night"` (nếu người dùng bật Đêm ấm) trước khi React hydrate.
   - Đổi màu nền khởi tạo của `<body>` từ `#F8F6F1` sang `#F6F7F4` (và `#151A17` khi ở chế độ Đêm).
2. **Dọn CSS `!important` & Giữ khung quảng cáo chống CLS (`src/index.css`):**
   - Chuẩn hóa toàn bộ màu sắc về biến CSS (`--bg-canvas`, `--bg-card`, `--bg-soft`, `--border-hairline`, `--ink-primary`, `--ink-muted`, `--accent-pine`, `--accent-danger`) để giảm dần các rule `!important` đè từng mã hex cứng của Tailwind.
   - Thêm CSS giữ chiều cao tối thiểu (`min-height`) cho `ins.adsbygoogle` để tránh giật bố cục (CLS) khi AdSense chèn quảng cáo.
   - Bổ sung transition mượt kiểu hơi thở (`cubic-bezier(0.22, 1, 0.36, 1)`) và đảm bảo `prefers-reduced-motion` cho mọi chuyển động.
3. **Đồng bộ bảng màu Morning Dew trên toàn bộ file còn lệch:**
   - Cập nhật mã màu cũ (`#F8F6F1`, `#1B4332`, `#1A4731`, `#1C1B18`, `#57534A`, `#E2DDD2`) sang bảng màu Morning Dew trong:
     - `index.html`, `public/manifest.webmanifest`, `public/icon.svg`
     - `src/web/components/ImageLightbox.tsx`
     - `src/web/components/PwaControls.tsx`
     - `src/web/components/MediaPickerModal.tsx`
     - `src/web/pages/EmbedPages.tsx`
4. **Bảo mật tài liệu nội bộ & Tối ưu ảnh LCP:**
   - **Di chuyển `public/assets/aistudio/`** ra khỏi thư mục `public/` (ví dụ sang `docs/aistudio/`) để Vite không copy 248 KB tài liệu `.md`/`.sql` nội bộ vào `dist/` công khai.
   - Nén/chuyển đổi 7 ảnh JPG trong `src/assets/images/` (hiện ~6,05 MB tổng cộng, 700–1.037 KB/ảnh) sang **WebP/AVIF** tối ưu (`< 200 KB/ảnh`) để cải thiện LCP trên di động.

---

### Giai đoạn 2: Biểu đồ SVG thích nghi Đêm ấm & Trải nghiệm Đọc Chuyên Sâu

1. **Dark Mode cho 36 biểu đồ SVG (`src/web/shared/diagrams/canonicalDiagrams.ts` + `src/index.css`):**
   - Thay thế các mã màu nền/nét gắn cứng (`#1A4731`, `#1C1B18`, `#57534A`, `#FFFFFF`, `#FAF8F5`) bằng **biến CSS** (có fallback màu sáng) hoặc viết rule CSS scoped trong `html[data-theme="sepia-night"] .cl-diagram svg` / `html[data-theme="night"] .cl-diagram svg` để biểu đồ không bị chói trắng khi đọc đêm.
2. **Nâng cấp `src/web/pages/ArticleDetailPage.tsx`:**
   - Đảm bảo `Reading Progress Bar` mảnh `2px` màu `--accent-pine` chạy mượt bám sát đỉnh viewport.
   - Hoàn thiện độ thoáng văn bản (`line-height: 1.85`, `max-width: 68ch`), `Auto-TOC` tinh gọn, `abbr.gl` Tap-to-Define glossary dạng bottom-sheet dịu mắt trên mobile.
   - Giữ nguyên dual `YmylDisclaimerBanner` khi `article.health_sensitive === true` và cấu trúc 10 khối Editorial v2.0.

---

### Giai đoạn 3: Vá đứt luồng điều hướng & SEO nội bộ

Hiện tại 3 trang danh sách chưa truyền/nhận `onNavigate` để bấm sâu vào trang chi tiết:

1. **`src/App.tsx`** → Truyền `onNavigate` xuống `FoodsPage`, `HerbsPage`, `ProtocolsPage`.
2. **`src/web/pages/FoodsPage.tsx`** → Biến từng thẻ thực phẩm thành liên kết/nút điều hướng tới `/thuc-pham/:slug` (hỗ trợ cả click chuột lẫn truy cập bằng bàn phím).
3. **`src/web/pages/HerbsPage.tsx`** → Biến từng thẻ dược thảo thành liên kết điều hướng tới `/duoc-thao-uc/:slug` (giữ nguyên khóa cứng `ToxicityAlertCard` không có CTA thương mại/giá cho mức `high_toxicity_risk`).
4. **`src/web/pages/ProtocolsPage.tsx`** → Gắn liên kết từ thẻ phác đồ sang `/phac-do/:slug`, đồng thời giữ mượt thanh tiến độ 7 ngày từ `useHabitChecklist.ts`.

---

### Giai đoạn 4: Trau chuốt Thẩm mỹ Sanctuary (Trang chủ & Khối tương tác)

1. **`src/web/pages/HomePage.tsx`:**
   - **Hero:** Giữ tinh thần *Mist Sanctuary*, tối ưu phân cấp chữ `Playfair Display` (tiêu đề) + `Plus Jakarta Sans` (mô tả), khoảng thở rộng rãi; ảnh hero bo góc mềm tinh tế.
   - **`ThreePillarPathway.tsx`:** 3 thẻ tỷ lệ hài hòa với hiệu ứng hover nhẹ (`scale-[1.02]` compositor-only, an toàn `prefers-reduced-motion`).
   - **`BreathingSanctuaryCard.tsx`:** Giữ nhịp 4 pha (`4s hít → 2s giữ → 6s thở ra → 2s nghỉ`) chỉ dùng `transform`/`opacity` mượt mà.
2. **`src/web/components/LayoutChrome.tsx` & `LiveCircadianBanner.tsx`:**
   - Giữ nguyên 3 vùng header gọn gàng + `LiveCircadianBanner` in-flow không sticky.
   - Đồng bộ khoảng cách, border mảnh `#DCE2D7`, icon `lucide-react` nét mảnh `strokeWidth={1.5}`.
3. **Trang tin cậy YMYL (`TrustAndDetailPages.tsx`) & Trắc nghiệm (`QuizPage.tsx`):**
   - Nâng cấp bố cục thẻ từng bước trên `QuizPage.tsx` nhẹ nhàng, thanh tiến độ mảnh; thống nhất typography trên `/gioi-thieu`, `/quy-trinh-bien-tap`, `/mien-tru-trach-nhiem`.

---

## 3. CỔNG KIỂM THỬ BẮT BUỘC SAU MỖI GIAI ĐOẠN (VERIFICATION GATE)

Chạy đủ 4 lệnh này trước khi commit / bàn giao:

```bash
npm run lint                                 # tsc --noEmit (0 lỗi TypeScript)
npm run test                                 # 12 Vitest suites (41 tests PASS)
npx --yes tsx --test src/shared/core.test.ts # 6 pure domain unit tests PASS
npm run build                                # Vite production build -> dist/ thành công
```

**Checklist nghiệm thu thủ công:**
- [ ] Tải lại trang khi đang ở chế độ `Đêm ấm` **không bị chớp sáng (FOUC)**.
- [ ] Các biểu đồ SVG trong bài viết **dịu mắt, không chói trắng** khi bật `Đêm ấm`.
- [ ] Từ `/thuc-pham`, `/duoc-thao-uc`, `/phac-do` bấm vào từng thẻ **mở đúng trang chi tiết `/:slug`**.
- [ ] Không có `border-l-4` trên callout; `LiveCircadianBanner` không sticky trên mobile (`375px` / `390px`).
- [ ] Dược thảo `high_toxicity_risk` **không hiện giá / nút `/go/`**; bài `health_sensitive` hiện đủ **2 banner YMYL**.
- [ ] Thư mục `dist/assets/aistudio/` **không còn tồn tại** sau `npm run build`.

---

## 4. PROMPT GIAO VIỆC TRỰC TIẾP CHO AI STUDIO

> Copy nguyên đoạn dưới đây gửi kèm `README_chualanh.md` và `chualanh_ui_upgrade_plan.md` vào AI Studio:

```text
Bạn là Senior Frontend Architect & UI/UX Designer cho dự án chualanh.net.
Hãy thực hiện nâng cấp giao diện theo đúng `chualanh_ui_upgrade_plan.md` (phiên bản v2) và tuân thủ nghiêm ngặt `README_chualanh.md`.

7 quy tắc bất biến (KHÔNG ĐƯỢC VI PHẠM):
1. Giữ bảng màu "Morning Dew & Botanical Sanctuary": Light (#F6F7F4, #FCFDFB, #ECEFE9, #DCE2D7, #1D241F, #536058, #1E4D3B, #9A3434) và Night (#151A17, #1B211D, #232B26, #EAE5DA, #8BC4A4).
2. KHÔNG dùng `border-l-4` cho callout; giữ `LiveCircadianBanner` in-flow (KHÔNG sticky); giữ `TopHeader` 3 vùng và link Admin trong `SiteFooter`.
3. Giữ nguyên khóa cứng YMYL (`high_toxicity_risk` không hiện giá/CTA `/go/`, bài `health_sensitive` có đủ 2 banner YMYL, cấu trúc 10 khối Audit v2.0).
4. Giữ nguyên AdSense trong `index.html`, `public/ads.txt` và logic `HTMLRewriter` gỡ AdSense trong `src/worker.ts`.
5. Không đưa LLM ra route công khai; giữ nguyên bindings Cloudflare (`ASSETS`, `DB`, `KV`, `R2`).
6. Nếu có thay đổi API thì cập nhật đồng bộ cả `src/worker.ts` lẫn `server.ts`.
7. Không sửa đè migrations `0001`–`0005`.

Thứ tự ưu tiên thực hiện:
- Pha 1: Thêm script chống FOUC dark mode vào `index.html`; dọn `!important` dư thừa trong `src/index.css` và thêm min-height giữ khung `ins.adsbygoogle`; đồng bộ màu Morning Dew cho `manifest.webmanifest`, `icon.svg`, `ImageLightbox.tsx`, `PwaControls.tsx`, `MediaPickerModal.tsx`, `EmbedPages.tsx`; dời `public/assets/aistudio/` ra khỏi `public/` (sang `docs/aistudio/`).
- Pha 2: Làm cho 36 biểu đồ SVG trong `canonicalDiagrams.ts` thích nghi tốt với Night Mode (thay hex cứng bằng CSS variables hoặc scoped dark-mode CSS).
- Pha 3: Truyền `onNavigate` từ `src/App.tsx` xuống `FoodsPage.tsx`, `HerbsPage.tsx`, `ProtocolsPage.tsx` và gắn liên kết điều hướng từ thẻ danh sách sang trang chi tiết `/:slug`.
- Pha 4: Tinh chỉnh spacing, typography, hover mượt (compositor-only, safe `prefers-reduced-motion`) cho `HomePage.tsx`, `ArticleDetailPage.tsx`, `QuizPage.tsx`.

Sau khi hoàn thành, hãy chạy và báo cáo kết quả 4 lệnh verification gate:
`npm run lint && npm run test && npx --yes tsx --test src/shared/core.test.ts && npm run build`.
```