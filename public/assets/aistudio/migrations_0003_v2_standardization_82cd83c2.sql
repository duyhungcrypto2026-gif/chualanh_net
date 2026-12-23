-- =============================================================================
-- MIGRATION 0003: CHUẨN HÓA DATABASE v2.0 CHO CLOUDFLARE D1 (chualanh-db)
-- Chạy sau 0001_initial_schema.sql (chualanh_net_d1_schema.sql)
-- và 0002_seed_chualanh.sql (chualanh_net_d1_seed.sql)
-- Mục tiêu:
--   1. Bổ sung cờ YMYL `health_sensitive` cho `articles`
--   2. Bổ sung chống trùng lặp ảnh 2 tầng (`content_hash` + `media_usage_log`)
--   3. Bổ sung bảng `glossary_terms` (Từ điển chạm-để-xem) + 15 thuật ngữ nền
--   4. Bổ sung bảng `diagrams` (Shortcode SVG) + 18 biểu đồ chuẩn hóa
--   5. Bổ sung 6 Covering Indexes tối ưu rows_read trên Cloudflare D1 Free
-- =============================================================================

-- 1. Cờ YMYL cho bài viết nhạy cảm sức khỏe
ALTER TABLE articles ADD COLUMN health_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (health_sensitive IN (0, 1));

-- 2. Chống trùng lặp ảnh tầng 1 (SHA-256) trên r2_media_assets
ALTER TABLE r2_media_assets ADD COLUMN content_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_r2_media_content_hash
  ON r2_media_assets(content_hash)
  WHERE content_hash IS NOT NULL;

-- 3. Chống trùng lặp ảnh tầng 2 (Usage Lock: ảnh bìa độc nhất 1-1)
CREATE TABLE IF NOT EXISTS media_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT NOT NULL REFERENCES r2_media_assets(r2_key) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('article', 'food', 'herb', 'protocol', 'condition')),
  entity_slug TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('cover', 'inline', 'diagram')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(r2_key, entity_type, entity_slug, role)
);

CREATE INDEX IF NOT EXISTS idx_media_usage_role_key ON media_usage_log(role, r2_key);
CREATE INDEX IF NOT EXISTS idx_media_usage_entity ON media_usage_log(entity_type, entity_slug);

