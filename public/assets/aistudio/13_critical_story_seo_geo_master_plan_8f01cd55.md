# Kế Hoạch Chi Tiết Nâng Cấp Nội Dung Phản Biện Đa Chiều, Kể Chuyện, Thể Nghiệm & Chuẩn SEO/GEO Cho 36 Bài Viết (`chualanh.net`)

> **Mục tiêu tài liệu:** Nâng chuẩn toàn bộ 36 bài viết của **chualanh.net** lên cấp độ **tạp chí sức khỏe chuyên sâu, giàu tính thuyết phục** — kết hợp **tư duy phản biện đa chiều, dẫn chứng 3 lớp không bịa nguồn, câu chuyện đời thực an toàn YMYL, thể nghiệm tự kiểm chứng 3–7 ngày, tối ưu kép SEO + GEO** — đồng bộ trực tiếp với hạ tầng **Cloudflare Free** (`chualanh-db`, `chualanh-r2`, `KV`) và lộ trình **7 Bước (5–6 bài/bước)** trong `12_CLOUDFLARE_STANDARDIZATION_AND_DEEP_BATCH_PLAN.md`.

## PHẦN 1: QUYẾT ĐỊNH TỰ KHAI THÔNG CHUẨN BIÊN TẬP & KỸ THUẬT

Để thống nhất toàn bộ 36 bài viết không bị lệch giọng văn hay trượt chuẩn YMYL khi triển khai qua Google AI Studio, kế hoạch này chốt 3 nguyên tắc nền tảng sau:

1. **Chuẩn Câu chuyện & Thể nghiệm (Thuyết phục + An toàn YMYL 100%):**
   - Áp dụng bộ đôi **Tình huống điển hình ẩn danh (Composite Case Study)** phản ánh sát nhịp sống người Việt + **Nhật ký thể nghiệm tự kiểm chứng 3–7 ngày** (đo bằng cảm nhận thực tế: độ êm bụng sau ăn 2 tiếng, tốc độ vào giấc, mức tỉnh táo lúc 6h sáng, độ ấm tay chân).
   - Kết hợp thêm góc **Quan sát thực tế từ Ban Biên Tập chualanh.net** về các sai lầm lặp đi lặp lại của người mới bắt đầu. Tuyệt đối không bịa lời chứng thực kiểu *"Cô A uống X khỏi hẳn bệnh Y"*.
2. **Chuẩn Dẫn chứng 3 Lớp (Zero-Hallucination — Cấm AI bịa nghiên cứu):**
   - **Lớp 1 — Cơ chế sinh học & đồng thuận y khoa chuẩn:** Giải thích rõ cơ chế (Melatonin–Cortisol, tải lượng đường huyết GL, trục ruột–não, khung khuyến nghị phổ quát của WHO/Bộ Y tế/TGA Úc).
   - **Lớp 2 — Logic Đông y & thực hành bếp Việt:** Đối chiếu giờ Tạng Phủ, tính hàn–nhiệt, cách dùng gia vị vườn nhà để người đọc tự kiểm nghiệm.
   - **Lớp 3 — Ví dụ định lượng đời thường:** So sánh bằng con số cụ thể (*1 chén cơm trắng vs. cơm lứt trộn đậu; ăn tối cách ngủ 1 tiếng vs. 4 tiếng; bảng ngưỡng Nên/Không nên/Dấu hiệu dừng*).
   - **Khóa chống bịa nguồn:** Cấm AI tự sáng tác tên tác giả, năm công bố hay con số % không có thật. Mọi nguồn tham khảo đưa vào `references_json` mặc định gắn `"verified": false` để biên tập viên duyệt tay trước khi hiển thị công khai.
3. **Phạm vi nâng cấp đồng bộ 3 tầng:**
   - Nâng khung bài viết từ 8 khối lên **10 khối thuyết phục (1.800–2.500 từ/bài)**.
   - Bổ sung 3 thẻ giao diện tạp chí (`cl-story`, `cl-counterpoint`, `cl-experiment`) tương thích Light Mode & Warm Night Mode.
   - Nâng cấp `src/worker/domain/articleAudit.ts` để tự động chặn bài viết cạn, văn sáo rỗng AI hoặc thiếu khối phản biện/thể nghiệm trước khi nạp D1.

## PHẦN 2: KIẾN TRÚC BÀI VIẾT THUYẾT PHỤC 10 KHỐI (SEO + GEO + PHẢN BIỆN)

Mọi bài viết từ Bài 01 đến Bài 36 bắt buộc triển khai đủ **10 khối tuần tự** dưới đây:

| STT | Khối nội dung | Độ dài mục tiêu | Vai trò thuyết phục, SEO & GEO |
| :--- | :--- | :--- | :--- |
| **1** | **Hook Kể Chuyện / Nghịch Lý Đời Thường** (`<aside class="cl-story">`) | 120–180 từ | Đánh trúng nỗi đau hoặc nghịch lý người Việt hay gặp; giữ chân người đọc ngay 10 giây đầu (tăng Dwell Time SEO). |
| **2** | **GEO Direct Answer Box** (`geo_direct_answer`) | 40–60 từ | 1 câu chốt trực diện theo công thức **Kết luận + Điều kiện + Ngoại lệ** để Google AI Overviews, ChatGPT, Perplexity trích dẫn nguyên khối. |
| **3** | **Góc Nhìn Tây Y, Cơ Chế Sinh Học & Hộp Cờ Đỏ (Red Flags)** | 250–350 từ | Dẫn chứng Lớp 1; giải thích cơ chế dễ hiểu và kẻ rõ ranh giới dấu hiệu cấp tính cần đi khám/cấp cứu ngay. |
| **4** | **Khối Phản Biện Đa Chiều — Steel-manning** (`<aside class="cl-counterpoint">`) | 250–350 từ | Đủ 4 nhịp: *(1) Vì sao nhiều người tin quan điểm cũ* → *(2) Điểm gãy theo Tây y* → *(3) Khoảng trống nếu bỏ qua Đông y/lối sống* → *(4) Điểm giao thoa thực dụng*. |
| **5** | **Đông Y, Thực Dưỡng Hiện Đại & Kinh Nghiệm Ông Bà Chọn Lọc** | 300–400 từ | Dẫn chứng Lớp 2; tách bạch kinh nghiệm dân gian có cơ sở sinh học vs. thói quen truyền miệng nên bỏ. |
| **6** | **Ví Dụ Thực Tế & Bảng Đối Chiếu Định Lượng** + `[diagram slug="..."]` | 300–400 từ | Dẫn chứng Lớp 3; tối thiểu 1 bảng `<thead>/<tbody>` (tự chuyển thành thẻ trên mobile) có ngưỡng quyết định *Nên / Không nên / Dấu hiệu dừng* + ví dụ *Trước → Sau*. |
| **7** | **Lộ Trình 3 Cột & Thể Nghiệm Tự Kiểm Chứng 3–7 Ngày** (`<aside class="cl-experiment">`) | 250–350 từ | Trình bày 3 cột (*Mâm cơm Câu 5 / Nhịp sinh học / Trợ phương tham khảo*), kèm 3–4 chỉ số đời thường tự quan sát và `MicroHabitSwapCard` 1 chạm vào Checklist 7 ngày. |
| **8** | **FAQ Chuẩn SEO/GEO (4–5 câu hỏi hội thoại)** (`faq_json`) | 220–300 từ | Trả lời trực diện 40–70 từ/câu cho các câu hỏi dài người dùng hay gõ vào Google và AI; tự động sinh Schema `FAQPage`. |
| **9** | **CTA Phễu Đại Dương Sâu An Toàn (`FunnelCtaBox`)** | 40–60 từ | Điều hướng mềm sang nhóm `mua-thuc-pham-cau-5`, `duoc-thao-uc` hoặc `hoitho.chualanh.net` (**riêng Bài 35 khóa cứng CTA**, thay bằng `ToxicityAlertCard`). |
| **10** | **Tuyên Bố An Toàn YMYL (`YmylDisclaimerBanner`) & `references_json`** | Chuẩn hệ thống | Khẳng định nội dung giáo dục sức khỏe của **Ban Biên Tập chualanh.net**, không thay thế chẩn đoán bác sĩ. |

