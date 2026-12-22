-- ============================================================================
-- chualanh.net — Cloudflare D1 Schema (22 Tables + FTS5 Search Index)
-- Author: Ban Biên Tập chualanh.net
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Cài đặt toàn trang
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 2. Tác giả / Hội đồng Biên tập
CREATE TABLE IF NOT EXISTS authors (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  bio TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 3. Danh mục bài viết
CREATE TABLE IF NOT EXISTS article_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0
);

-- 4. Thực phẩm Thực dưỡng (Câu số 3 & Câu số 5)
CREATE TABLE IF NOT EXISTS food_items (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_unsigned TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('prefer_q5', 'avoid_q3', 'conditional')),
  yin_yang_score TEXT NOT NULL CHECK (yin_yang_score IN ('strongly_yin', 'yin', 'balanced', 'yang', 'strongly_yang')),
  food_group TEXT NOT NULL,
  summary TEXT NOT NULL,
  cooking_tip TEXT NOT NULL,
  caution_note TEXT,
  image_url TEXT,
  cta_slug TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 5. Dược thảo Úc tham khảo
CREATE TABLE IF NOT EXISTS australian_herbs (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_unsigned TEXT NOT NULL,
  english_name TEXT NOT NULL,
  organ_system TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'moderate_caution', 'high_toxicity_risk')),
  reference_price_vnd INTEGER DEFAULT 0,
  summary TEXT NOT NULL,
  usage_guide TEXT NOT NULL,
  safety_warning TEXT NOT NULL,
  image_url TEXT,
  cta_slug TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 6. Phác đồ lối sống & quân bình (7 bước, Ngủ giờ vàng, Thở cơ hoành)
