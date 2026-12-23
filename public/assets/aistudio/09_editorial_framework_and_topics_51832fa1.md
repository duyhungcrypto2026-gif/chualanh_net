# Khung Biên Tập 4 Góc Nhìn (Đông – Tây Y – Thực Dưỡng Hiện Đại – Kinh Nghiệm Ông Bà), Chuẩn YMYL & Bộ Chủ Đề cho `chualanh.net`

> **Mục đích tài liệu:** Chuẩn hóa toàn bộ tư duy nội dung cho **Ban Biên Tập chualanh.net** và **AI Content Factory (`ai_prompt_templates` + `ai_editorial_jobs`)**. Mọi bài viết trên `chualanh.net` đều giao thoa hài hòa 4 hệ quy chiếu sức khỏe, tuân thủ nghiêm ngặt chuẩn YMYL / E-E-A-T / Quy tắc cộng đồng, và dẫn dắt tự nhiên vào Phễu Đại Dương Sâu mà không vi phạm đạo đức y khoa.

## 1. Hệ Quy Chiếu "4 Góc Nhìn Hợp Nhất" (Bản Sắc Biên Tập Độc Quyền của `chualanh.net`)

Thay vì đứng về một phía cực đoan (chỉ tin hóa dược hoặc bài trừ Tây y), mỗi bài viết chuyên sâu trên **chualanh.net** đều soi chiếu vấn đề sức khỏe qua **4 lăng kính bổ trợ nhau**:

| Lăng kính | Vai trò trong bài viết | Nguyên tắc biên tập bắt buộc | 
| ----- | ----- | ----- | 
| **1. Tây y (Y học thực chứng)** | Giải thích **cơ chế sinh lý, chỉ số xét nghiệm, chẩn đoán sớm và cấp cứu** | Tôn trọng phác đồ bác sĩ; luôn nêu rõ **Dấu hiệu cờ đỏ (Red Flags)** cần đi viện ngay; tuyệt đối không khuyên tự ý bỏ thuốc kê đơn | 
| **2. Đông y (Y học cổ truyền)** | Nhìn cơ thể như **một chỉnh thể thống nhất** (tạng phủ, khí huyết, hàn – nhiệt, điều hòa gốc) | Giải thích dễ hiểu mối liên hệ giữa tạng phủ và biểu hiện bên ngoài (ví dụ: gan – da, tỳ vị – tiêu hóa, tâm – giấc ngủ), tránh ngôn từ huyền bí | 
| **3. Thực dưỡng Hiện đại (Không cực đoan)** | Cung cấp **giải pháp ăn uống & nhịp sinh học thực tế** hằng ngày | Áp dụng linh hoạt Câu số 3 / Câu số 5, tỉ lệ *Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên (10–20%)*, ngủ Giờ Vàng 22h–02h, thở cơ hoành 4 thì; **phản đối ăn gạo lứt muối mè số 7 kéo dài gây suy kiệt** | 
| **4. Kinh nghiệm ông bà (Dân gian chọn lọc)** | Chắt lọc **mẹo bếp núc, gia vị vườn nhà, nếp sống cổ truyền** gần gũi người Việt | Chỉ giữ những kinh nghiệm có cơ sở hợp lý (nhai kỹ, ăn theo mùa, dùng gừng/tía tô/diếp cá đúng lúc); **thẳng thắn cảnh báo mẹo dân gian sai lệch hoặc rủi ro** | 

## 2. Bộ Quy Tắc An Toàn Y Khoa, YMYL & Quy Tắc Cộng Đồng (Bắt Buộc Trước Khi Xuất Bản)

Áp dụng đồng thời cho **Biên tập viên**, **AI Content Factory** và hàm kiểm duyệt **`auditArticleDraft()`** (`src/shared/articleAudit.ts`):

### 2.1. Bảng Chuyển Đổi Ngôn Ngữ An Toàn (Compliant Copywriting)