### Bộ Quy Tắc Bắt Buộc Để Đạt Chuẩn SEO + GEO & "Không Mùi Văn AI"
- **Mở đầu mỗi `H2` bằng Claim 40–60 từ:** Không dẫn vòng vo. Đưa kết luận trọng tâm ngay câu đầu dưới mỗi `H2` để bộ máy AI dễ bóc tách trích dẫn.
- **Liên kết Thực thể (Entity Clarity) & Topic Cluster:** Trong mỗi bài, dùng nhất quán ít nhất **3–5 thuật ngữ** trong `glossary_terms` (tự động gạch chân chạm-để-xem) và **2–3 liên kết nội bộ** trỏ sang bài cùng trụ cột hoặc vệ tinh (`thucpham.chualanh.net`, `hoitho.chualanh.net`).
- **Danh sách cụm từ AI bị cấm tuyệt đối:** Cấm mở bài/kết bài bằng *"Trong cuộc sống hiện đại ngày nay..."*, *"Sức khỏe là vốn quý nhất của con người..."*, *"Không thể phủ nhận rằng..."*, *"Tóm lại..."*, *"Hy vọng bài viết trên đã mang lại..."*.
- **Nhịp văn học thuật gần gũi:** Đoạn văn ngắn **2–4 dòng** (dễ đọc trên màn hình điện thoại 375px), ưu tiên động từ mạnh, ví dụ cụ thể từ bữa cơm và sinh hoạt gia đình Việt.

## PHẦN 3: CHUẨN HÓA THẺ UI TẠP CHÍ & NÂNG CẤP `articleAudit.ts`

### 1. Quy chuẩn 3 khối HTML ngữ nghĩa trong `content_html` (0 KB JS thêm, chuẩn Cloudflare Free)
Kế thừa trực tiếp bộ biến CSS Zen-Botanical (`--cl-ink`, `--cl-leaf`, `--cl-cream`, `--cl-warn`) hỗ trợ cả **Light Mode** và **Warm Night Mode**:

```html
<!-- 1. Khối Câu chuyện / Tình huống thực tế -->
<aside class="cl-story" data-block="story">
  <p class="cl-block-label">Tình huống điển hình</p>
  <p>...</p>
</aside>

<!-- 2. Khối Phản biện đa chiều (Steel-manning) -->
<aside class="cl-counterpoint" data-block="counterpoint">
  <p class="cl-block-label">Góc nhìn trái chiều &amp; Điểm giao thoa</p>
  <ul>
    <li><strong>Vì sao nhiều người tin:</strong> ...</li>
    <li><strong>Phản biện từ Tây y:</strong> ...</li>
    <li><strong>Phản biện từ Đông y &amp; lối sống:</strong> ...</li>
    <li><strong>Điểm giao thoa thực dụng:</strong> ...</li>
  </ul>
</aside>

<!-- 3. Khối Thể nghiệm tự kiểm chứng 3–7 ngày -->
<aside class="cl-experiment" data-block="experiment">
  <p class="cl-block-label">Thể nghiệm 7 ngày &amp; Chỉ số tự quan sát</p>
  <p>...</p>
</aside>
```

### 2. Nâng cấp Bộ Kiểm Duyệt Tự Động (`src/worker/domain/articleAudit.ts`)
Bổ sung **5 luật kiểm toán mới** chạy tự động trước khi xuất bản hoặc nạp D1 (không tốn thêm lượt ghi KV):

| Mã luật | Mức độ | Điều kiện phát hiện | Hành động yêu cầu |
| :--- | :--- | :--- | :--- |
| `SHALLOW_WORD_COUNT` | **Blocker** | Tổng số từ thân bài `< 1.800` từ | Bổ sung phân tích cơ chế, ví dụ *Trước → Sau* và bảng đối chiếu. |
| `MISSING_COUNTERPOINT` | **Blocker** | Thiếu khối `data-block="counterpoint"` hoặc thiếu đủ 4 nhịp phản biện | Bổ sung đầy đủ khối Phản biện đa chiều. |
| `MISSING_STORY_OR_EXPERIMENT` | **Blocker** | Thiếu `data-block="story"` hoặc thiếu `data-block="experiment"` | Bổ sung Tình huống điển hình và Thể nghiệm 3–7 ngày. |
| `AI_CLICHE_OVERUSE` | **Warning/Blocker** | Chứa ≥ 2 cụm sáo rỗng AI bị cấm (*"trong cuộc sống hiện đại"*, *"không thể phủ nhận"*, *"vốn quý nhất"*, *"tóm lại"*) | Viết lại câu mở/kết bằng tình huống cụ thể và giọng tự nhiên. |
| `UNVERIFIED_CITATION_RISK` | **Blocker** | Xuất hiện cụm *"theo nghiên cứu năm 20xx của Đại học..."* nhưng không có mục tương ứng trong `references_json` | Chuyển sang giải thích cơ chế sinh học chuẩn hoặc khai báo rõ nguồn cần duyệt. |

## PHẦN 4: BẢN ĐỒ PHẢN BIỆN – CÂU CHUYỆN – THỂ NGHIỆM & PROMPT CHI TIẾT 7 BƯỚC (36 BÀI)

> **Nguyên tắc đồng bộ:** Giữ nguyên mã bài `01–36`, tên file migration `migrations/0004` → `migrations/0010`, 18 mã biểu đồ SVG và 72 mã ảnh WebP (`cover-01..36`, `inline-01..36`) từ `12_CLOUDFLARE_STANDARDIZATION_AND_DEEP_BATCH_PLAN.md` để không gây xung đột D1/R2.

