export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  ADMIN_TOKEN: string;
  GEMINI_API_KEY?: string;
  AI_DAILY_QUOTA_LIMIT?: string;
}