| Tuyệt đối CẤM (Blocker — Chặn xuất bản) | Cách viết CHUẨN YMYL & Quy tắc cộng đồng (Được phép) | 
| ----- | ----- | 
| *"Chữa khỏi 100%"*, *"Trị dứt điểm"*, *"Đặc trị"*, *"Thần dược"* | *"Hỗ trợ cải thiện"*, *"Góp phần lập lại quân bình"*, *"Giảm nhẹ triệu chứng khó chịu"* | 
| *"Bỏ ngay thuốc tây / thuốc chống đông / insulin"* | *"Phối hợp lối sống lành mạnh song song phác đồ bác sĩ; mọi điều chỉnh liều thuốc cần có chỉ định chuyên khoa"* | 
| *"Tây y không chữa được, chỉ có cách này mới khỏi"* | *"Bên cạnh theo dõi y tế định kỳ, điều chỉnh ăn uống và giấc ngủ đóng vai trò nền tảng phòng ngừa lâu dài"* | 
| *"Không bao giờ bị đột quỵ / ung thư nếu dùng X"* | *"Góp phần giảm yếu tố nguy cơ tim mạch khi duy trì chế độ ăn ít chất béo xấu và vận động đều"* | 
| Gắn nút mua hàng cho nhóm độc tính cao (`high_toxicity_risk`, như *Hạt mơ đắng Úc*) | **Khóa cứng CTA mua hàng**, chỉ hiển thị thông tin khoa học và `ToxicityAlertCard` cảnh báo nguy cơ ngộ độc | 

### 2.2. 5 Ranh Giới Đỏ (Non-Negotiable Safety Rules)

1. **Tách bạch cấp tính và mạn tính:** Mọi tình huống cấp cứu (đau ngực, yếu liệt nửa người, khó thở, sốt cao co giật, xuất huyết) phải nhấn mạnh **đến cơ sở y tế ngay lập tức**.

2. **Không dùng giai thoại thay cho bằng chứng:** Không viết *"bà A, ông B uống hết ung thư giai đoạn cuối"*; chỉ dùng số liệu/nguyên lý dinh dưỡng phổ quát hoặc dẫn nguồn y khoa đáng tin cậy.

3. **Miễn trừ trách nhiệm rõ ràng:** Mọi bài viết thuộc nhóm `health_sensitive` (tim mạch, tiểu đường, ung thư, gan thận, thần kinh, thai kỳ) bắt buộc hiển thị `YmylDisclaimerBanner` ở cả đầu và cuối bài.

4. **Dược thảo là "Trợ phương", không thay thế bữa ăn và thuốc:** Luôn đặt thứ tự ưu tiên: **Khám & tuân thủ y khoa (khi có bệnh) → Lối sống & Bữa ăn quân bình → Trợ phương tham khảo**.

5. **Thương hiệu trung lập 100%:** Đứng tên **Ban Biên Tập chualanh.net**, không nhắc tên cá nhân hay kênh bên ngoài.

## 3. Cấu Trúc Bài Viết Chuẩn 8 Phần (Standard 8-Block Blueprint cho CMS & AI)

Mọi bài viết chuẩn SEO + GEO + YMYL trên `chualanh.net` đều triển khai theo đúng **8 khối cố định** sau (nhập trực tiếp vào `ai_prompt_templates`):

1. **Khối 1 — Answer-First (40–60 từ — `geo_direct_answer`):** Trả lời thẳng câu hỏi cốt lõi của độc giả bằng ngôn ngữ khách quan, giúp Google AI Overviews / Gemini / ChatGPT trích dẫn chính xác.

2. **Khối 2 — Góc nhìn Tây y & Dấu hiệu Cờ đỏ (`## Hiểu đúng theo y học hiện đại`):** Giải thích cơ chế sinh lý, các chỉ số cần theo dõi khi khám định kỳ và **hộp cảnh báo Red Flags** (khi nào cần gặp bác sĩ ngay).

3. **Khối 3 — Góc nhìn Đông y & Kinh nghiệm ông bà (`## Góc nhìn Đông y và nếp sống dân gian`):** Phân tích mối liên hệ tạng phủ/hàn–nhiệt và chọn lọc mẹo bếp núc truyền thống hợp lý (kèm mục *"Mẹo truyền miệng cần tránh"* nếu có).

4. **Khối 4 — Lộ Trình 3 Cột theo Thực dưỡng Hiện đại (`## Áp dụng thực tế không cực đoan`):**

   * *Cột 1 (Mâm cơm):* Nhóm thực phẩm Câu 5 nên ưu tiên & Câu 3 nên giảm.

   * *Cột 2 (Nhịp sinh học & Thói quen):* Giờ ăn tối, giấc ngủ Giờ Vàng 22h–02h, hít thở cơ hoành 4 thì, đi bộ.

   * *Cột 3 (Trợ phương tham khảo):* Nguyên tắc chọn và lưu ý tương tác thuốc (ẩn hoàn toàn nếu liên quan nhóm độc tính cao).