### BƯỚC 1: 5 Bài Nền Tảng Triết Lý & Hệ Quy Chiếu 4 Góc Nhìn (Bài 01–05 — `migrations/0004_batch1_articles_01_05.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **01** | Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan? | Người trung niên ăn mỗi gạo lứt muối mè 3 tuần, sụt 4kg, hoa mắt tụt huyết áp rồi sợ luôn thực dưỡng. | *Trái chiều:* "Ăn số 7 mới thanh lọc triệt để" vs. "Thực dưỡng gây suy dinh dưỡng". *Giao thoa:* Ăn số 7 chỉ là chế độ ngắn hạn có kiểm soát; đời thường cần cân bằng ngũ cốc + rau củ + đạm lành. | Bảng 3 mô hình ăn (Số 7 cực đoan vs. Ăn công nghiệp vs. Thực dưỡng hiện đại); thể nghiệm 7 ngày đổi 1 bữa cơm trắng sang cơm lứt trộn đậu + rau + cá nhỏ, đo độ tỉnh táo buổi chiều. |
| **02** | Đông y, Tây y và Thực dưỡng: Khi nào cấp cứu, khi nào dưỡng bằng lối sống? | Gia đình chần chừ uống trà gừng khi người nhà đau thắt ngực trái lúc nửa đêm vì ngại đi viện. | *Trái chiều:* "Thuốc Tây chỉ chữa ngọn" vs. "Đông y/lối sống không có tác dụng". *Giao thoa:* Tây y cứu sinh trong cửa sổ vàng cấp tính; lối sống & Đông y xây nền phòng tái phát mạn tính. | Bảng phân luồng 2 cột Cấp tính (cửa sổ giờ vàng, Red Flags) vs. Mạn tính; thể nghiệm tự lập "Thẻ khẩn cấp gia đình" dán tủ lạnh + nhật ký lối sống 7 ngày. |
| **03** | Hiểu đúng Âm–Dương trong căn bếp Việt dưới góc nhìn dinh dưỡng học hiện đại | Người hay lạnh bụng, đi ngoài nhưng sáng nào cũng uống sinh tố rau sống + nước đá theo trào lưu detox. | *Trái chiều:* "Âm–Dương là khái niệm mơ hồ" vs. "Cứ lạnh là âm, nóng là dương máy móc". *Giao thoa:* Quy đổi Âm–Dương sang tác động sinh nhiệt, tải lượng đường huyết, tính lợi tiểu và phản ứng tiêu hóa. | Bảng phổ Âm–Dương 15 thực phẩm Việt quen thuộc kèm lý giải sinh học; thể nghiệm 5 ngày thêm lát gừng/tía tô vào món tính mát và ghi nhận độ ấm bụng. |
| **04** | 4 nguyên tắc Vấn lộ và 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng | Người đi khám tổng quát "chỉ số chưa bệnh" nhưng sáng nào cũng mệt rũ, nặng đầu, đại tiện lỏng. | *Trái chiều:* "Chỉ tin máy xét nghiệm" vs. "Chỉ tự cảm nhận bỏ qua xét nghiệm". *Giao thoa:* 6 dấu hiệu sinh lý buổi sáng là hệ thống cảnh báo sớm song hành với xét nghiệm định kỳ. | Bảng chấm điểm 6 dấu hiệu buổi sáng (giấc ngủ, vị miệng, đại tiện, tiểu tiện, nhiệt độ tay chân, năng lượng 9h sáng); thể nghiệm chấm điểm 7 sáng liên tiếp. |
| **05** | Vì sao tỷ lệ bữa ăn *Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên* dễ duy trì lâu dài? | Người làm văn phòng theo chế độ cắt sạch tinh bột 10 ngày rồi bỏ cuộc vì thèm ngọt mất kiểm soát vào 22h. | *Trái chiều:* "Cắt sạch carb mới giảm mỡ nhanh" vs. "Ăn nhiều cơm gây tăng cân". *Giao thoa:* Tinh bột nguyên cám giàu chất xơ giải phóng năng lượng chậm giúp ổn định đường huyết và no bền. | So sánh định lượng đĩa cơm trắng ít rau vs. tỉ lệ 50% ngũ cốc nguyên cám – 35% rau củ – 15% đạm lành; thể nghiệm 7 ngày ăn theo thứ tự *rau → đạm → tinh bột* và ghi cảm giác buồn ngủ sau trưa. |

- **Biểu đồ SVG & Ảnh Bước 1:** `dia-4-goc-nhin.svg`, `dia-cap-tinh-vs-man-tinh.svg`, `dia-thap-ti-le-bua-an.svg`, `dia-pho-am-duong-bep-viet.svg`, `dia-6-dau-hieu-tu-soi.svg`; ảnh `cover-01..05`, `inline-01..05`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 1):**
  ```text
  Thực hiện Bước 1 nâng cấp (Bài 01–05) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md và 10_MEDIA_DIAGRAMS_AND_DEDUP_SPEC.md:
  1. Cập nhật CSS 3 khối tạp chí (`cl-story`, `cl-counterpoint`, `cl-experiment` hỗ trợ Light + Warm Night Mode) và bổ sung 5 luật kiểm toán mới vào `src/worker/domain/articleAudit.ts`.
  2. Tạo 5 biểu đồ SVG ≤ 25KB trong `src/web/shared/diagrams/`: `dia-4-goc-nhin.svg`, `dia-cap-tinh-vs-man-tinh.svg`, `dia-thap-ti-le-bua-an.svg`, `dia-pho-am-duong-bep-viet.svg`, `dia-6-dau-hieu-tu-soi.svg`.
  3. Tạo `migrations/0004_batch1_articles_01_05.sql` cho Bài 01–05:
     - MỖI BÀI 1.800–2.400 TỪ, đủ 10 khối chuẩn (Hook `<aside class="cl-story">`, GEO Direct Answer 40–60 từ, Tây y + Red Flags, Phản biện 4 nhịp `<aside class="cl-counterpoint">`, Đông y/Ông bà chọn lọc, Bảng định lượng `<thead>/<tbody>` + `[diagram]`, Lộ trình 3 cột + Thể nghiệm 7 ngày `<aside class="cl-experiment">` + `MicroHabitSwapCard`, 4–5 FAQ chuẩn GEO, CTA an toàn, YMYL Disclaimer).
     - Mở mỗi H2 bằng câu chốt 40–60 từ; cấm tuyệt đối cụm từ sáo rỗng AI; KHÔNG bịa tên nghiên cứu/tác giả/năm công bố.
     - 100% đứng tên Ban Biên Tập chualanh.net; cập nhật `seo_geo_metadata`, `media_usage_log` (`cover-01..05` độc nhất) và `search_index_fts`.
  4. Chạy `auditArticleDraft()` xác nhận 5/5 bài đạt 0 Blocker.
  ```

### BƯỚC 2: 5 Bài Dinh Dưỡng Khoa Học, Khám Định Kỳ & Cẩm Nang Câu 3 / Câu 5 (Bài 06–10 — `migrations/0005_batch2_articles_06_10.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **06** | Ăn chay trường, ăn thực dưỡng và nguy cơ thiếu vitamin B12, sắt | Người ăn chay trường 2 năm thấy tê đầu ngón tay, hay quên, tưởng "đang thải độc" nhưng xét nghiệm tụt B12 nặng. | *Trái chiều:* "Ăn thực vật tự nhiên là đủ hết chất" vs. "Ăn chay chắc chắn thiếu máu". *Giao thoa:* Thiếu B12 diễn ra âm thầm sau 1–3 năm vì gan có kho dự trữ; phòng ngừa chủ động bằng xét nghiệm và nguồn bổ sung hợp lý. | Bảng ngưỡng tham chiếu B12/Ferritin + dấu hiệu sớm; ví dụ khẩu phần bổ sung (cá nhỏ, trứng gà ta, hoặc viên B12 theo tư vấn bác sĩ); thể nghiệm rà soát thực đơn 7 ngày tìm điểm thiếu vi chất. |
| **07** | Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên | Người kiên trì ăn sạch 6 tháng nhưng ngại đi xét nghiệm máu vì sợ "biết bệnh lại lo". | *Trái chiều:* "Sống thuận tự nhiên không cần xét nghiệm" vs. "Chỉ uống thuốc hạ chỉ số là xong". *Giao thoa:* Xét nghiệm định kỳ là "bảng đồng hồ xe" để biết lối sống hiện tại đang thực sự hiệu quả hay cần chỉnh. | Bảng 6 nhóm chỉ số nền tảng cần lưu thành biểu đồ theo dõi mỗi 3–6 tháng (HbA1c, Lipid, ALT/AST, eGFR, Acid Uric, B12/D3); thể nghiệm lập hồ sơ theo dõi 1 trang cho bản thân. |
| **08** | Giải mã 7 kinh nghiệm ăn uống của ông bà: Điều nào giữ, điều nào bỏ? | Tranh luận trong mâm cơm gia đình về việc ăn canh trước hay sau, uống nước lạnh khi ăn, hay ăn mặn cho "chắc bụng". | *Trái chiều:* "Kinh nghiệm ông bà lỗi thời hết" vs. "Cái gì xưa để lại cũng đúng". *Giao thoa:* Gạn đục khơi trong bằng sinh lý tiêu hóa hiện đại: giữ nhai kỹ, ăn theo mùa, phối gia vị; bỏ thói quen ăn quá mặn, trữ dưa muối quá lâu. | Bảng phân loại 7 mẹo dân gian (Cột: Kinh nghiệm / Cơ chế khoa học / Nên giữ hay chỉnh); thể nghiệm chọn 2 thói quen tốt áp dụng liên tục 7 ngày. |
| **09** | Thực phẩm Câu số 3 nên tạm giảm khi cơ thể mệt mỏi | Người hay đau mỏi, đầy hơi vẫn duy trì trà sữa, đồ chiên lại và nước lạnh mỗi ngày rồi hỏi sao ăn gạo lứt mãi không thấy nhẹ người. | *Trái chiều:* "Cấm tuyệt đối nhóm Câu 3 suốt đời" vs. "Ăn gì cũng được miễn đủ calo". *Giao thoa:* Không cấm đoán cực đoan gây áp lực tâm lý; áp dụng nguyên tắc *tạm giảm 14–21 ngày* khi cơ thể đang quá tải viêm/tiêu hóa. | Bảng đối chiếu 10 món Câu 3 hay gặp & món thay thế ngay tại quán Việt; thể nghiệm "7 ngày giảm 80% đường tinh luyện & dầu chiên lại", đo độ sưng mặt/đầy bụng buổi sáng. |
| **10** | Thực phẩm Câu số 5 nên ưu tiên hằng ngày cho người bận rộn | Nhân viên văn phòng đi làm 8h–19h nghĩ rằng ăn theo nhóm Câu 5 phải đứng bếp 2 tiếng mỗi ngày. | *Trái chiều:* "Ăn lành chỉ dành cho người rảnh rỗi và có điều kiện" vs. "Đồ công nghiệp tiện lợi vô hại". *Giao thoa:* Chuẩn hóa danh sách đi chợ 1 lần/tuần và công thức nấu 15 phút giúp người bận rộn ăn sạch bền vững. | Bảng giỏ đi chợ Câu 5 theo tuần (chia 4 nhóm: ngũ cốc, đậu hạt, rau củ theo mùa, đạm nhẹ) + ước tính thời gian sơ chế; thể nghiệm chuẩn bị sẵn 3 nguyên liệu nền vào Chủ nhật. |

