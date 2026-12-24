INSERT OR IGNORE INTO authors (id, slug, display_name, role_title, bio) VALUES ('author-bbt', 'ban-bien-tap-chualanh', 'Ban Biên Tập chualanh.net', 'Ban Biên Tập Chuyên Môn', 'Đội ngũ biên tập độc lập xây dựng thư viện lối sống thuận tự nhiên chuẩn minh bạch YMYL.');
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-triet-ly', 'nen-tang-triet-ly', 'Nền tảng triết lý', 'Hệ quy chiếu 4 góc nhìn kết hợp Tây y, Đông y, Thực dưỡng hiện đại và kinh nghiệm bếp Việt.', 1);
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-thuc-duong', 'thuc-duong-hien-dai', 'Thực dưỡng hiện đại', 'Nguyên lý quân bình Âm – Dương trong bữa cơm hằng ngày, phân nhóm thực phẩm Câu 3 và Câu 5.', 2);
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-thuc-pham', 'thuc-pham-quan-binh', 'Thực phẩm quân bình', 'Kỹ thuật chế biến ngũ cốc nguyên cám, thực phẩm lên men và rau gia vị vườn nhà an toàn.', 3);
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-nhip-sinh-hoc', 'loi-song-sinh-hoc', 'Nhịp sinh học & Thói quen', 'Giấc ngủ Giờ Vàng 22h–02h, thở cơ hoành 4 thì, nắng sáng và vận động phục hồi.', 4);
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-benh-ly', 'benh-ly-tham-khao', 'Bệnh lý tham khảo (YMYL)', 'Điều chỉnh lối sống an toàn đồng hành cùng bác sĩ chuyên khoa theo từng hệ cơ quan.', 5);
INSERT OR IGNORE INTO article_categories (id, slug, name, description, sort_order) VALUES ('cat-duoc-thao', 'duoc-thao-uc', 'Dược thảo Úc tham khảo', 'Hồ sơ thảo mộc Úc chuẩn TGA, tương tác thuốc và cảnh báo độc tính cao.', 6);

CREATE TABLE IF NOT EXISTS content_queue (
  id TEXT PRIMARY KEY,
  topic_title TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES article_categories(id),
  target_keywords TEXT NOT NULL DEFAULT '',
  risk_level TEXT NOT NULL DEFAULT 'moderate_ymyl' CHECK (risk_level IN ('low', 'moderate_ymyl', 'high_toxicity_risk')),
  priority INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'done', 'failed', 'skipped')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto_ideation', 'seed_wave3')),
  article_slug TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS content_worker_runs (
  id TEXT PRIMARY KEY,
  run_date_ict TEXT NOT NULL,
  trigger_source TEXT NOT NULL DEFAULT 'cron' CHECK (trigger_source IN ('cron', 'manual')),
  queue_id TEXT,
  article_slug TEXT,
  status TEXT NOT NULL CHECK (status IN ('success', 'skipped_quota', 'skipped_locked', 'failed')),
  publish_status TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  blocker_count INTEGER NOT NULL DEFAULT 0,
  warning_count INTEGER NOT NULL DEFAULT 0,
  audit_summary_json TEXT NOT NULL DEFAULT '{}',
  image_provider TEXT,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_content_queue_status_priority ON content_queue(status, priority ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_content_queue_category ON content_queue(category_id, status);
CREATE INDEX IF NOT EXISTS idx_content_worker_runs_date_status ON content_worker_runs(run_date_ict, status, created_at DESC);

INSERT OR IGNORE INTO content_queue (id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source) VALUES
('q-w3-01', 'Nguyên lý tự cân bằng nội môi (Homeostasis): Cơ thể tự điều chỉnh đường huyết, thân nhiệt và giấc ngủ thế nào?', 'chua-lanh-tu-nhien', 'cat-triet-ly', 'can bang noi moi, homeostasis, tu phuc hoi co the, loi song thuan tu nhien', 'moderate_ymyl', 10, 'queued', 'seed_wave3'),
('q-w3-02', 'Cách chuyển sang bữa sáng ấm bụng ít đường tinh luyện trong 14 ngày không bị mệt hay hạ đường huyết', 'thuc-duong-hien-dai', 'cat-thuc-duong', 'bua sang am bung, thuc duong hien dai, giam duong tinh luyen, cau 5', 'moderate_ymyl', 20, 'queued', 'seed_wave3'),
('q-w3-03', 'Kỹ thuật ngâm, nấu và phối đậu đỗ nguyên hạt giúp giảm đầy hơi và tăng hấp thu khoáng chất', 'thuc-pham-quan-binh', 'cat-thuc-pham', 'ngam dau giam day hoi, phytic acid, thuc pham quan binh, dam thuc vat', 'low', 30, 'queued', 'seed_wave3'),
('q-w3-04', 'Ánh sáng buổi sáng sớm và đồng hồ sinh học trung tâm (SCN): 15 phút đầu ngày định hình giấc ngủ đêm', 'loi-song-sinh-hoc', 'cat-nhip-sinh-hoc', 'anh sang buoi sang, nhip sinh hoc scn, melatonin, ngu gio vang', 'low', 40, 'queued', 'seed_wave3'),
('q-w3-05', 'Gan nhiễm mỡ không do rượu (MASLD): Điều chỉnh bữa cơm, vận động sau ăn và ranh giới theo dõi men gan', 'benh-ly-tham-khao', 'cat-benh-ly', 'gan nhiem mo masld, loi song bao ve gan, chi so men gan, ymyl', 'moderate_ymyl', 50, 'queued', 'seed_wave3'),
('q-w3-06', 'Cảnh báo độc tính cây Ma hoàng (Ephedra) và thảo mộc giảm cân chứa Ephedrine: Nguy cơ đột quỵ và rối loạn nhịp tim', 'duoc-thao-uc', 'cat-duoc-thao', 'canh bao ma hoang ephedra, ephedrine doc tinh tim mach, an toan thao moc tga', 'high_toxicity_risk', 60, 'queued', 'seed_wave3');
