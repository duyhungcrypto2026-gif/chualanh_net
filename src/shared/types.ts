export type FoodClassification = 'prefer_q5' | 'avoid_q3' | 'conditional';
export type YinYangScore = 'strongly_yin' | 'yin' | 'balanced' | 'yang' | 'strongly_yang';
export type HerbRiskLevel = 'low' | 'moderate_caution' | 'high_toxicity_risk';
export type ArticleStatus = 'draft' | 'review' | 'published' | 'archived';

export interface FoodItem {
  id: string;
  slug: string;
  name: string;
  name_unsigned: string;
  classification: FoodClassification;
  yin_yang_score: YinYangScore;
  food_group: string;
  summary: string;
  cooking_tip: string;
  caution_note?: string | null;
  image_url?: string | null;
  cta_slug?: string | null;
  updated_at?: string;
}

export interface AustralianHerb {
  id: string;
  slug: string;
  name: string;
  name_unsigned: string;
  english_name: string;
  organ_system: string;
  risk_level: HerbRiskLevel;
  reference_price_vnd: number;
  specification?: string;
  summary: string;
  usage_guide: string;
  safety_warning: string;
  image_url?: string | null;
  cta_slug?: string | null;
  updated_at?: string;
}

export interface ProtocolStep {
  id: string;
  protocol_id: string;
  step_number: number;
  title: string;
  action_detail: string;
  time_window?: string | null;
  habit_key: string;
}

export interface HealingProtocol {
  id: string;
  slug: string;
  title: string;
  title_unsigned: string;
  category: string;
  duration_days: number;
  summary: string;
  geo_direct_answer: string;
  image_url?: string | null;
  steps: ProtocolStep[];
  updated_at?: string;
}

export interface HealthCondition {
  id: string;
  slug: string;
  name: string;
  name_unsigned: string;
  organ_system: string;
  summary: string;
  geo_direct_answer: string;
  lifestyle_focus: string;
  medical_disclaimer: string;
  cta_slug?: string | null;
  protocol_slugs: string[];
  updated_at?: string;
}

export interface MicroHabitSwap {
  before: string;
  after: string;
  impact: string;
  timeNeeded: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  title_unsigned: string;
  category_id: string;
  category_name: string;
  author_name: string;
  status: ArticleStatus;
  excerpt: string;
  geo_direct_answer: string;
  content_markdown: string;
  micro_habit_swap: MicroHabitSwap;
  reading_time_min: number;
  cover_image_url?: string | null;
  cta_slug?: string | null;
  ymyl_verified: boolean;
  health_sensitive?: boolean;
  published_at: string;
  updated_at?: string;
  reviewed_by_note?: string | null;
  reviewed_at?: string | null;
  source_ku_codes?: string[];
}

export interface KnowledgeUnit {
  id: string;
  code: string;
  topic: string;
  pillar_slug: string;
  statement: string;
  practical_habit: string;
  safety_boundary: string;
}

export interface FunnelDestination {
  id: string;
  code: string;
  label: string;
  base_url: string;
  default_utm_source: string;
  default_utm_medium: string;
  description: string;
  is_active: boolean;
  updated_at: string;
}

export interface FunnelCtaMapping {
  id: string;
  cta_slug: string;
  destination_id: string;
  path_suffix: string;
  utm_campaign: string;
  utm_content: string;
  headline: string;
  subcopy: string;
  button_label: string;
  entity_type: string;
  is_enabled: boolean;
}

export interface FunnelClickEvent {
  id: string;
  cta_slug: string;
  destination_id: string;
  referrer_path: string;
  user_agent_group: string;
  clicked_at: string;
}

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface SeoGeoMetadata {
  id: string;
  entity_type: string;
  entity_slug: string;
  route_path: string;
  meta_title: string;
  meta_description: string;
  geo_direct_answer: string;
  schema_type: string;
  faq: SeoFaqItem[];
  llms_txt_priority: number;
  is_indexable: boolean;
  updated_at: string;
}

export interface AiContentPillar {
  id: string;
  slug: string;
  name: string;
  objective: string;
  target_cta_slug: string;
  forbidden_claims: string[];
  is_active: boolean;
}

export interface AiPromptTemplate {
  id: string;
  step_name: string;
  system_prompt: string;
  user_prompt_template: string;
}

export interface AiJobStepLog {
  id: string;
  job_id: string;
  step_order: number;
  step_name: string;
  status: 'ok' | 'warn' | 'error';
  input_summary?: string;
  output_summary: string;
  estimated_tokens?: number;
  created_at: string;
}

export interface AiEditorialJob {
  id: string;
  pillar_id: string;
  topic_title: string;
  target_slug: string;
  status: 'queued' | 'running' | 'pending_human_review' | 'published' | 'failed';
  ymyl_check_passed: boolean;
  ymyl_report: {
    flaggedTerms: string[];
    notes: string;
  };
  generated_article_id?: string | null;
  error_message?: string | null;
  wave?: number;
  batch?: number;
  health_sensitive?: boolean;
  high_toxicity_locked?: boolean;
  primary_diagram_slug?: string | null;
  target_cta_slug?: string | null;
  planned_cover_key?: string | null;
  planned_inline_key?: string | null;
  created_at: string;
  updated_at: string;
  step_logs: AiJobStepLog[];
}

export interface MediaUsageLog {
  id: string;
  asset_id: string;
  r2_key: string;
  entity_type: string;
  entity_id: string;
  role: 'cover' | 'inline' | 'diagram';
  created_at: string;
}

export interface R2MediaAsset {
  id: string;
  object_key: string;
  public_url: string;
  entity_type: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  caption?: string;
  content_hash?: string | null;
  width?: number | null;
  height?: number | null;
  usage_count?: number;
  used_as_cover_by?: string[];
  uploaded_at: string;
}

export interface CmsAuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  actor: string;
  created_at: string;
}

export interface SearchResult {
  entity_id: string;
  entity_type: 'article' | 'food' | 'herb' | 'protocol' | 'condition';
  slug: string;
  route: string;
  title: string;
  excerpt: string;
  meta: string;
}

export interface GlossaryTerm {
  id: string;
  slug: string;
  term: string;
  short_definition: string;
  pillar_slug: string;
  related_route?: string | null;
  updated_at?: string;
}

export interface DiagramItem {
  id: string;
  slug: string;
  title: string;
  caption: string;
  svg_content?: string | null;
  image_url?: string | null;
  pillar_slug: string;
  updated_at?: string;
}

export interface ArticleAuditItem {
  code: string;
  label: string;
  detail: string;
}

export interface ArticleAuditReport {
  score: number;
  ymylPassed: boolean;
  flaggedTerms: string[];
  blockers: ArticleAuditItem[];
  warnings: ArticleAuditItem[];
  passes: ArticleAuditItem[];
}

export interface CommittedMicroHabit {
  id: string;
  title: string;
  detail: string;
  timeNeeded: string;
  sourceRoute: string;
  committedAt: string;
}