- **Biểu đồ SVG & Ảnh Bước 2:** `dia-b12-sat-thuc-duong.svg`, `dia-bang-cau-3-vs-cau-5.svg`; ảnh `cover-06..10`, `inline-06..10`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 2):**
  ```text
  Thực hiện Bước 2 nâng cấp (Bài 06–10) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo 2 biểu đồ SVG ≤ 25KB: `dia-b12-sat-thuc-duong.svg` và `dia-bang-cau-3-vs-cau-5.svg`.
  2. Tạo `migrations/0005_batch2_articles_06_10.sql` cho Bài 06–10 (mỗi bài 1.800–2.400 từ, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint` 4 nhịp, `cl-experiment`, bảng định lượng `<thead>/<tbody>`, mở mỗi H2 bằng câu chốt GEO 40–60 từ, cấm văn sáo rỗng AI và cấm bịa nghiên cứu).
  3. Gắn liên kết nội bộ sang Bài 01–05, vệ tinh `https://thucpham.chualanh.net` và CTA `mua-thuc-pham-cau-5`; kiểm tra `media_usage_log` (`cover-06..10` không trùng Bước 1) và `auditArticleDraft()` đạt 0 Blocker.
  ```

### BƯỚC 3: 6 Bài Kỹ Thuật Bếp Núc Thực Dưỡng & Gia Vị Vườn Nhà (Bài 11–16 — `migrations/0006_batch3_articles_11_16.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **11** | Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu & lưu ý khi ngâm gạo | Người mới mua gạo lứt nấu y như gạo trắng, ăn khô cứng, đau dạ dày rồi kết luận "bụng mình không hợp gạo lứt". | *Trái chiều:* "Phải ngâm gạo lứt 22 giờ nảy mầm mới bổ" vs. "Gạo lứt khó tiêu, hại dạ dày". *Giao thoa:* Ngâm vừa đủ 6–8 tiếng (không để lên men chua/kích thích thần kinh ở người nhạy cảm), nấu đủ nước + lửa chậm giúp mềm tơi dễ tiêu. | Bảng tỉ lệ nước–thời gian cho 3 loại nồi (nồi cơm điện, nồi áp suất, nồi đất) + bảng xử lý 4 lỗi hay gặp; thể nghiệm nấu 2 mẻ thử nghiệm và so sánh cảm giác êm bụng sau ăn. |
| **12** | Cháo Nano gạo lứt nấu áp suất: Cách làm & đối tượng phù hợp | Người lớn tuổi răng yếu, tiêu hóa kém muốn ăn ngũ cốc nguyên cám nhưng sợ hạt cứng cào dạ dày. | *Trái chiều:* "Cháo Nano thay thế được hoàn toàn bữa ăn cho mọi người" vs. "Ăn cháo nhanh đói, tăng đường huyết". *Giao thoa:* Cháo Nano là bước đệm tuyệt vời cho người yếu tiêu hóa/hồi phục, nhưng người tiểu đường cần kết hợp thêm rau và đạm để hãm đỉnh đường huyết. | Quy trình 4 bước nấu áp suất chuẩn tỉ lệ 1:7–1:8 + bảng phân nhóm *Nên dùng / Cần phối thêm đạm-xơ*; thể nghiệm ăn 1 chén cháo sáng kèm rau luộc/đậu trong 3 ngày. |
| **13** | Tảo xoắn Spirulina: Giá trị vi chất & cách dùng an toàn | Người mua hũ tảo xoắn đắt tiền uống 15 viên/ngày ngay tuần đầu rồi bị nổi mụn, nóng ruột. | *Trái chiều:* "Tảo xoắn là siêu thực phẩm chữa bách bệnh" vs. "Uống tảo không khác gì ăn rau". *Giao thoa:* Tảo giàu đạm thực vật và sắc tố chống oxy hóa nhưng cần bắt đầu liều thấp, chọn nguồn kiểm định kim loại nặng và lưu ý người bị gout/tự miễn/tuyến giáp. | Bảng liều khởi đầu theo tuần (tuần 1 → tuần 3) + 4 nhóm cần hỏi bác sĩ; thể nghiệm tăng liều từ từ 5 ngày kèm uống đủ nước ấm. |
| **14** | Đậu tương lên men (Natto, Miso, Tamari) dưới góc nhìn vi sinh & Đông y | Người đang uống thuốc chống đông máu nghe mách ăn Natto tốt cho tim mạch nên tự ý ăn mỗi sáng. | *Trái chiều:* "Thực phẩm lên men càng ăn nhiều càng tốt" vs. "Đậu nành gây rối loạn nội tiết". *Giao thoa:* Lên men truyền thống phân giải chất kháng dinh dưỡng và nuôi lợi khuẩn, nhưng cần kiểm soát lượng muối (Miso/Tamari) và đặc biệt lưu ý **Vitamin K2 trong Natto tương tác với thuốc chống đông Warfarin**. | Bảng so sánh Natto / Miso / Tamari (lợi khuẩn, hàm lượng muối, cảnh báo tương tác); thể nghiệm thêm 1 thìa nhỏ Miso vào canh ấm (không đun sôi mạnh) trong 5 ngày. |
| **15** | Trái cây nhiệt đới & người đường huyết cao / huyết áp cao | Người đường huyết cận ngưỡng bỏ cơm nhưng tối nào cũng ăn nửa quả sầu riêng hoặc 1 tô xoài chín vì nghĩ "trái cây lành". | *Trái chiều:* "Trái cây tự nhiên ăn bao nhiêu cũng tốt" vs. "Người đường huyết cao phải kiêng sạch trái cây". *Giao thoa:* Không đánh đồng mọi trái cây; quyết định nằm ở tải lượng đường huyết (GL), thời điểm ăn (sau bữa có xơ/đạm) và khẩu phần nắm tay. | Bảng chỉ số GI/GL & khẩu phần khuyến nghị cho 12 loại trái cây Việt (ổi, bưởi, thanh long vs. nhãn, vải, sầu riêng); thể nghiệm đổi món tráng miệng tối sang 1 nắm ổi/bưởi sau bữa trưa 7 ngày. |
| **16** | Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ): Kinh nghiệm ông bà & liều hợp lý | Người bị đau dạ dày uống nghệ mật ong đậm đặc lúc đói 3 tuần liên tiếp bị nóng rát, táo bón. | *Trái chiều:* "Cây nhà lá vườn uống bao nhiêu cũng vô hại" vs. "Gia vị chỉ để thơm miệng". *Giao thoa:* Rau gia vị chứa hoạt chất sinh học thực sự (gingerol, curcumin, tinh dầu) nên dùng đúng liều bếp ăn và đúng thể trạng (hàn/nhiệt) mới phát huy lợi ích. | Bảng 4 loại gia vị Việt (Tính Đông y / Hoạt chất Tây y / Liều bếp an toàn / Ai nên tránh); thể nghiệm pha trà gừng nhạt buổi sáng (không uống tối muộn) trong 5 ngày. |

