-- =============================================================================
-- Migration 0017: Hàng đợi & Nhật ký chạy Worker Viết Bài Tự Động (chualanh-content-worker)
-- Database: chualanh-db (37341aeb-1f95-4c6c-93f8-2a710e685619)
-- =============================================================================

CREATE TABLE IF NOT EXISTS content_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_title TEXT NOT NULL,
  slug_hint TEXT UNIQUE,
  category_slug TEXT NOT NULL,
  target_keywords_json TEXT NOT NULL DEFAULT '[]',
  risk_level TEXT NOT NULL DEFAULT 'moderate_ymyl' CHECK (risk_level IN ('moderate_ymyl', 'high_toxicity_risk')),
  priority INTEGER NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'pending_review', 'published', 'failed')),
  article_slug TEXT,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  FOREIGN KEY (category_slug) REFERENCES categories(slug)
);

CREATE INDEX IF NOT EXISTS idx_content_queue_status_priority
  ON content_queue(status, priority ASC, id ASC);

CREATE TABLE IF NOT EXISTS content_worker_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_date_ict TEXT NOT NULL,
  trigger_source TEXT NOT NULL DEFAULT 'cron',
  queue_id INTEGER,
  article_slug TEXT,
  model_used TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  audit_blockers INTEGER NOT NULL DEFAULT 0,
  audit_warnings INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'skipped_quota', 'skipped_lock')),
  notes TEXT,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_content_worker_runs_date_status
  ON content_worker_runs(run_date_ict, status);

-- Seed 6 chủ đề mẫu Wave 3 (khớp chính xác 6 trụ cột trong bảng categories)
INSERT OR IGNORE INTO content_queue (topic_title, slug_hint, category_slug, target_keywords_json, risk_level, priority) VALUES
  ('Phân biệt mệt mỏi sinh lý và mệt mỏi mạn tính cần đi khám sớm', 'phan-biet-met-moi-sinh-ly-va-met-moi-man-tinh-can-di-kham', 'chua-lanh-tu-nhien', '["mệt mỏi mạn tính","khám sức khỏe tổng quát","dấu hiệu cảnh báo mệt mỏi"]', 'moderate_ymyl', 10),
  ('Cách xây dựng đĩa ăn cân bằng cho người làm ca đêm tránh rối loạn chuyển hóa', 'dia-an-can-bang-cho-nguoi-lam-ca-dem-tranh-roi-loan-chuyen-hoa', 'thuc-duong-hien-dai', '["dinh dưỡng làm ca đêm","nhịp sinh học ăn uống","rối loạn chuyển hóa"]', 'moderate_ymyl', 20),
  ('Gừng, nghệ và quế trong bếp Việt: liều ẩm thực an toàn và lưu ý người uống thuốc chống đông', 'gung-nghe-que-trong-bep-viet-lieu-am-thuc-va-luu-y-chong-dong', 'thuc-pham-quan-binh', '["gừng nghệ quế","tương tác thuốc chống đông","gia vị bếp Việt"]', 'moderate_ymyl', 30),
  ('Hạ huyết áp nhẹ sau tập luyện và quy tắc giãn cơ 5 phút hạ nhịp tim an toàn', 'ha-huyet-ap-nhe-sau-tap-luyen-va-quy-tac-gian-co-5-phut', 'loi-song-sinh-hoc', '["giãn cơ sau tập","hạ nhịp tim an toàn","huyết áp và vận động"]', 'moderate_ymyl', 40),
  ('Viêm mũi dị ứng theo mùa tại Việt Nam: kiểm soát mạt bụi và rửa mũi nước muối đúng cách', 'viem-mui-di-ung-theo-mua-kiem-soat-mat-bui-va-rua-mui', 'benh-ly-tham-khao', '["viêm mũi dị ứng","rửa mũi nước muối sinh lý","kiểm soát mạt bụi"]', 'moderate_ymyl', 50),
  ('Cảnh báo tương tác nguy hiểm của cỏ ban âu (St. John''s Wort) với thuốc kê đơn', 'canh-bao-tuong-tac-co-ban-au-st-johns-wort-voi-thuoc-ke-don', 'duoc-thao-uc', '["St John Wort tương tác thuốc","CYP3A4 thảo dược","an toàn dược thảo"]', 'high_toxicity_risk', 60);
