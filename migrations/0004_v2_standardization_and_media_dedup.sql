-- ============================================================================
-- Migration 0004: chualanh.net v2.0 Standardization, Media Dedup & D1 Indexes
-- Safe additive migration compatible with 0001_init.sql -> 0003_glossary_and_diagrams.sql
-- ============================================================================

-- 1. Health-sensitive flag for Pillar 4 (Organ Systems) & Pillar 5 (Australian Herbs)
--    Triggers dual top+bottom YMYL disclaimer banners and heightened editorial review.
ALTER TABLE articles ADD COLUMN health_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (health_sensitive IN (0, 1));

-- 2. Layer-1 Media Deduplication: SHA-256 content hash + dimensions on r2_media_assets
ALTER TABLE r2_media_assets ADD COLUMN content_hash TEXT;
ALTER TABLE r2_media_assets ADD COLUMN width INTEGER;
ALTER TABLE r2_media_assets ADD COLUMN height INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS idx_r2_media_content_hash
  ON r2_media_assets(content_hash)
  WHERE content_hash IS NOT NULL;

-- 3. Layer-2 Media Deduplication: Editorial Cover Lock (1-1) & Usage Tracking
CREATE TABLE IF NOT EXISTS media_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('cover', 'inline', 'diagram')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(r2_key, entity_type, entity_id, role)
);

CREATE INDEX IF NOT EXISTS idx_media_usage_r2_key ON media_usage_log(r2_key);
CREATE INDEX IF NOT EXISTS idx_media_usage_entity ON media_usage_log(entity_type, entity_id);

-- 4. 6 Covering Indexes for Cloudflare D1 Free Plan (minimize rows_read per query)
CREATE INDEX IF NOT EXISTS idx_articles_published_list
  ON articles(status, published_at DESC, slug, title, category_id, reading_time_min, cover_image_url, health_sensitive);

CREATE INDEX IF NOT EXISTS idx_foods_class_name
  ON food_items(classification, name_unsigned, slug, yin_yang_score);

CREATE INDEX IF NOT EXISTS idx_herbs_risk_system
  ON australian_herbs(risk_level, organ_system, name_unsigned, slug);

CREATE INDEX IF NOT EXISTS idx_seo_entity_route
  ON seo_geo_metadata(entity_type, entity_slug, route_path, llms_txt_priority DESC);