- **Biểu đồ SVG & Ảnh Bước 3:** `dia-quy-trinh-gao-lut-chao-nano.svg`, `dia-len-men-vi-sinh.svg`; ảnh `cover-11..16`, `inline-11..16`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 3):**
  ```text
  Thực hiện Bước 3 nâng cấp (Bài 11–16 — Kỹ thuật bếp núc & Gia vị) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo 2 biểu đồ SVG ≤ 25KB: `dia-quy-trinh-gao-lut-chao-nano.svg` và `dia-len-men-vi-sinh.svg`.
  2. Tạo `migrations/0006_batch3_articles_11_16.sql` cho Bài 11–16 (mỗi bài 1.800–2.400 từ, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint`, `cl-experiment`, bảng định lượng tỉ lệ/GI/tương tác thuốc như Vitamin K2–Warfarin, mở mỗi H2 bằng câu chốt GEO 40–60 từ, cấm văn AI sáo rỗng và cấm bịa nghiên cứu).
  3. Kiểm tra `media_usage_log` (`cover-11..16` độc nhất), đồng bộ `search_index_fts` và chạy `auditArticleDraft()` đạt 0 Blocker.
  ```

### BƯỚC 4: 5 Bài Nhịp Sinh Học, Giấc Ngủ Giờ Vàng & Hít Thở Cơ Hoành (Bài 17–21 — `migrations/0007_batch4_articles_17_21.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **17** | Giấc ngủ Giờ Vàng 22:00–02:00: Đồng hồ sinh học Tây y gặp giờ Tạng phủ Đông y | Người ngủ đủ 8 tiếng nhưng từ 01:30 đến 09:30 sáng, dậy vẫn nặng đầu, da xỉn và khó tập trung. | *Trái chiều:* "Miễn đủ 8 tiếng, ngủ giờ nào cũng như nhau" vs. "Quá 23h là gan ngừng thải độc ngay lập tức". *Giao thoa:* Giấc ngủ sâu sóng chậm và đỉnh tiết Melatonin/Hormone tăng trưởng tập trung nửa đầu đêm; khớp với nhịp dưỡng Can Đởm Đông y. | Bảng đối chiếu khung giờ 21h–07h (Hormone Tây y ↔ Giờ Tạng Phủ Đông y ↔ Việc nên làm); thể nghiệm đẩy giờ tắt màn hình sớm hơn 30 phút trong 7 đêm liên tiếp. |
| **18** | Quy tắc ăn tối cách giờ ngủ 4 tiếng: Vì sao giúp dạ dày êm và ngủ sâu hơn? | Người đi làm về lúc 20h, ăn no lúc 21h rồi lên giường lúc 22h30, nửa đêm ợ nóng và ngủ chập chờn. | *Trái chiều:* "Nhịn ăn tối sau 17h mới tốt" vs. "Ăn tối muộn chẳng ảnh hưởng gì". *Giao thoa:* Thời gian làm rỗng dạ dày trung bình 3–4 giờ; người về muộn không cần nhịn đói gây hạ đường huyết, mà chọn bữa tối nhẹ, ấm, ít dầu mỡ trước ngủ tối thiểu 3 giờ. | Bảng 3 phương án bữa tối cho người về nhà lúc 18h / 20h / 21h; thể nghiệm 5 tối liên tiếp ăn nhẹ trước ngủ ≥ 3,5 tiếng và ghi cảm giác sáng hôm sau. |
| **19** | Hướng dẫn Hít thở cơ hoành 4 thì & 12 câu vè luyện thở | Người đang lo âu cố gắng "hít thật sâu bằng ngực" khiến cổ vai gồng cứng và càng chóng mặt hơn. | *Trái chiều:* "Thở là bản năng, cần gì phải học" vs. "Phải nín thở thật lâu mới đạt hiệu quả". *Giao thoa:* Thở cơ hoành êm nhẹ kích hoạt dây thần kinh phế vị (phó giao cảm), nhưng không được gồng ép nín thở gây tăng áp lực lồng ngực ở người huyết áp cao. | Tóm lược kỹ thuật thở 4 thì (êm – chậm – sâu – đều) & 12 câu vè của BS. Nguyễn Khắc Viện + bảng lỗi sai thường gặp; thể nghiệm 5 phút thở bụng trước khi ngủ trong 7 ngày (nối sang `hoitho.chualanh.net`). |
| **20** | Đi bộ 10.000 bước, phơi nắng sáng & tổng hợp Vitamin D3 tự nhiên | Người bôi kem chống nắng kín mít cả ngày, ngồi điều hòa 10 tiếng rồi ngạc nhiên khi xét nghiệm thiếu Vitamin D3 nặng giữa xứ nhiệt đới. | *Trái chiều:* "Phơi nắng gây ung thư da, phải che tuyệt đối" vs. "Phơi nắng trưa mới nhiều Vitamin D". *Giao thoa:* Nắng sáng sớm (trước 9h) 15–20 phút giúp đồng bộ đồng hồ sinh học và tổng hợp D3 an toàn hơn; nếu thiếu nắng hoặc có tiền sử bệnh da, cần xét nghiệm và bổ sung D3 có hướng dẫn. | Bảng khung giờ nắng theo chỉ số UV + lộ trình tăng bước đi bộ từ 4.000 → 8.000–10.000 bước cho người ít vận động; thể nghiệm 15 phút đi bộ đón nắng sáng 7 ngày. |
| **21** | Thiền quán hơi thở 5 phút giữa giờ làm việc | Dân văn phòng căng thẳng lúc 15h chiều thường nạp thêm cà phê sữa đặc, dẫn tới đêm mất ngủ lặp lại vòng xoáy mệt mỏi. | *Trái chiều:* "Thiền phải ngồi kiết già 1 tiếng mới có tác dụng" vs. "Ngồi im 5 phút là lãng phí thời gian". *Giao thoa:* Nghỉ ngắn 5 phút quan sát hơi thở giúp cắt chuỗi tiết Cortisol tích tụ giữa ngày mà không cần đạo cụ hay niềm tin tôn giáo. | Quy trình 3 bước "Reset 5 phút tại ghế làm việc" + so sánh tác động với 1 ly cà phê chiều; thể nghiệm 5 ngày thực hành lúc 14h30 và chấm điểm mức tập trung lúc 16h. |

