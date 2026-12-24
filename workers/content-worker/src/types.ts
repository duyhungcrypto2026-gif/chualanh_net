export type RiskLevel = 'low' | 'moderate_ymyl' | 'high_toxicity_risk';
export type PublishMode = 'pending_review' | 'auto_publish';
export type ImageProvider = 'workers_ai' | 'gemini_imagen';
export type ArticleStatus = 'draft' | 'review' | 'published' | 'archived';

export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface ContentWorkerEnv {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  CACHE_KV: KVNamespace;
  AI?: WorkersAiBinding;

  // Public [vars]
  DAILY_ARTICLE_LIMIT?: string;
  PUBLISH_MODE?: string;
  GEMINI_MODEL?: string;
  IMAGE_PROVIDER?: string;
  R2_PUBLIC_URL?: string;
  SITE_URL?: string;

  // Cloudflare Secrets (never committed to Git)
  GEMINI_API_KEY?: string;
  ADMIN_API_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export interface QueueItemRow {
  id: string;
  topic_title: string;
  category_slug: string;
  category_id: string;
  target_keywords: string;
  risk_level: RiskLevel;
  priority: number;
  status: 'queued' | 'processing' | 'done' | 'failed' | 'skipped';
  source: 'manual' | 'auto_ideation' | 'seed_wave3';
  article_slug: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface QueueInputItem {
  topic_title: string;
  category_slug: string;
  target_keywords?: string;
  risk_level?: RiskLevel;
  priority?: number;
}

export interface InternalLinkCandidate {
  slug: string;
  title: string;
  category_id: string;
}

export interface GeneratedReference {
  title: string;
  source: string;
  url: string;
}

export interface GeneratedFaqItem {
  q: string;
  a: string;
}

export interface GeneratedMicroHabitSwap {
  before: string;
  after: string;
  impact: string;
  timeNeeded: string;
}

export interface GeneratedArticlePayload {
  slug: string;
  title: string;
  meta_title: string;
  meta_description: string;
  excerpt: string;
  geo_direct_answer: string;
  reading_time_min: number;
  cover_image_prompt: string;
  cover_image_alt: string;
  cover_image_caption: string;
  inline_image_prompt: string;
  inline_image_alt: string;
  inline_image_caption: string;
  svg_diagram: string;
  svg_caption: string;
  body_html: string;
  micro_habit_swap: GeneratedMicroHabitSwap;
  outline_sections: string[];
  faq: GeneratedFaqItem[];
  references: GeneratedReference[];
}

export interface UploadedR2Image {
  role: 'cover' | 'inline';
  assetId: string;
  objectKey: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  altText: string;
  width: number;
  height: number;
}

export interface AuditReport {
  ok: boolean;
  wordCount: number;
  blockers: string[];
  warnings: string[];
  presentBlocks: string[];
  validReferenceCount: number;
  ctaLocked: boolean;
}

export interface WorkerRunOutcome {
  ok: boolean;
  status: 'success' | 'skipped_quota' | 'skipped_locked' | 'failed';
  runId: string;
  runDateIct: string;
  queueId?: string;
  articleSlug?: string;
  publishStatus?: ArticleStatus;
  wordCount?: number;
  blockers?: string[];
  warnings?: string[];
  coverUrl?: string;
  inlineUrl?: string;
  reason?: string;
  durationMs: number;
}