-- 4. Bảng Từ điển chạm-để-xem (Inline Glossary cho useArticleEnhancer)
CREATE TABLE IF NOT EXISTS glossary_terms (
  slug TEXT PRIMARY KEY,
  term TEXT NOT NULL UNIQUE,
  definition TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('macrobiotics', 'eastern_medicine', 'western_medicine', 'lifestyle', 'safety')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO glossary_terms (slug, term, definition, category) VALUES
('quan-binh-am-duong', 'Quân bình Âm–Dương', 'Trạng thái hài hòa giữa các yếu tố làm mát/giãn nở (Âm) và làm ấm/co rút (Dương) trong ăn uống và sinh hoạt hằng ngày.', 'eastern_medicine'),
('cau-so-3', 'Câu số 3', 'Nhóm thực phẩm có tính cực Âm, nhiều đường tinh luyện, hóa chất hoặc dễ gây mất quân bình nên tạm giảm khi cơ thể đang yếu.', 'macrobiotics'),
('cau-so-5', 'Câu số 5', 'Nhóm thực phẩm tự nhiên gần trạng thái quân bình (ngũ cốc nguyên cám, rau củ bản địa, đậu hạt, cá nhỏ) nên ưu tiên hằng ngày.', 'macrobiotics'),
('thuc-duong-hien-dai', 'Thực dưỡng hiện đại', 'Lối sống ăn uống quân bình linh hoạt, kết hợp ngũ cốc, rau củ và 10–20% đạm tự nhiên dễ tiêu, không cực đoan như ăn muối mè kéo dài.', 'macrobiotics'),
('chao-nano', 'Cháo Nano', 'Cháo gạo lứt nấu bằng nồi áp suất kỹ và rây mịn phần kem cháo, giúp người tiêu hóa kém hấp thu nhẹ nhàng hơn.', 'macrobiotics'),
('giac-ngu-gio-vang', 'Giấc ngủ Giờ Vàng', 'Khung giờ 22:00–02:00, khi hormone Melatonin tăng cao hỗ trợ phục hồi tế bào, miễn dịch và cân bằng thần kinh.', 'lifestyle'),
('hit-tho-co-hoanh', 'Hít thở cơ hoành', 'Kỹ thuật thở sâu bằng bụng theo 4 thì (Hít – Giữ – Thở – Nghỉ) giúp kích hoạt hệ thần kinh phó giao cảm và giảm căng thẳng.', 'lifestyle'),
('tro-phuong', 'Trợ phương', 'Các sản phẩm thảo dược hoặc thực phẩm hỗ trợ tạm thời song song với lối sống quân bình; không phải thuốc thay thế điều trị y khoa.', 'safety'),
('ymyl', 'YMYL', 'Viết tắt của Your Money or Your Life — nhóm nội dung sức khỏe cần độ chính xác, trung thực và cảnh báo an toàn y khoa cao nhất.', 'safety'),
('dau-hieu-co-do', 'Dấu hiệu cờ đỏ', 'Các triệu chứng cấp tính nguy hiểm (đau ngực, khó thở, yếu liệt, sốt cao co giật...) đòi hỏi đến cơ sở y tế cấp cứu ngay.', 'western_medicine'),
('chuan-tga', 'Chuẩn TGA', 'Hệ thống quản lý và kiểm định dược phẩm, thực phẩm bảo vệ sức khỏe nghiêm ngặt của Cơ quan Quản lý Dược phẩm Úc.', 'western_medicine'),
('amygdalin', 'Amygdalin', 'Hợp chất tự nhiên có trong hạt mơ đắng có thể chuyển hóa thành cyanide trong cơ thể, tiềm ẩn nguy cơ ngộ độc nếu dùng sai cách.', 'safety'),
('vitamin-b12', 'Vitamin B12', 'Vi chất thiết yếu tạo hồng cầu và bảo vệ dây thần kinh, chủ yếu có trong thực phẩm nguồn gốc động vật; người ăn chay chặt dễ thiếu.', 'western_medicine'),
('nhip-sinh-hoc', 'Nhịp sinh học', 'Đồng hồ sinh học 24 giờ điều khiển giấc ngủ, tiêu hóa, thân nhiệt và nội tiết tố theo chu kỳ sáng – tối tự nhiên.', 'western_medicine'),
('van-lo', 'Vấn lộ', '4 nguyên tắc cốt lõi giúp người mới định hướng lối sống thuận tự nhiên một cách tỉnh táo, không cực đoan và tự lắng nghe cơ thể.', 'macrobiotics');

-- 5. Bảng Biểu đồ SVG chuẩn hóa (Shortcode [diagram slug="..." format="svg"])
CREATE TABLE IF NOT EXISTS diagrams (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'svg' CHECK (format IN ('svg', 'webp')),
  pillar_group TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO diagrams (slug, title, caption, alt_text, format, pillar_group) VALUES
('dia-4-goc-nhin', 'Sơ đồ 4 Góc Nhìn Hợp Nhất', 'Sự bổ trợ giữa Tây y, Đông y, Thực dưỡng hiện đại và Kinh nghiệm ông bà.', 'Biểu đồ vòng tròn giao thoa 4 góc nhìn chăm sóc sức khỏe', 'svg', 'pillar-1'),
('dia-cap-tinh-vs-man-tinh', 'Phân luồng Cấp tính vs. Mạn tính', 'Khi nào cần cấp cứu Tây y ngay và khi nào dưỡng bệnh mạn tính bằng lối sống.', 'Lưu đồ phân biệt tình huống cấp tính và mạn tính kèm dấu hiệu cờ đỏ', 'svg', 'pillar-1'),
('dia-thap-ti-le-bua-an', 'Đĩa ăn Quân bình Hiện đại', 'Tỷ lệ tham khảo: 50% Ngũ cốc nguyên cám – 35% Rau củ – 15% Đạm tự nhiên.', 'Biểu đồ đĩa ăn thực dưỡng hiện đại không cực đoan', 'svg', 'pillar-1'),
('dia-pho-am-duong-bep-viet', 'Phổ Âm – Quân Bình – Dương trong bếp Việt', 'Định vị nhanh nhóm thực phẩm tính mát, quân bình và tính ấm.', 'Thước đo phổ Âm Dương của thực phẩm quen thuộc tại Việt Nam', 'svg', 'pillar-1'),
('dia-6-dau-hieu-tu-soi', '6 Dấu hiệu Tự theo dõi Sức khỏe', '6 chỉ dấu đơn giản mỗi sáng: giấc ngủ, tiêu hóa, phân, nước tiểu, năng lượng, tâm trạng.', 'Infographic 6 dấu hiệu tự lắng nghe cơ thể hằng ngày', 'svg', 'pillar-1'),
('dia-b12-sat-thuc-duong', 'Phòng thiếu Vitamin B12 & Sắt', 'So sánh nguồn vi chất giữa ăn số 7 cực đoan và thực dưỡng hiện đại có cá nhỏ, tảo.', 'Biểu đồ đối chiếu nguồn cung cấp sắt và vitamin B12', 'svg', 'pillar-1'),
('dia-bang-cau-3-vs-cau-5', 'Ma trận Câu số 3 ↔ Câu số 5', 'Bảng đối chiếu nhanh nhóm nên tạm giảm và nhóm nên ưu tiên khi đi chợ.', 'Ma trận so sánh thực phẩm Câu 3 và Câu 5', 'svg', 'pillar-2'),
('dia-quy-trinh-gao-lut-chao-nano', 'Quy trình Nấu Gạo lứt & Cháo Nano', '4 bước ngâm vừa đủ, nấu áp suất và rây mịn để dễ tiêu hóa.', 'Lưu đồ 4 bước nấu gạo lứt mềm dẻo và Cháo Nano áp suất', 'svg', 'pillar-2'),
('dia-len-men-vi-sinh', 'Thực phẩm Lên men & Hệ vi sinh', 'Vai trò của Natto, Miso, Tamari tự nhiên và cách nêm giữ lợi khuẩn.', 'Sơ đồ tác động của đậu tương lên men tự nhiên lên đường ruột', 'svg', 'pillar-2'),
('dia-dong-ho-sinh-hoc-24h', 'Đồng hồ Sinh học 24h (Tây y ↔ Đông y)', 'Giao thoa giữa chu kỳ Melatonin/Cortisol và khung giờ tạng phủ Đông y.', 'Biểu đồ đồng hồ sinh học 24 giờ kết hợp Tây y và Đông y', 'svg', 'pillar-3'),
('dia-quy-tac-4-tieng-truoc-ngu', 'Trục thời gian 18:00 → 22:00 → 02:00', 'Ăn tối trước 18h giúp dạ dày hoàn tất tiêu hóa trước Giấc ngủ Giờ Vàng.', 'Trục thời gian quy tắc ăn tối cách giờ ngủ 4 tiếng', 'svg', 'pillar-3'),
('dia-tho-co-hoanh-4-thi', 'Hít thở Cơ hoành 4 thì', '4 nhịp Hít phình bụng – Giữ êm – Thở xẹp bụng – Nghỉ thả lỏng.', 'Sơ đồ 4 thì luyện thở cơ hoành giúp thư giãn thần kinh', 'svg', 'pillar-3'),
('dia-nang-sang-vitamin-d3', 'Nắng sáng Vitamin D3 & 10.000 bước', 'Khung giờ phơi nắng an toàn và phân bổ vận động nhẹ trong ngày.', 'Biểu đồ khung giờ tổng hợp Vitamin D3 tự nhiên và đi bộ', 'svg', 'pillar-3'),
('dia-lo-trinh-3-cot-chuyen-hoa', 'Lộ trình 3 Cột Chuyển hóa', 'Phối hợp mâm cơm Câu 5, vận động và theo dõi chỉ số mỡ máu – đường huyết.', 'Sơ đồ 3 cột chăm sóc sức khỏe chuyển hóa', 'svg', 'pillar-4'),
('dia-xu-tri-huyet-ap-mua-lanh', 'Chăm sóc Huyết áp Mùa lạnh', 'Giữ ấm, ăn nhạt quân bình, uống thuốc đều và nhận diện cờ đỏ.', 'Sơ đồ bảo vệ huyết áp an toàn khi trời lạnh', 'svg', 'pillar-4'),
('dia-thang-bac-tpcn-vs-thuoc', '3 Tầng Chăm sóc Sức khỏe', 'Thứ tự ưu tiên: Bữa ăn & Lối sống → Trợ phương thảo dược → Thuốc điều trị.', 'Thang phân biệt thực phẩm, trợ phương và thuốc điều trị', 'svg', 'pillar-5'),
('dia-doc-nhan-tga-uc', 'Cách đọc 5 mục trên nhãn Dược thảo Úc', 'Kiểm tra mã AUST L, thành phần định lượng, liều dùng, cảnh báo và hạn sử dụng.', 'Infographic hướng dẫn đọc nhãn dược thảo Úc chuẩn TGA', 'svg', 'pillar-5'),
('dia-canh-bao-tuong-tac-doc-tinh', 'Cảnh báo Tương tác & Độc tính cao', 'Nhóm cần hỏi bác sĩ trước khi dùng thảo dược và vùng đỏ Amygdalin.', 'Bảng cảnh báo an toàn tương tác thuốc và độc tính hạt mơ đắng', 'svg', 'pillar-5');

-- 6. Covering Indexes tối ưu hóa Cloudflare D1 (giảm mạnh rows_read trên gói Free)
CREATE INDEX IF NOT EXISTS idx_articles_status_pub
  ON articles(status, published_at DESC, slug);

CREATE INDEX IF NOT EXISTS idx_food_status_slug
  ON food_items(recommendation_status, slug);

CREATE INDEX IF NOT EXISTS idx_herbs_risk_slug
  ON australian_herbs(risk_level, slug);

CREATE INDEX IF NOT EXISTS idx_funnel_clicks_cta_time
  ON funnel_click_events(cta_slug, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_jobs_queue
  ON ai_editorial_jobs(workflow_status, scheduled_for ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_seo_geo_llms
  ON seo_geo_metadata(is_indexable, llms_txt_priority DESC, canonical_path);