5. **Khối 5 — Thẻ Đổi Thói Quen Nhỏ (`MicroHabitSwapCard`):** 1 hành động cụ thể làm được ngay hôm nay (*Thói quen cũ → Thói quen mới*) có nút **"Tôi sẽ thử hôm nay"** đẩy vào Checklist 7 ngày.

6. **Khối 6 — Giải đáp thắc mắc nhanh (`FAQPage` — 3–5 câu hỏi thường gặp):** Ngắn gọn, đi thẳng vào hiểu lầm phổ biến, xuất tự động thành Schema JSON-LD.

7. **Khối 7 — Hộp Điều hướng Phễu Tinh tế (`FunnelCtaBox`):** Chỉ xuất hiện khi bài đạt `ymyl_check_passed = 1` và không vi phạm `high_toxicity_risk`, dẫn về `go.chualanh.net/:ctaSlug`.

8. **Khối 8 — Miễn trừ YMYL & Nguồn tham khảo (`YmylDisclaimerBanner`):** Khẳng định tính chất giáo dục sức khỏe, khuyến nghị tham khảo bác sĩ chuyên khoa.

## 4. Bộ 36 Chủ Đề Bài Viết Chiến Lược cho `chualanh.net` (Sẵn sàng nạp `ai_editorial_jobs`)

### Trụ cột 1: Nền tảng Hợp nhất Đông – Tây Y & Thực dưỡng Không Cực Đoan (8 bài — Pillar)

*Đích phễu mặc định: `thuc-pham-cau-5` | Mức YMYL: `standard`*

1. **Thực dưỡng hiện đại khác gì gạo lứt muối mè cực đoan?** *(So sánh góc nhìn dinh dưỡng Tây y về B12/sắt, triết lý Đông y và cách ăn linh hoạt)*

2. **Đông y, Tây y và Thực dưỡng: Khi nào cần cấp cứu bệnh viện, khi nào dưỡng bằng lối sống?**

3. **Hiểu đúng Âm–Dương trong căn bếp Việt dưới góc nhìn dinh dưỡng học hiện đại**

4. **4 nguyên tắc Vấn lộ và 6 dấu hiệu tự lắng nghe cơ thể mỗi sáng**

5. **Vì sao tỷ lệ bữa ăn *Ngũ cốc nguyên cám > Rau củ > Đạm tự nhiên* dễ duy trì lâu dài?**

6. **Ăn chay trường, ăn thực dưỡng và nguy cơ thiếu vitamin B12, sắt: Cách phòng tránh khoa học**

7. **Khám sức khỏe định kỳ kết hợp lối sống thuận tự nhiên: Cách theo dõi chỉ số khách quan**

8. **Giải mã 7 kinh nghiệm ăn uống của ông bà: Điều nào khoa học chứng minh, điều nào nên bỏ?**

### Trụ cột 2: Cẩm nang Thực phẩm Câu 3 – Câu 5 & Kỹ thuật Bếp núc (8 bài)

*Đích phễu mặc định: `mua-thuc-pham-cau-5` | Mức YMYL: `standard`*
9. **Danh sách thực phẩm Câu số 3 nên tạm giảm khi cơ thể mệt mỏi — Lý giải theo Đông & Tây y**
10. **Danh sách thực phẩm Câu số 5 nên ưu tiên hằng ngày cho người bận rộn**
11. **Kỹ thuật nấu gạo lứt mềm dẻo, dễ tiêu và lưu ý khi ngâm gạo tránh kích thích thần kinh**
12. **Cháo Nano gạo lứt nấu áp suất: Cách làm tại nhà và đối tượng phù hợp**
13. **Tảo xoắn Spirulina: Giá trị vi chất theo khoa học hiện đại và cách dùng an toàn**
14. **Đậu tương lên men (Natto, Miso, Tamari) dưới góc nhìn hệ vi sinh đường ruột và Đông y**
15. **Trái cây nhiệt đới và người đường huyết cao / huyết áp cao: Nên ăn thế nào cho quân bình?**
16. **Rau gia vị vườn nhà (tía tô, gừng, diếp cá, nghệ): Kinh nghiệm ông bà và liều dùng hợp lý**

### Trụ cột 3: Nhịp Sinh Học, Giấc Ngủ Giờ Vàng, Hơi Thở & Dưỡng Tâm (7 bài)