- **Biểu đồ SVG & Ảnh Bước 4:** `dia-dong-ho-sinh-hoc-24h.svg`, `dia-quy-tac-4-tieng-truoc-ngu.svg`, `dia-tho-co-hoanh-4-thi.svg`, `dia-nang-sang-vitamin-d3.svg`; ảnh `cover-17..21`, `inline-17..21`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 4):**
  ```text
  Thực hiện Bước 4 nâng cấp (Bài 17–21 — Nhịp sinh học, Giấc ngủ & Hơi thở) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo 4 biểu đồ SVG ≤ 25KB tối ưu Warm Night Mode: `dia-dong-ho-sinh-hoc-24h.svg`, `dia-quy-tac-4-tieng-truoc-ngu.svg`, `dia-tho-co-hoanh-4-thi.svg`, `dia-nang-sang-vitamin-d3.svg`.
  2. Tạo `migrations/0007_batch4_articles_17_21.sql` cho Bài 17–21 (mỗi bài 1.800–2.500 từ, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint`, `cl-experiment`, `micro_habit_swap_json` đẩy được vào Checklist 7 ngày, liên kết thực hành sang `https://hoitho.chualanh.net`, mở mỗi H2 bằng câu chốt GEO 40–60 từ, cấm văn AI sáo rỗng và cấm bịa nghiên cứu).
  3. Kiểm tra `media_usage_log` (`cover-17..21` độc nhất), đồng bộ `search_index_fts` và chạy `auditArticleDraft()` đạt 0 Blocker.
  ```

### BƯỚC 5: 5 Bài Thói Quen Nền & Nhóm Bệnh Lý Tiêu Hóa – Giấc Ngủ – Chuyển Hóa (Bài 22–26 — `migrations/0008_batch5_articles_22_26.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **22** | Uống nước đúng cách: Đừng ép uống quá nhiều hay nhịn khát cực đoan | Người nghe trào lưu "uống 4 lít nước/ngày thải độc" uống dồn dập khiến đi tiểu liên tục, lạnh bụng, nhạt miệng. | *Trái chiều:* "Càng uống nhiều nước càng sạch thận" vs. "Thực dưỡng hạn chế tối đa nước". *Giao thoa:* Nhu cầu nước phụ thuộc cân nặng, thời tiết, vận động và màu nước tiểu; uống từng ngụm nước ấm đều trong ngày thay vì uống ực 1 lần. | Bảng nhận diện màu nước tiểu 4 mức + cách ước lượng nước theo cân nặng/vận động + lưu ý người suy tim/suy thận; thể nghiệm 7 ngày uống nước ấm từng ngụm, ngừng uống nhiều sát giờ ngủ. |
| **23** | Lộ trình 7 ngày xây dựng nếp sống *"Ăn lành – Ngủ đủ – Tập đều – Sống vui"* | Người mới hừng hực khí thế đổi sạch 10 thói quen trong thứ Hai, đến thứ Năm kiệt sức và bỏ ngang. | *Trái chiều:* "Phải thay đổi 100% ngay lập tức mới có kết quả" vs. "Làm từng chút một thì bao giờ mới khỏe". *Giao thoa:* Sinh học thần kinh phản kháng thay đổi đột ngột; xếp lớp 1 thói quen nhỏ/ngày tạo hiệu ứng cộng dồn bền vững. | Bảng lộ trình chi tiết đủ **7 ngày (Sáng/Trưa/Chiều/Tối)** kèm phương án dự phòng khi bận; thể nghiệm tích đủ 5/7 ngày vào Checklist 7 ngày trên web. |
| **24** | Rối loạn giấc ngủ & tỉnh giấc lúc 1–3h sáng *(health_sensitive = 1)* | Người trung niên dễ ngủ lúc 22h30 nhưng đúng 2h sáng lại giật mình tỉnh táo, suy nghĩ miên man đến 5h. | *Trái chiều:* "Tỉnh lúc 1–3h sáng chắc chắn là bệnh gan" vs. "Mất ngủ chỉ cần uống thuốc ngủ là xong". *Giao thoa:* Tây y chỉ ra tụt đường huyết đêm, trào ngược ẩn, ngưng thở khi ngủ hoặc tăng Cortisol; Đông y liên hệ Can khí uất; cần khám loại trừ nguyên nhân thực thể song hành điều chỉnh bữa tối & stress. | Bảng 5 nguyên nhân thực thể cần bác sĩ đánh giá + Lộ trình 3 cột; thể nghiệm 7 ngày ghi "Nhật ký giấc ngủ 3 dòng" (giờ ăn tối – mức căng thẳng – giờ thức giấc). |
| **25** | Mỡ máu cao & gan nhiễm mỡ ở người trẻ *(health_sensitive = 1)* | Nhân viên văn phòng 32 tuổi gầy, ít ăn mỡ động vật nhưng siêu âm gan nhiễm mỡ độ 2 và Triglyceride tăng cao. | *Trái chiều:* "Chỉ người béo ăn nhiều mỡ mới bị mỡ máu" vs. "Chỉ cần uống lá cây hạ mỡ máu". *Giao thoa:* Đường fructose, tinh bột tinh chế, rượu bia và ngồi lâu là thủ phạm lớn gây tăng Triglyceride và tích mỡ gan; điều chỉnh lối sống kết hợp theo dõi thuốc theo chỉ định bác sĩ. | Bảng giải thích 4 chỉ số (LDL-C, HDL-C, Triglyceride, ALT/AST) + thực đơn mẫu Câu 5 giảm tải gan; thể nghiệm 7 ngày cắt đồ uống ngọt + đi bộ 20 phút sau bữa tối. |
| **26** | Tiêu hóa kém, đầy hơi, trào ngược dạ dày *(health_sensitive = 1)* | Người uống thuốc dạ dày đỡ được 2 tuần rồi tái phát vì vẫn ăn vội 10 phút xong bữa trưa và nằm ngay sau ăn. | *Trái chiều:* "Chỉ cần ăn nhai kỹ là bỏ được thuốc dạ dày" vs. "Trào ngược chỉ cần uống thuốc ức chế axit suốt đời". *Giao thoa:* Thuốc bảo vệ niêm mạc khi đang viêm loét cấp, nhưng nhai kỹ 25–30 lần, bữa tối sớm và nâng cao đầu giường mới giải quyết cơ học trào ngược. | Hộp Red Flags cần nội soi (nuốt nghẹn, sụt cân, phân đen, thiếu máu) + bảng món dễ kích ứng vs. món êm dạ dày; thể nghiệm 7 ngày đặt đũa xuống giữa các miếng ăn để nhai chậm. |

