export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  AI?: WorkersAiBinding;
  ADMIN_TOKEN: string;
  GEMINI_API_KEY?: string;
  AI_DAILY_QUOTA_LIMIT?: string;
  DAILY_ARTICLE_LIMIT?: string;
  PUBLISH_MODE?: string;
  GEMINI_MODEL?: string;
  IMAGE_PROVIDER?: string;
  R2_PUBLIC_URL?: string;
  SITE_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}
