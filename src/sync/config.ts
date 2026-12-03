import type { AccountClient } from './account';

/**
 * The Supabase project of the app. Both values are public by design (every visitor's browser gets
 * them); the data is protected by the row level security of the table. They come from `.env`.
 * Without them (tests, a fork without a project) the app simply has no accounts.
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

export const accountsConfigured = SUPABASE_URL !== '' && SUPABASE_KEY !== '';

/** Loads the Supabase part only when it is needed (a separate file, not in the first download). */
export async function loadSupabaseAccount(): Promise<AccountClient> {
  const { createSupabaseAccount } = await import('./supabaseAccount');
  return createSupabaseAccount(SUPABASE_URL, SUPABASE_KEY);
}

/** Whether this device has a saved session (then the account part is loaded at start). */
export function hasSavedSession(): boolean {
  try {
    return localStorage.getItem('sproutcards.auth') !== null;
  } catch {
    return false;
  }
}

/** Whether the page was opened from an email link of the account service (`?code=…`). */
export function openedFromEmailLink(): boolean {
  return new URLSearchParams(location.search).has('code');
}
