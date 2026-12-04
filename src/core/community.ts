/**
 * Shared decks (the community catalog): the pure rules. What may be published and in what shape, how
 * rows from the server are checked, how a search text becomes a database query, and how pages are
 * counted (keyset pagination: "after this row", not "skip N rows", so pages stay fast and stable while
 * new decks arrive). No React, no browser, no network.
 */
import type { DeckBundle } from './exchange';
import type { Card, Deck, Example } from './types';

export type CommunitySort = 'popular' | 'new';

export const PAGE_SIZE = 20;
export const MAX_SHARED_CARDS = 2000;
export const NAME_MAX = 120;
export const DESCRIPTION_MAX = 500;
export const AUTHOR_MAX = 40;

/** A card as it is published: the words only (no ids, no progress, nothing personal). */
export interface SharedCard {
  term: string;
  translations: string[];
  examples?: Example[];
  notes?: string;
  /** `false` for content nobody checked (for example a translation written by an AI). */
  reviewed: boolean;
}

export interface SharedDeckSummary {
  id: string;
  ownerId: string;
  author: string;
  name: string;
  description: string;
  learningLang: string;
  translationLang: string;
  cardCount: number;
  likes: number;
  /** As the server wrote it (ISO); kept exact, the next page starts after it. */
  createdAt: string;
}

export interface SharedDeck extends SharedDeckSummary {
  cards: SharedCard[];
}

/** Where the next page starts: after this row of the sort order. */
export type PageCursor =
  { sort: 'popular'; likes: number; id: string } | { sort: 'new'; createdAt: string; id: string };

/** What a publication sends (the server adds the author and the times). */
export interface Publication {
  sourceDeckId: string;
  name: string;
  description: string;
  learningLang: string;
  translationLang: string;
  cards: SharedCard[];
}

export type ShareCheck =
  { ok: true; value: Publication } | { ok: false; reason: 'catalog' | 'empty' | 'tooMany' };

const clip = (text: string, max: number) => text.trim().slice(0, max);

/**
 * A deck of the user as a publication. Decks from the built-in catalog are not published again (they
 * are in the catalog for everyone already, with their sources and licences).
 */
export function shareable(deck: Deck, cards: readonly Card[]): ShareCheck {
  if (deck.catalogId) return { ok: false, reason: 'catalog' };
  if (cards.length === 0) return { ok: false, reason: 'empty' };
  if (cards.length > MAX_SHARED_CARDS) return { ok: false, reason: 'tooMany' };
  return {
    ok: true,
    value: {
      sourceDeckId: deck.id,
      name: clip(deck.name, NAME_MAX) || '—',
      description: clip(deck.description ?? '', DESCRIPTION_MAX),
      learningLang: deck.learningLang,
      translationLang: deck.translationLang,
      cards: cards.map((card) => {
        const shared: SharedCard = {
          term: card.term,
          translations: [...card.translations],
          reviewed: card.reviewed,
        };
        if (card.examples.length > 0) shared.examples = card.examples.map((e) => ({ ...e }));
        if (card.notes) shared.notes = card.notes;
        return shared;
      }),
    },
  };
}

const isText = (v: unknown): v is string => typeof v === 'string';
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** A row of the catalog list from the server, or `null` when it does not look right. */
export function parseSummary(raw: unknown): SharedDeckSummary | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const profile = r.profiles as { display_name?: unknown } | null | undefined;
  if (
    !isText(r.id) ||
    !isText(r.owner_id) ||
    !isText(r.name) ||
    !isText(r.learning_lang) ||
    !isText(r.translation_lang) ||
    !isCount(r.card_count) ||
    !isCount(r.likes_count) ||
    !isText(r.created_at)
  ) {
    return null;
  }
  return {
    id: r.id,
    ownerId: r.owner_id,
    author: isText(profile?.display_name) ? profile.display_name : '',
    name: r.name,
    description: isText(r.description) ? r.description : '',
    learningLang: r.learning_lang,
    translationLang: r.translation_lang,
    cardCount: r.card_count,
    likes: r.likes_count,
    createdAt: r.created_at,
  };
}

function parseCard(raw: unknown): SharedCard | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const c = raw as Record<string, unknown>;
  if (!isText(c.term) || c.term.trim() === '') return null;
  if (!Array.isArray(c.translations)) return null;
  const translations = c.translations.filter(isText).filter((t) => t.trim() !== '');
  if (translations.length === 0) return null;
  const card: SharedCard = { term: c.term, translations, reviewed: c.reviewed === true };
  if (Array.isArray(c.examples)) {
    const examples = c.examples.flatMap((e): Example[] => {
      if (typeof e !== 'object' || e === null || !isText((e as Example).text)) return [];
      const ex = e as Example;
      return [
        isText(ex.translation) ? { text: ex.text, translation: ex.translation } : { text: ex.text },
      ];
    });
    if (examples.length > 0) card.examples = examples;
  }
  if (isText(c.notes) && c.notes.trim() !== '') card.notes = c.notes;
  return card;
}

/** A whole shared deck from the server; cards that do not look right are left out. */
export function parseDeck(raw: unknown): SharedDeck | null {
  const summary = parseSummary(raw);
  if (!summary) return null;
  const list = (raw as { cards?: unknown }).cards;
  if (!Array.isArray(list)) return null;
  const cards = list.map(parseCard).filter((c): c is SharedCard => c !== null);
  if (cards.length === 0) return null;
  return { ...summary, cards };
}

/**
 * A search text as a full-text query: every word must appear, each one as a beginning
 * ("appl" finds "apple"). Only letters and digits get through, so nothing typed can change the query.
 * `null` when nothing is left (then no search filter).
 */
export function searchQuery(text: string): string | null {
  const words = text
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase())
    .filter((w) => w !== '')
    .slice(0, 6);
  return words.length > 0 ? words.map((w) => `${w}:*`).join(' & ') : null;
}

/** Where the page after this one starts; `null` when this page was the last one. */
export function nextCursor(
  page: readonly SharedDeckSummary[],
  sort: CommunitySort,
  pageSize: number = PAGE_SIZE,
): PageCursor | null {
  const last = page[page.length - 1];
  if (!last || page.length < pageSize) return null;
  return sort === 'popular'
    ? { sort, likes: last.likes, id: last.id }
    : { sort, createdAt: last.createdAt, id: last.id };
}

/**
 * A shared deck as a new deck of this user (a copy: fresh ids, no progress, a note where it came from).
 * The copy is the user's own from now on; later changes to the shared deck do not reach it.
 */
export function sharedToBundle(shared: SharedDeck, now: number): DeckBundle {
  const deckId = 'shared';
  const deck: Deck = {
    id: deckId,
    name: shared.name,
    learningLang: shared.learningLang,
    translationLang: shared.translationLang,
    createdAt: now,
    source: `community:${shared.id}`,
  };
  if (shared.description) deck.description = shared.description;
  const cards: Card[] = shared.cards.map((card, i) => {
    const copy: Card = {
      id: `c${i}`,
      deckId,
      term: card.term,
      translations: [...card.translations],
      examples: card.examples ? card.examples.map((e) => ({ ...e })) : [],
      reviewed: card.reviewed,
      // one millisecond apart, so the cards keep their order (the deck lists them by this time)
      createdAt: now + i,
    };
    if (card.notes) copy.notes = card.notes;
    return copy;
  });
  return { deck, cards, progress: [] };
}

/** The decks of the user that came from the community: which shared deck each one copies. */
export function communitySource(deck: Pick<Deck, 'source'>): string | null {
  return deck.source?.startsWith('community:') ? deck.source.slice('community:'.length) : null;
}
