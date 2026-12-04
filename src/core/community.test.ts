import {
  communitySource,
  MAX_SHARED_CARDS,
  nextCursor,
  parseDeck,
  parseSummary,
  searchQuery,
  shareable,
  sharedToBundle,
} from './community';
import type { SharedDeckSummary } from './community';
import { makeCard } from './testUtils';
import type { Deck } from './types';

const deck: Deck = {
  id: 'd1',
  name: '  Fruit  ',
  learningLang: 'en',
  translationLang: 'uk',
  description: 'Sweet words',
  createdAt: 1,
};

const row = (over: Record<string, unknown> = {}) => ({
  id: 's1',
  owner_id: 'u1',
  name: 'Fruit',
  description: 'Sweet words',
  learning_lang: 'en',
  translation_lang: 'uk',
  card_count: 2,
  likes_count: 5,
  created_at: '2026-12-04T20:00:00.123456+00:00',
  profiles: { display_name: 'Orest' },
  ...over,
});

describe('shareable', () => {
  it('publishes the words only: no ids, no progress, nothing personal', () => {
    const cards = [
      makeCard('apple', 'яблуко', { id: 'c1', deckId: 'd1', notes: 'a fruit', starred: true }),
      makeCard('pear', 'груша', { id: 'c2', deckId: 'd1', reviewed: false }),
    ];
    const result = shareable(deck, cards);
    expect(result).toEqual({
      ok: true,
      value: {
        sourceDeckId: 'd1',
        name: 'Fruit',
        description: 'Sweet words',
        learningLang: 'en',
        translationLang: 'uk',
        cards: [
          { term: 'apple', translations: ['яблуко'], notes: 'a fruit', reviewed: true },
          { term: 'pear', translations: ['груша'], reviewed: false },
        ],
      },
    });
  });

  it('refuses catalog decks, empty decks and decks that are too big', () => {
    const card = makeCard('a', 'б');
    expect(shareable({ ...deck, catalogId: 'freq-1' }, [card])).toEqual({
      ok: false,
      reason: 'catalog',
    });
    expect(shareable(deck, [])).toEqual({ ok: false, reason: 'empty' });
    expect(
      shareable(
        deck,
        Array.from({ length: MAX_SHARED_CARDS + 1 }, () => card),
      ),
    ).toEqual({
      ok: false,
      reason: 'tooMany',
    });
  });
});

describe('rows from the server', () => {
  it('reads a list row with its author', () => {
    expect(parseSummary(row())).toEqual({
      id: 's1',
      ownerId: 'u1',
      author: 'Orest',
      name: 'Fruit',
      description: 'Sweet words',
      learningLang: 'en',
      translationLang: 'uk',
      cardCount: 2,
      likes: 5,
      createdAt: '2026-12-04T20:00:00.123456+00:00',
    });
    expect(parseSummary(row({ profiles: null }))?.author).toBe('');
  });

  it('refuses rows that do not look right', () => {
    for (const bad of [
      null,
      'x',
      row({ id: 5 }),
      row({ likes_count: -1 }),
      row({ card_count: 1.5 }),
    ]) {
      expect(parseSummary(bad)).toBeNull();
    }
  });

  it('a whole deck keeps only the cards that look right', () => {
    const parsed = parseDeck(
      row({
        cards: [
          {
            term: 'apple',
            translations: ['яблуко', ''],
            reviewed: true,
            examples: [{ text: 'An apple.' }],
          },
          { term: '', translations: ['x'] },
          { term: 'pear', translations: [] },
          { term: 'plum', translations: ['слива'] },
        ],
      }),
    );
    expect(parsed?.cards).toEqual([
      {
        term: 'apple',
        translations: ['яблуко'],
        reviewed: true,
        examples: [{ text: 'An apple.' }],
      },
      { term: 'plum', translations: ['слива'], reviewed: false },
    ]);
    expect(parseDeck(row({ cards: [] }))).toBeNull();
    expect(parseDeck(row({ cards: 'x' }))).toBeNull();
  });
});

describe('searchQuery', () => {
  it('every word must be there, as the beginning of a word', () => {
    expect(searchQuery('  Fruit  appl ')).toBe('fruit:* & appl:*');
    expect(searchQuery('кіт')).toBe('кіт:*');
  });

  it('nothing typed can change the query; nothing left means no search', () => {
    expect(searchQuery("a') | !b:* <->")).toBe('a:* & b:*');
    expect(searchQuery(' !!! ')).toBeNull();
  });
});

describe('nextCursor', () => {
  const page = (n: number): SharedDeckSummary[] =>
    Array.from({ length: n }, (_, i) => ({
      ...(parseSummary(row({ id: `s${i}`, likes_count: 10 - i })) as SharedDeckSummary),
    }));

  it('the next page starts after the last row of this one, in the sort order', () => {
    expect(nextCursor(page(3), 'popular', 3)).toEqual({ sort: 'popular', likes: 8, id: 's2' });
    expect(nextCursor(page(3), 'new', 3)).toEqual({
      sort: 'new',
      createdAt: '2026-12-04T20:00:00.123456+00:00',
      id: 's2',
    });
  });

  it('a short page is the last one', () => {
    expect(nextCursor(page(2), 'popular', 3)).toBeNull();
    expect(nextCursor([], 'new', 3)).toBeNull();
  });
});

describe('sharedToBundle', () => {
  it('a copy for the user: new deck, cards without progress, the source noted', () => {
    const shared = parseDeck(
      row({ cards: [{ term: 'apple', translations: ['яблуко'], notes: 'n' }] }),
    );
    if (!shared) throw new Error('no deck');
    const bundle = sharedToBundle(shared, 99);
    expect(bundle.deck).toMatchObject({
      name: 'Fruit',
      description: 'Sweet words',
      source: 'community:s1',
      createdAt: 99,
    });
    expect(bundle.cards).toEqual([
      expect.objectContaining({ term: 'apple', notes: 'n', reviewed: false, examples: [] }),
    ]);
    expect(bundle.progress).toEqual([]);
    expect(communitySource(bundle.deck)).toBe('s1');
    expect(communitySource({ source: 'Tatoeba' })).toBeNull();
  });
});
