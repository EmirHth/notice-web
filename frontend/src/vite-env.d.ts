/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public backend origin; set in production, falls back to localhost:8080. */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