*Đích phễu mặc định: `tu-van-lo-trinh` + liên kết vệ tinh `hoitho.chualanh.net` | Mức YMYL: `standard`*
17. **Giấc ngủ Giờ Vàng 22:00–02:00: Đồng hồ sinh học Tây y gặp gỡ giờ Tạng phủ Đông y**
18. **Quy tắc ăn tối cách giờ ngủ 4 tiếng: Vì sao giúp dạ dày êm và ngủ sâu hơn?**
19. **Hướng dẫn Hít thở cơ hoành 4 thì và 12 câu vè luyện thở giúp hạ nhịp thần kinh**
20. **Đi bộ 10.000 bước, phơi nắng sáng và tổng hợp Vitamin D3 tự nhiên an toàn cho da**
21. **Thiền quán hơi thở 5 phút giữa giờ làm việc: Giải tỏa căng thẳng không cần dụng cụ**
22. **Uống nước đúng cách theo nhu cầu cơ thể: Đừng ép uống quá nhiều hay nhịn khát cực đoan**
23. **Lộ trình 7 ngày xây dựng nếp sống *"Ăn lành – Ngủ đủ – Tập đều – Sống vui"* cho người mới**

### Trụ cột 4: Chăm sóc Sức khỏe Theo Nhóm Vấn Đề Phổ Biến — Chuẩn `health_sensitive` (7 bài)

*Đích phễu mặc định: `tu-van-lo-trinh` (chỉ hiển thị sau khi đạt `ymyl_check_passed = 1`) | Mức YMYL: `health_sensitive` (bắt buộc có Red Flags & Disclaimer đầu + cuối bài)*
24. **Rối loạn giấc ngủ và tỉnh giấc lúc 1–3h sáng: Góc nhìn Tây y, giờ Can Đởm Đông y và thói quen cải thiện**
25. **Mỡ máu cao và gan nhiễm mỡ ở người trẻ: Chỉ số cần theo dõi, thực đơn Câu 5 và vận động**
26. **Tiêu hóa kém, đầy hơi, trào ngược dạ dày: Thói quen nhai kỹ, bữa tối sớm và dấu hiệu cần nội soi**
27. **Huyết áp dao động theo mùa lạnh: Khi nào cần uống thuốc đều và cách giữ ấm, ăn nhạt quân bình**
28. **Đường huyết cận ngưỡng tiểu đường: Cách chọn tinh bột nguyên cám và kiểm soát sau ăn**
29. **Đau mỏi xương khớp ở người trung niên: Dinh dưỡng kháng viêm, tắm nắng, bơi lội và giới hạn vận động**
30. **Phục hồi thể lực sau ốm hoặc giai đoạn căng thẳng kéo dài: Bữa ăn nhẹ bụng và nhịp nghỉ hợp lý**

### Trụ cột 5: Hiểu Đúng Dược Thảo Úc, Trợ Phương & An Toàn Tương Tác (6 bài)

*Đích phễu mặc định: `duoc-thao-uc` (trừ bài số 35 khóa cứng CTA) | Mức YMYL: `health_sensitive`*
31. **Trợ phương thảo dược là gì? Phân biệt rõ thực phẩm bảo vệ sức khỏe và thuốc điều trị**
32. **Cách đọc nhãn thành phần dược thảo Úc chuẩn TGA: Tránh mua nhầm sản phẩm kém chất lượng**
33. **Nguyên tắc phối hợp đa thảo dược (Đông y) trong viên nang chuẩn hóa hiện đại**
34. **5 nhóm người cần hỏi ý kiến bác sĩ trước khi dùng dược thảo (đang uống thuốc chống đông, huyết áp, mang thai...)**
35. **Cảnh báo an toàn về Hạt mơ đắng Úc (Apricot Kernel) và hoạt chất Amygdalin** *(Khóa cứng mọi nút mua hàng — chỉ giáo dục an toàn YMYL)*
36. **Canh dưỡng sinh rau củ truyền thống: Thành phần, cách nấu chuẩn và lưu ý cho người bệnh thận**

## 5. Cách Nạp Nhanh Bộ Khung Này Vào `chualanh.net`

1. **Cập nhật Prompt hệ thống AI:** Dán Mục 1, Mục 2 và Mục 3 vào 2 mẫu `outline_brief` và `draft_writer` trong bảng `ai_prompt_templates` (tại `/admin/ai-studio`).

2. **Nạp danh sách 36 chủ đề:** Thêm lần lượt từng tiêu đề ở Mục 4 vào hàng đợi `ai_editorial_jobs` (gắn đúng cờ `health_sensitive` cho Trụ cột 4 và 5) để Cron Worker `0 1 * * *` tự sản xuất bài nháp chuẩn 8 phần mỗi ngày và chờ bạn duyệt 1 chạm.