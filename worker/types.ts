export interface Env {
  ORS_API_KEY?: string;
  DB: D1Database;
  TRAINING_PDFS?: R2Bucket;
  TRAINING_PUBLIC_APPROVED?: string;
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  GOOGLE_MAPS_API_KEY?: string;
  VITE_GOOGLE_MAPS_API_KEY?: string;
  ADMIN_ACCESS_CODE?: string;
}