CREATE TABLE IF NOT EXISTS healing_protocols (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  title_unsigned TEXT NOT NULL,
  category TEXT NOT NULL,
  duration_days INTEGER DEFAULT 7,
  summary TEXT NOT NULL,
  geo_direct_answer TEXT NOT NULL,
  image_url TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 7. Các bước thực hành trong Phác đồ
CREATE TABLE IF NOT EXISTS protocol_steps (
  id TEXT PRIMARY KEY,
  protocol_id TEXT NOT NULL REFERENCES healing_protocols(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  action_detail TEXT NOT NULL,
  time_window TEXT,
  habit_key TEXT NOT NULL
);

-- 8. Tình trạng sức khỏe / Bệnh lý tham khảo (YMYL Educational Only)
CREATE TABLE IF NOT EXISTS health_conditions (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_unsigned TEXT NOT NULL,
  organ_system TEXT NOT NULL,
  summary TEXT NOT NULL,
  geo_direct_answer TEXT NOT NULL,
  lifestyle_focus TEXT NOT NULL,
  medical_disclaimer TEXT NOT NULL,
  cta_slug TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 9. Liên kết Bệnh lý tham khảo <-> Phác đồ
CREATE TABLE IF NOT EXISTS condition_protocol_links (
  condition_id TEXT NOT NULL REFERENCES health_conditions(id) ON DELETE CASCADE,
  protocol_id TEXT NOT NULL REFERENCES healing_protocols(id) ON DELETE CASCADE,
  relevance_note TEXT,
  PRIMARY KEY (condition_id, protocol_id)
);

-- 10. Bài viết tri thức & Habit OS
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  title_unsigned TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES article_categories(id),
  author_id TEXT NOT NULL REFERENCES authors(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'archived')),
  excerpt TEXT NOT NULL,
  geo_direct_answer TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  micro_habit_swap_json TEXT NOT NULL,
  reading_time_min INTEGER DEFAULT 5,
  cover_image_url TEXT,
  cta_slug TEXT,
  ymyl_verified INTEGER DEFAULT 1,
  published_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 11. Đơn vị tri thức cốt lõi (Nguồn Grounding chống ảo giác cho AI)
CREATE TABLE IF NOT EXISTS knowledge_units (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  topic TEXT NOT NULL,
  pillar_slug TEXT NOT NULL,
  statement TEXT NOT NULL,
  practical_habit TEXT NOT NULL,
  safety_boundary TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 12. Đích bán hàng Phễu Đại Dương Sâu (Đổi 1 nơi cập nhật toàn site)
CREATE TABLE IF NOT EXISTS funnel_destinations (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  base_url TEXT NOT NULL,
  default_utm_source TEXT DEFAULT 'chualanh.net',
  default_utm_medium TEXT DEFAULT 'editorial_funnel',
  description TEXT,
  is_active INTEGER DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 13. Ánh xạ CTA ngữ cảnh (/go/:ctaSlug)
CREATE TABLE IF NOT EXISTS funnel_cta_mappings (
  id TEXT PRIMARY KEY,
  cta_slug TEXT UNIQUE NOT NULL,
  destination_id TEXT NOT NULL REFERENCES funnel_destinations(id),
  path_suffix TEXT DEFAULT '',
  utm_campaign TEXT NOT NULL,
  utm_content TEXT DEFAULT '',
  headline TEXT NOT NULL,
  subcopy TEXT NOT NULL,
  button_label TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  is_enabled INTEGER DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 14. Nhật ký lượt nhấp Phễu (Ghi bất đồng bộ qua ctx.waitUntil)
CREATE TABLE IF NOT EXISTS funnel_click_events (
  id TEXT PRIMARY KEY,
  cta_slug TEXT NOT NULL,
  destination_id TEXT NOT NULL,
  referrer_path TEXT,
  user_agent_group TEXT,
  clicked_at TEXT DEFAULT (datetime('now'))
);

-- 15. Metadata chuẩn SEO + GEO (Schema.org + llms.txt + FAQ)
CREATE TABLE IF NOT EXISTS seo_geo_metadata (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_slug TEXT NOT NULL,
  route_path TEXT UNIQUE NOT NULL,
  meta_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  geo_direct_answer TEXT NOT NULL,
  schema_type TEXT NOT NULL DEFAULT 'Article',
  faq_json TEXT DEFAULT '[]',
  llms_txt_priority INTEGER DEFAULT 50,
  is_indexable INTEGER DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 16. Trụ cột nội dung cho AI Content Factory
CREATE TABLE IF NOT EXISTS ai_content_pillars (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  objective TEXT NOT NULL,
  target_cta_slug TEXT,
  forbidden_claims_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1
);

-- 17. Mẫu Prompt chuẩn hóa cho Pipeline 6 bước
CREATE TABLE IF NOT EXISTS ai_prompt_templates (
  id TEXT PRIMARY KEY,
  step_name TEXT UNIQUE NOT NULL,
  system_prompt TEXT NOT NULL,
  user_prompt_template TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 18. Hàng đợi công việc AI viết bài (Chạy tay hoặc Cron 0 1 * * *)
CREATE TABLE IF NOT EXISTS ai_editorial_jobs (
  id TEXT PRIMARY KEY,
  pillar_id TEXT NOT NULL REFERENCES ai_content_pillars(id),
  topic_title TEXT NOT NULL,
  target_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'pending_human_review', 'published', 'failed')),
  ymyl_check_passed INTEGER DEFAULT 0,
  ymyl_report_json TEXT DEFAULT '{}',
  generated_article_id TEXT,
  error_message TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 19. Nhật ký chi tiết 6 bước của mỗi AI Job
CREATE TABLE IF NOT EXISTS ai_job_step_logs (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES ai_editorial_jobs(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok', 'warn', 'error')),
  output_summary TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 20. Quản lý tài sản hình ảnh R2 (chualanh-r2)
CREATE TABLE IF NOT EXISTS r2_media_assets (
  id TEXT PRIMARY KEY,
  object_key TEXT UNIQUE NOT NULL,
  public_url TEXT NOT NULL,
  entity_type TEXT DEFAULT 'article',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  alt_text TEXT DEFAULT '',
  uploaded_at TEXT DEFAULT (datetime('now'))
);

-- 21. Nhật ký kiểm toán quản trị CMS
CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  actor TEXT DEFAULT 'admin_token',
  created_at TEXT DEFAULT (datetime('now'))
);

-- 22. Chỉ mục tìm kiếm toàn văn tiếng Việt không dấu (< 50ms)
CREATE VIRTUAL TABLE IF NOT EXISTS search_index_fts USING fts5(
  entity_id UNINDEXED,
  entity_type UNINDEXED,
  slug UNINDEXED,
  title,
  title_unsigned,
  excerpt,
  body_unsigned
);

CREATE INDEX IF NOT EXISTS idx_foods_classification ON food_items(classification);
CREATE INDEX IF NOT EXISTS idx_herbs_risk ON australian_herbs(risk_level);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_funnel_clicks_date ON funnel_click_events(clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_seo_priority ON seo_geo_metadata(llms_txt_priority DESC);