- **Biểu đồ SVG & Ảnh Bước 5:** `dia-lo-trinh-3-cot-chuyen-hoa.svg`; ảnh `cover-22..26`, `inline-22..26`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 5):**
  ```text
  Thực hiện Bước 5 nâng cấp (Bài 22–26) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo biểu đồ SVG ≤ 25KB: `dia-lo-trinh-3-cot-chuyen-hoa.svg`.
  2. Tạo `migrations/0008_batch5_articles_22_26.sql` cho Bài 22–26 (mỗi bài 1.800–2.500 từ, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint`, `cl-experiment`, bảng 7 ngày chi tiết ở Bài 23, BẮT BUỘC `health_sensitive = 1` cho Bài 24–26 kèm hộp Red Flags Tây y rõ ràng, tuyệt đối không khuyên bỏ thuốc bác sĩ).
  3. Kiểm tra `media_usage_log` (`cover-22..26` độc nhất), đồng bộ `search_index_fts` và chạy `auditArticleDraft()` đạt 0 Blocker.
  ```

### BƯỚC 6: 5 Bài Nhóm Bệnh Lý Huyết Áp – Đường Huyết – Xương Khớp & Trợ Phương (Bài 27–31 — `migrations/0009_batch6_articles_27_31.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **27** | Huyết áp dao động theo mùa lạnh *(health_sensitive = 1)* | Người lớn tuổi thấy huyết áp ổn định mấy tuần nên tự ngưng thuốc, đến sáng trời trở lạnh đột ngột bật dậy ra sân tập sớm thì choáng váng. | *Trái chiều:* "Đo thấy ổn là ngưng thuốc cho đỡ hại thận" vs. "Đã uống thuốc thì ăn mặn hay thức khuya cũng không sao". *Giao thoa:* Nhiệt độ lạnh gây co mạch ngoại vi làm vọt huyết áp buổi sáng; **uống thuốc đều đúng giờ theo toa** kết hợp giữ ấm cổ–bàn chân và ăn nhạt quân bình là lá chắn kép. | Hộp Cờ đỏ cơn tăng huyết áp cấp cứu (≥ 180/120 mmHg, đau đầu dữ dội, nói khó) + quy trình "3 phút thức dậy an toàn mùa lạnh"; thể nghiệm 7 ngày đo huyết áp 2 khung giờ cố định vào sổ tay. |
| **28** | Đường huyết cận ngưỡng tiểu đường *(health_sensitive = 1)* | Người nhận kết quả đường huyết đói 6,1 mmol/L hoang mang cắt sạch mọi loại cơm, dẫn tới mệt lả và ăn bù bánh kẹo buổi tối. | *Trái chiều:* "Tiền tiểu đường cứ ăn ít lại là tự hết" vs. "Bị đường huyết cao là phải nhịn tuyệt đối tinh bột". *Giao thoa:* Giai đoạn cận ngưỡng là cửa sổ vàng đảo ngược bằng thứ tự ăn (*rau → đạm → tinh bột nguyên cám*), đi bộ 15 phút sau ăn và kiểm soát HbA1c định kỳ. | Bảng ngưỡng đường huyết đói & HbA1c + ví dụ so sánh đỉnh đường huyết sau ăn giữa 2 thứ tự ăn; thể nghiệm 7 ngày đi bộ nhẹ 10–15 phút ngay sau bữa tối. |
| **29** | Đau mỏi xương khớp ở người trung niên *(health_sensitive = 1)* | Người đau khớp gối nghe khuyên "phải cố chạy bộ cho ra mồ hôi mới hết đau" khiến khớp sưng nặng hơn sau 1 tuần. | *Trái chiều:* "Đau khớp phải nằm yên bất động" vs. "Càng đau càng phải tập mạnh cho giãn khớp". *Giao thoa:* Nghỉ tuyệt đối làm yếu cơ nâng đỡ khớp, còn tập chịu lực mạnh làm mòn sụn; giải pháp là vận động không chịu tải nặng (bơi lội, đạp xe nhẹ, đi bộ mặt phẳng) + dinh dưỡng kháng viêm + nắng sáng. | Bảng phân loại động tác *An toàn / Cần tránh* theo tình trạng khớp + Red Flags (sưng nóng đỏ khớp, sốt); thể nghiệm 7 ngày bài giãn cơ nhẹ 10 phút sáng không gây đau nhói. |
| **30** | Phục hồi thể lực sau ốm hoặc giai đoạn căng thẳng kéo dài *(health_sensitive = 1)* | Người vừa khỏi đợt sốt/cúm 5 ngày lập tức ăn tẩm bổ toàn món béo đạm cao và làm bù tăng ca, kết quả lại tái mệt kéo dài cả tháng. | *Trái chiều:* "Mới ốm dậy phải ăn thật nhiều thịt béo mới lại sức" vs. "Chỉ ăn cháo trắng muối cho nhẹ bụng". *Giao thoa:* Giai đoạn phục hồi tiêu hóa còn yếu nhưng cơ thể cần đạm dễ hấp thu, vi chất và nhịp nghỉ sâu; tăng dần độ đặc thức ăn theo 3 pha. | Bảng thực đơn phục hồi 3 pha (Ngày 1–2 / Ngày 3–5 / Ngày 6–10) + tiêu chí nhịp tim/mệt mỏi cần quay lại bác sĩ; thể nghiệm 7 ngày thiết lập "giờ nghỉ trưa không màn hình 15 phút". |
| **31** | Trợ phương thảo dược là gì? Phân biệt TPCN và thuốc điều trị *(health_sensitive = 1)* | Người tiêu dùng bối rối trước hàng chục loại viên uống quảng cáo "thảo dược thiên nhiên trị tận gốc" với giá tiền triệu. | *Trái chiều:* "TPCN toàn lừa đảo, vô tác dụng" vs. "Thảo dược thiên nhiên thay thế được thuốc Tây". *Giao thoa:* Thực phẩm nuôi nền, TPCN/trợ phương hỗ trợ đúng mục tiêu và đúng đối tượng, còn thuốc chẩn đoán và điều trị bệnh; hiểu đúng vai trò giúp tránh vừa mất tiền vừa lỡ thời gian chữa trị. | Bảng đối chiếu 4 tiêu chí pháp lý & y khoa (Thực phẩm – TPCN – Thuốc) + 5 câu hỏi kiểm tra trước khi mua; thể nghiệm tự rà soát lại tủ thuốc/thực phẩm chức năng đang dùng tại nhà. |