CREATE INDEX IF NOT EXISTS idx_funnel_clicks_cta_date
  ON funnel_click_events(cta_slug, clicked_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_jobs_status_updated
  ON ai_editorial_jobs(status, updated_at DESC, pillar_id);

-- 5. Expanded v2 Glossary Terms (INSERT OR IGNORE keeps existing 0003 rows intact)
INSERT OR IGNORE INTO glossary_terms (id, slug, term, short_definition, pillar_slug, related_route) VALUES
('gl-16', 'quan-binh-am-duong', 'Quân bình Âm – Dương', 'Trạng thái hài hòa giữa nhóm thực phẩm và sinh hoạt thiên lạnh (Âm) và thiên nóng (Dương), giúp cơ thể ấm bụng, ngủ sâu và tỉnh táo bền vững.', 'triet-ly-loi-song-4-goc-nhin', '/trac-nghiem'),
('gl-17', 'thuc-duong-hien-dai', 'Thực dưỡng hiện đại', 'Cách ăn thực dưỡng linh hoạt, kết hợp gạo lứt nguyên cám, rau củ rễ theo mùa, đủ đạm sạch và theo dõi chỉ số y khoa thay vì ăn kiêng cực đoan.', 'thuc-duong-cau-3-cau-5', '/thuc-pham'),
('gl-18', 'tro-phuong', 'Trợ phương', 'Các hỗ trợ phụ trợ (món ăn bài thuốc nhẹ, chườm ấm, trà thảo mộc) giúp cơ thể dễ chịu hơn trong quá trình điều chỉnh lối sống, không thay thế điều trị y khoa.', 'triet-ly-loi-song-4-goc-nhin', '/phac-do'),
('gl-19', 'ymyl', 'YMYL', 'Your Money or Your Life — chuẩn nội dung sức khỏe đòi hỏi tính chính xác cao, minh bạch ranh giới an toàn và không đưa lời hứa chữa bệnh cực đoan.', 'triet-ly-loi-song-4-goc-nhin', '/quy-chuan-bien-tap'),
('gl-20', 'dau-hieu-co-do', 'Dấu hiệu cờ đỏ', 'Các triệu chứng cảnh báo nguy hiểm (đau ngực, khó thở, yếu liệt, nôn/tiêu ra máu, sụt cân không rõ nguyên nhân) cần đi khám hoặc cấp cứu ngay.', 'cham-soc-theo-he-co-quan', '/benh-ly'),
('gl-21', 'chuan-tga', 'Chuẩn TGA', 'Hệ thống quản lý dược phẩm và thực phẩm bổ sung của Cơ quan Quản lý Dược phẩm Úc (Therapeutic Goods Administration), kiểm soát nghiêm ngặt nguồn gốc và nhãn an toàn.', 'duoc-thao-uc-va-an-toan', '/duoc-thao-uc'),
('gl-22', 'vitamin-b12', 'Vitamin B12', 'Vi chất thiết yếu cho hồng cầu và bao thần kinh; người ăn thuần thực vật dài ngày nên xét nghiệm định kỳ và bổ sung hợp lý theo tư vấn chuyên môn.', 'thuc-duong-cau-3-cau-5', '/thuc-pham'),
('gl-23', 'van-lo', 'Vấn lộ', 'Lắng nghe và quan sát phản hồi thực tế của cơ thể (giấc ngủ, tiêu hóa, năng lượng, xét nghiệm) để điều chỉnh lối sống phù hợp thay vì áp dụng rập khuôn.', 'triet-ly-loi-song-4-goc-nhin', '/trac-nghiem');

-- 6. Seed metadata for 18 Canonical SVG Diagrams (SVG bodies synced from canonicalDiagrams.ts via Admin/Worker)
INSERT OR IGNORE INTO diagrams (id, slug, title, caption, svg_content, pillar_slug) VALUES
('dia-01', 'dia-4-goc-nhin', 'Hệ Quy Chiếu 4 Góc Nhìn Thống Nhất — chualanh.net', 'Kết nối Tây y (giải phẫu & cờ đỏ), Đông y (Âm–Dương tạng phủ), Thực dưỡng hiện đại (Câu 5) và Kinh nghiệm bếp Việt.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Hệ Quy Chiếu 4 Góc Nhìn Thống Nhất</text></svg>', 'triet-ly-loi-song-4-goc-nhin'),
('dia-02', 'dia-thap-tu-phuc-hoi', 'Tháp 4 Tầng Nền Tảng Tự Phục Hồi Cơ Thể', 'Xây vững từ đáy tháp: Giấc ngủ & Hơi thở → Bữa ăn Câu 5 → Vận động & Tâm trí → Trợ phương tham khảo.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Tháp 4 Tầng Nền Tảng Tự Phục Hồi</text></svg>', 'triet-ly-loi-song-4-goc-nhin'),
('dia-03', 'dia-ranh-gioi-co-do', 'Đèn Giao Thông An Toàn — Khi Nào Tự Chăm Sóc, Khi Nào Đi Khám Ngay', 'Cẩm nang phân tầng 3 mức: Xanh (điều chỉnh lối sống), Vàng (hẹn khám sớm), Đỏ (cấp cứu y khoa ngay).', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">3 Mức Ranh Giới An Toàn Y Khoa (Cờ Đỏ)</text></svg>', 'triet-ly-loi-song-4-goc-nhin'),
('dia-04', 'dia-hieu-lam-thuc-duong', 'So Sánh Thực Dưỡng Cực Đoan vs Thực Dưỡng Hiện Đại', 'Phân biệt ăn số 7 cực đoan với Thực dưỡng hiện đại cân bằng bền vững.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Thực Dưỡng Cực Đoan vs. Thực Dưỡng Hiện Đại</text></svg>', 'triet-ly-loi-song-4-goc-nhin'),
('dia-05', 'dia-quang-pho-am-duong', 'Quang Phổ Âm – Dương Thực Phẩm Quanh Điểm Quân Bình', 'Minh họa thang chuyển từ Cực Âm (Câu 3) qua vùng Quân Bình (Câu 5) đến Cực Dương.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Quang Phổ Âm – Dương Thực Phẩm</text></svg>', 'thuc-duong-cau-3-cau-5'),
('dia-06', 'dia-dia-com-cau-5', 'Đĩa Cơm Thực Dưỡng Hiện Đại (50 / 30 / 15 / 5)', 'Cấu trúc đĩa ăn gia đình Việt: 50% ngũ cốc nguyên hạt, 30% rau củ rễ, 15% đạm lành, 5% lên men.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Đĩa Cơm Thực Dưỡng Hiện Đại (50/30/15/5)</text></svg>', 'thuc-duong-cau-3-cau-5'),
('dia-07', 'dia-lo-trinh-chuyen-gao-lut-4-tuan', 'Lộ Trình 4 Tuần Chuyển Đổi Sang Gạo Lứt Êm Bụng', 'Tăng tỷ lệ gạo lứt từ 25% → 50% → 75% → 100% kèm thời gian ngâm và số lần nhai kỹ.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Lộ Trình 4 Tuần Làm Quen Gạo Lứt Đỏ</text></svg>', 'thuc-duong-cau-3-cau-5'),
('dia-08', 'dia-co-che-nhai-ky-amylase', 'Cơ Chế Nhai Kỹ 30–50 Lần & Enzyme Amylase Tiêu Hóa', 'Nhai kỹ giúp nước bọt phân giải tinh bột ngay tại khoang miệng, giảm tải cho dạ dày.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Cơ Chế Nhai Kỹ &amp; Enzyme Amylase</text></svg>', 'thuc-duong-cau-3-cau-5'),
('dia-09', 'dia-thay-the-gia-vi-bep-viet', 'Bảng Chuyển Đổi Gia Vị Bếp Việt Lành Mạnh', 'Thay thế từng bước gia vị công nghiệp bằng gia vị lên men tự nhiên và độ ngọt từ rau củ hầm.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Nâng Cấp Tủ Gia Vị Bếp Việt</text></svg>', 'thuc-duong-cau-3-cau-5'),
('dia-10', 'dia-dong-ho-sinh-hoc-24h', 'Đồng Hồ Sinh Học 24 Giờ: Cortisol, Melatonin & Tiêu Hóa', 'Sắp xếp ăn tối trước 18h30, tắt ánh sáng xanh lúc 21h30 và ngủ trước 22h30.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Đồng Hồ Sinh Học 24 Giờ Thuận Tự Nhiên</text></svg>', 'nhip-sinh-hoc-thien-nhien'),
('dia-11', 'dia-tho-co-hoanh-4-thi', 'Chu Trình Hít Thở Cơ Hoành 4 Thì (4s – 2s – 6s – 2s)', 'Thở ra kéo dài 6 giây giúp kích hoạt thần kinh phó giao cảm, hạ nhịp tim và xoa dịu lo âu.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Chu Trình Hít Thở Cơ Hoành 4 Thì</text></svg>', 'nhip-sinh-hoc-thien-nhien'),
('dia-12', 'dia-tam-nang-an-toan-vn', 'Khung Giờ Tắm Nắng An Toàn & Hấp Thu Vitamin D Tại Việt Nam', 'Ưu tiên ánh nắng dịu buổi sáng 06:30–08:30 (15–20 phút), tránh nắng gắt UV cao 10:00–15:30.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Khung Giờ Tắm Nắng An Toàn Theo UV</text></svg>', 'nhip-sinh-hoc-thien-nhien'),
('dia-13', 'dia-truc-nao-ruot-stress', 'Trục Não – Ruột & Vòng Xoắn Căng Thẳng – Viêm Nhẹ', 'Căng thẳng kéo dài làm rối loạn nhu động ruột; thở chậm, ngủ sâu và thực phẩm lên men giúp làm dịu trục Não – Ruột.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Trục Não – Ruột &amp; Dây Phế Vị</text></svg>', 'nhip-sinh-hoc-thien-nhien'),
('dia-14', 'dia-so-do-tieu-hoa-trao-nguoc', 'Cơ Chế Trào Ngược Dạ Dày & 5 Điều Chỉnh Lối Sống Hằng Ngày', 'Khoảng nghỉ 3 tiếng sau bữa tối, kê cao đầu giường nhẹ 15–20° và nhai kỹ giúp giảm áp lực cơ thắt thực quản.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">5 Điểm Tựa Lối Sống Cho Trào Ngược Dạ Dày</text></svg>', 'cham-soc-theo-he-co-quan'),
('dia-15', 'dia-duong-huyet-an-theo-thu-tu', 'Thứ Tự Ăn 3 Bước Giúp Đường Huyết Sau Ăn Ổn Định Hơn', 'Ăn chất xơ (rau củ) → Đạm & chất béo lành → Tinh bột nguyên hạt sau cùng giúp làm phẳng đỉnh đường huyết.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Thứ Tự Ăn 3 Bước Ổn Định Đường Huyết</text></svg>', 'cham-soc-theo-he-co-quan'),
('dia-16', 'dia-giam-muoi-bao-ve-tim-than', 'Nguồn Natri Ẩn & Chiến Lược Giảm Muối Bảo Vệ Tim – Thận', 'Khuyến nghị WHO dưới 5g muối/ngày: giảm nước chấm mặn, đồ hộp và dùng vị ngọt tự nhiên từ rau củ.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">Ngưỡng Muối An Toàn (&lt;5g/Ngày)</text></svg>', 'cham-soc-theo-he-co-quan'),
('dia-17', 'dia-thang-an-toan-duoc-thao', 'Thang Phân Loại 3 Mức An Toàn Dược Thảo Úc (TGA)', 'Phân tách 3 cấp độ: Low, Moderate Caution và High Toxicity Risk (khóa CTA tuyệt đối).', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#1A4731">3 Cấp Độ An Toàn Dược Thảo Úc (TGA)</text></svg>', 'duoc-thao-uc-va-an-toan'),
('dia-18', 'dia-canh-bao-tuong-tac-doc-tinh', 'Cảnh Báo Tương Tác Dược Thảo – Thuốc Tây & Độc Tính Amygdalin', 'Minh họa 4 nhóm thuốc nhạy cảm tương tác và cảnh báo ngộ độc Cyanide từ hạt mơ đắng.', '<svg viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg"><rect width="720" height="120" rx="12" fill="#FAF8F5" stroke="#E2DDD2"/><text x="360" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#9F2B2B">Cảnh Báo Tương Tác Thuốc &amp; Độc Tính Cao</text></svg>', 'duoc-thao-uc-va-an-toan');
