-- ============================================================================
-- Migration 0002: Grounding traceability, Editorial Review metadata & Funnel index
-- ============================================================================

CREATE TABLE IF NOT EXISTS content_sources (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  source_type TEXT NOT NULL DEFAULT 'reference',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS article_knowledge_links (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  knowledge_unit_code TEXT NOT NULL,
  PRIMARY KEY (article_id, knowledge_unit_code)
);

ALTER TABLE articles ADD COLUMN reviewed_by_note TEXT DEFAULT 'Ban Biên Tập chualanh.net đã rà soát chuẩn YMYL';
ALTER TABLE articles ADD COLUMN reviewed_at TEXT;
ALTER TABLE articles ADD COLUMN source_ku_codes_json TEXT DEFAULT '[]';

ALTER TABLE australian_herbs ADD COLUMN reviewed_by_note TEXT DEFAULT 'Đối chiếu danh mục an toàn thảo mộc';
ALTER TABLE australian_herbs ADD COLUMN reviewed_at TEXT;

ALTER TABLE health_conditions ADD COLUMN reviewed_by_note TEXT DEFAULT 'Rà soát ranh giới giáo dục lối sống YMYL';
ALTER TABLE health_conditions ADD COLUMN reviewed_at TEXT;

CREATE INDEX IF NOT EXISTS idx_funnel_clicks_cta_date ON funnel_click_events(cta_slug, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_sources_entity ON content_sources(entity_type, entity_id);