- **Biểu đồ SVG & Ảnh Bước 6:** `dia-xu-tri-huyet-ap-mua-lanh.svg`, `dia-thang-bac-tpcn-vs-thuoc.svg`; ảnh `cover-27..31`, `inline-27..31`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 6):**
  ```text
  Thực hiện Bước 6 nâng cấp (Bài 27–31, tất cả `health_sensitive = 1`) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo 2 biểu đồ SVG ≤ 25KB: `dia-xu-tri-huyet-ap-mua-lanh.svg` và `dia-thang-bac-tpcn-vs-thuoc.svg`.
  2. Tạo `migrations/0009_batch6_articles_27_31.sql` cho Bài 27–31 (mỗi bài 1.800–2.500 từ, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint`, `cl-experiment`, đầy đủ chỉ số y khoa thực tế, hộp Red Flags rõ ràng, Lộ trình 3 cột, tuyệt đối không có ngôn từ chữa khỏi hay bỏ thuốc bác sĩ).
  3. Kiểm tra `media_usage_log` (`cover-27..31` độc nhất), đồng bộ `search_index_fts` và chạy `auditArticleDraft()` đạt 0 Blocker.
  ```

### BƯỚC 7: 5 Bài Chuyên Sâu Dược Thảo Úc, Tương Tác Thuốc & An Toàn Độc Tính (Bài 32–36 — `migrations/0010_batch7_articles_32_36.sql`)

| Mã | Chủ đề bài viết | Tình huống mở bài (Hook) | Trục phản biện đa chiều (Trái chiều ↔ Giao thoa) | Dẫn chứng định lượng & Thể nghiệm 3–7 ngày |
| :--- | :--- | :--- | :--- | :--- |
| **32** | Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA *(health_sensitive = 1)* | Người mua lọ viên uống ghi "hàng Úc xách tay" nhưng không phân biệt được hàm lượng chiết xuất khô tương đương thảo mộc tươi và không tìm thấy mã quản lý. | *Trái chiều:* "Cứ hàng Úc là chắc chắn chuẩn" vs. "Mã số trên nhãn chỉ là hình thức". *Giao thoa:* Mã `AUST L` / `AUST R` của TGA Úc cho phép kiểm chứng công khai thành phần, hàm lượng và nhà sản xuất trên cổng dữ liệu chính thức, nhưng vẫn cần đọc kỹ đối tượng sử dụng. | Hướng dẫn 4 bước đọc nhãn & tra mã `AUST L` + bảng phân biệt hàm lượng *extract* vs. *dry herb equivalent*; thể nghiệm thực hành tra cứu ngay 1 sản phẩm đang có trong nhà. |
| **33** | Nguyên tắc phối hợp đa thảo dược (Đông y) trong viên nang chuẩn hóa *(health_sensitive = 1)* | Người thắc mắc vì sao bài thuốc Đông y thường phối 5–8 vị (Quân–Thần–Tá–Sứ) thay vì chỉ chiết 1 hoạt chất đơn lẻ như thuốc hóa dược. | *Trái chiều:* "Càng trộn nhiều thảo dược càng tốt" vs. "Đa thảo dược khó kiểm soát chất lượng". *Giao thoa:* Phối hợp có lý luận giúp hiệp đồng và giảm tính thiên lệch (hàn/nhiệt), nhưng chỉ an toàn khi nguyên liệu được chuẩn hóa tạp chất, kim loại nặng và minh bạch hàm lượng từng vị. | Bảng đối chiếu mô hình *Đơn hoạt chất* vs. *Đa thảo dược chuẩn hóa* + 4 tiêu chí nhận diện công thức minh bạch; thể nghiệm lập bảng đối chiếu thành phần trùng lặp khi dùng ≥ 2 sản phẩm. |
| **34** | 5 nhóm người cần hỏi ý kiến bác sĩ trước khi dùng dược thảo *(health_sensitive = 1)* | Người sắp phẫu thuật nhổ răng/mổ nội soi vẫn uống đều đặn viên thảo dược hoạt huyết mỗi ngày mà không báo với bác sĩ gây mê. | *Trái chiều:* "Thảo dược lành tính nên uống chung với thuốc Tây không sao" vs. "Đang uống thuốc Tây thì cấm tuyệt đối mọi thảo dược". *Giao thoa:* Nhiều thảo dược ảnh hưởng men gan chuyển hóa thuốc, đông máu hoặc đường huyết; hỏi bác sĩ/dược sĩ kèm danh sách thuốc đang dùng giúp dùng an toàn thay vì kiêng mù quáng hay dùng liều lĩnh. | Bảng 5 nhóm tương tác trọng yếu (thuốc chống đông, tiểu đường, huyết áp, thai kỳ/cho con bú, trước phẫu thuật 2 tuần); thể nghiệm lập "Danh sách thuốc & thực phẩm bổ sung cá nhân" mang theo khi khám. |
| **35** | Cảnh báo an toàn về Hạt mơ đắng Úc (Apricot Kernel) & Amygdalin *(health_sensitive = 1, **KHÓA CỨNG CTA**)* | Trên mạng xã hội lan truyền lời khuyên ăn hàng chục hạt mơ đắng mỗi ngày vì gọi là "Vitamin B17 tự nhiên", dẫn đến nhiều ca ngộ độc cấp trên thế giới. | *Trái chiều:* "Tin đồn truyền miệng gọi Amygdalin là thần dược tự nhiên" vs. "Dữ liệu độc chất học chứng minh Amygdalin thủy phân sinh Cyanide gây ngộ độc cấp". *Giao thoa:* **Không có vùng xám an toàn cho việc tự ý ăn hạt mơ đắng liều cao**; bảo vệ sức khỏe phải đặt trên bằng chứng độc chất học và cảnh báo của cơ quan an toàn thực phẩm (FSANZ/EFSA/FDA). | Bảng phân biệt rõ sự thật khoa học vs. tin đồn về "Vitamin B17" + dấu hiệu ngộ độc Cyanide cần cấp cứu ngay; kích hoạt `ToxicityAlertCard` và **khóa tuyệt đối 100% CTA mua hàng**. |
| **36** | Canh dưỡng sinh rau củ truyền thống: Cách nấu chuẩn & lưu ý người bệnh thận *(health_sensitive = 1)* | Người bị suy thận mạn nghe bạn mách nấu nước canh rau củ cô đặc uống thay nước lọc mỗi ngày mà không biết lượng Kali tăng cao có thể nguy hiểm cho tim mạch. | *Trái chiều:* "Canh rau củ 5 màu uống cho ai cũng bổ" vs. "Nước rau củ chẳng có dinh dưỡng gì". *Giao thoa:* Canh rau củ hầm chậm (củ cải trắng, lá củ cải, cà rốt, ngưu bàng, nấm đông cô) là thức uống nhẹ bụng, giàu khoáng cho người khỏe, nhưng người suy thận mạn cần kiểm soát Kali bắt buộc phải hỏi bác sĩ chuyên khoa thận. | Công thức tỉ lệ chuẩn, lưu ý nồi thủy tinh/inox (không dùng nồi nhôm) + bảng phân nhóm *Phù hợp / Cần thận trọng (suy thận, hạ huyết áp)*; thể nghiệm nấu 1 mẻ chuẩn vào cuối tuần và quan sát cảm giác tiêu hóa. |

- **Biểu đồ SVG & Ảnh Bước 7:** `dia-doc-nhan-tga-uc.svg`, `dia-canh-bao-tuong-tac-doc-tinh.svg`; ảnh `cover-32..36`, `inline-32..36`.
- **Prompt Copy-Paste cho Google AI Studio (Bước 7):**
  ```text
  Thực hiện Bước 7 nâng cấp — hoàn tất bộ 36 bài (Bài 32–36 — Dược thảo Úc & An toàn YMYL) cho chualanh.net theo chuẩn 13_CRITICAL_STORY_SEO_GEO_MASTER_PLAN.md:
  1. Tạo 2 biểu đồ SVG ≤ 25KB: `dia-doc-nhan-tga-uc.svg` và `dia-canh-bao-tuong-tac-doc-tinh.svg`.
  2. Tạo `migrations/0010_batch7_articles_32_36.sql` cho Bài 32–36 (mỗi bài 1.800–2.500 từ, `health_sensitive = 1`, đủ 10 khối chuẩn với `cl-story`, `cl-counterpoint`, `cl-experiment`, bảng đọc nhãn TGA và 5 nhóm tương tác thuốc).
     - RÀNG BUỘC CỨNG: Bài 35 (Hạt mơ đắng Úc) khóa tuyệt đối 100% nút mua hàng/CTA và kích hoạt `ToxicityAlertCard`.
  3. Chạy kiểm toán tổng thể toàn bộ 36 bài: đủ 18 biểu đồ SVG, 0 ảnh bìa trùng trong `media_usage_log`, 0 Blocker trong `auditArticleDraft()` (bao gồm 5 luật mới), xuất mới `/sitemap.xml` và `/llms-full.txt`.
  ```

## PHẦN 5: QUY TRÌNH THỰC THI 3 TẦNG ĐẢM BẢO KHÔNG TRƯỢT CHẤT LƯỢNG

1. **Tầng 1 — Khóa chuẩn hệ thống trước (1 lần duy nhất):** Chạy `migrations/0001` → `0003` lên `chualanh-db`, cập nhật CSS cho 3 khối (`cl-story`, `cl-counterpoint`, `cl-experiment`) và 5 luật mới trong `articleAudit.ts`.
2. **Tầng 2 — Chạy kiểm định Bài Mẫu Vàng (Bài 01):** Trước khi chạy hàng loạt, đọc kỹ đầu ra Bài 01 sau Bước 1 để chốt giọng văn, nhịp đọc trên điện thoại 375px và độ hiển thị của 3 khối tạp chí trên cả Light Mode & Warm Night Mode.
3. **Tầng 3 — Nhân bản tuần tự Bước 1 → Bước 7 (5–6 bài/bước):** Sau mỗi bước chạy đúng 4 lệnh vận hành chuẩn Cloudflare Free (`optimize-and-upload-r2.mjs` → `wrangler d1 migrations apply` → `npm run typecheck && npm test && npm run build && npx wrangler deploy` → purge cache KV cho `sitemap.xml` & `llms.txt`).
