/**
 * What the app needs from an account service: sign-up, sign-in, password reset, the account's sync
 * storage. The real one is Supabase (`supabaseAccount.ts`, loaded only when needed); tests use fakes.
 * Nothing here knows about Supabase.
 */
import type {
  CommunitySort,
  PageCursor,
  Publication,
  SharedDeck,
  SharedDeckSummary,
} from '../core/community';
import type { SyncRow } from '../core/sync';

export interface AccountUser {
  id: string;
  email: string;
}

/** Sign-in with another service; shown only when it is switched on in the account service. */
export const OAUTH_PROVIDERS = ['google', 'github'] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

/** `recovery`: the user came back from a "reset your password" email and may now set a new one. */
export type AccountEvent = 'signedIn' | 'signedOut' | 'recovery' | 'updated';

/** Where a device sends its changes and takes the other devices' ones (see `core/sync.ts`). */
export interface SyncBackend {
  /** Stores rows on the server; the server keeps the newer change of each record. */
  push(rows: readonly SyncRow[]): Promise<void>;
  /** The rows that arrived after `cursor`, in order, at most `limit`, and the cursor of the last one. */
  pull(cursor: number, limit: number): Promise<{ rows: SyncRow[]; cursor: number }>;
}

/** One page of the community catalog. */
export interface CommunityQuery {
  sort: CommunitySort;
  /** A full-text query (see `searchQuery`), or `null` for no search. */
  search: string | null;
  /** Only decks for learning this language, or `null` for all. */
  learningLang: string | null;
  cursor: PageCursor | null;
  limit: number;
}

/** Shared decks: the public catalog, likes and publishing (see `core/community.ts`). */
export interface CommunityService {
  list(query: CommunityQuery): Promise<SharedDeckSummary[]>;
  get(id: string): Promise<SharedDeck | null>;
  /** Which of these shared decks the user liked. */
  likedAmong(ids: readonly string[]): Promise<Set<string>>;
  like(id: string): Promise<void>;
  unlike(id: string): Promise<void>;
  /** The user's own shared decks: which local deck each one comes from, and its likes. */
  mine(): Promise<{ id: string; sourceDeckId: string; likes: number }[]>;
  /** Publishes a deck (again: updates it) under the author's name; returns its id in the catalog. */
  publish(publication: Publication, author: string): Promise<string>;
  unpublish(id: string): Promise<void>;
}

export interface AccountClient {
  /** The signed-in user saved on this device, if any. */
  current(): Promise<AccountUser | null>;
  /** Called when the user signs in or out, changes, or comes back from a password reset email. */
  onChange(listener: (event: AccountEvent, user: AccountUser | null) => void): () => void;
  /** `needsConfirmation`: a confirmation email was sent; the account works after the link is opened. */
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  /** Which of OAUTH_PROVIDERS are switched on (an empty list when it cannot be read). */
  providers(): Promise<OAuthProvider[]>;
  /** Leaves the page for the provider's sign-in; the user comes back signed in (`?code=…`). */
  signInWith(provider: OAuthProvider): Promise<void>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  /** A new password for the signed-in user (after a reset email, or from the account screen). */
  setPassword(password: string): Promise<void>;
  /** Removes the account and everything stored with it on the server. */
  deleteAccount(): Promise<void>;
  backend(user: AccountUser): SyncBackend;
  community(user: AccountUser): CommunityService;
}

export type AccountErrorCode =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'weakPassword'
  | 'rateLimited'
  /** Too many shared decks (the server allows 50 per author). */
  | 'limit'
  | 'network'
  | 'unknown';

/** A failure the screens can explain in words (the code picks the message). */
export class AccountError extends Error {
  constructor(
    readonly code: AccountErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'AccountError';
  }
}

export function accountErrorCode(error: unknown): AccountErrorCode {
  return error instanceof AccountError ? error.code : 'unknown';
}

/** The shortest password the sign-up form accepts (Supabase's default minimum is 6). */
export const MIN_PASSWORD = 8;

/** A light check before anything is sent: something@something.something. */
export function looksLikeEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
}
