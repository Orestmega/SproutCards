/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Supabase project (public; see src/sync/config.ts). Empty: no accounts. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
