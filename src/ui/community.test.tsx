import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';
import type { AccountClient, AccountUser } from '../sync/account';
import { fakeAccounts } from '../test/fakeAccounts';

let n = 0;
let db: AppDatabase;
let name: string;

beforeEach(async () => {
  name = `community-test-${++n}`;
  db = new AppDatabase(name);
  const repo = createRepo(db);
  await repo.saveSettings({
    ...(await repo.getSettings()),
    uiLanguage: 'en',
    profileName: 'Orest',
  });
});

afterEach(async () => {
  db.close();
  await AppDatabase.delete(name);
});

/** The app, signed in as me@example.com (the account exists and is confirmed). */
async function openSignedIn(path: string, accounts = fakeAccounts()) {
  await accounts.existing();
  await accounts.client.signIn('me@example.com', 'longenough');
  window.location.hash = `#${path}`;
  render(<App db={db} account={accounts.client} />);
  return accounts;
}

/** Shares a deck as another user (for the catalog to have something in it). */
async function shareAs(
  client: AccountClient,
  owner: AccountUser,
  deckName: string,
  terms: string[],
  learningLang = 'en',
) {
  return client.community(owner).publish(
    {
      sourceDeckId: `${owner.id}-${deckName}`,
      name: deckName,
      description: '',
      learningLang,
      translationLang: 'uk',
      cards: terms.map((term) => ({ term, translations: [`${term}-uk`], reviewed: true })),
    },
    'Someone',
  );
}

const other: AccountUser = { id: 'other-user', email: 'other@example.com' };

async function addDeck(deckName: string, terms: string[]) {
  const repo = createRepo(db);
  const deck = await repo.createDeck({ name: deckName, learningLang: 'en', translationLang: 'uk' });
  for (const term of terms) await repo.addCard(deck.id, { term, translations: [`${term}-uk`] });
  return deck;
}

describe('shared decks', () => {
  it('a deck is shared from its screen, under the profile name, and shows up in the community', async () => {
    const user = userEvent.setup();
    const deck = await addDeck('Fruit', ['apple', 'pear']);
    const accounts = await openSignedIn(`/decks/${deck.id}`);
    const section = (
      await screen.findByRole('heading', { name: 'Share with the community' })
    ).closest('section') as HTMLElement;
    expect(
      within(section).getByText('Shown as: Orest. The name is changed in your profile.'),
    ).toBeInTheDocument();
    await user.click(await within(section).findByRole('button', { name: 'Share the deck' }));
    expect(await within(section).findByText('The deck is shared.')).toBeInTheDocument();
    expect(
      within(section).getByRole('button', { name: 'Update the shared copy' }),
    ).toBeInTheDocument();
    const [stored] = [...accounts.shared.values()];
    expect(stored).toMatchObject({ name: 'Fruit', author: 'Orest', cardCount: 2 });
    // only the words travel: no ids, no progress (the two cards were added in the same moment here,
    // so their order is not part of the check)
    expect(stored?.cards).toHaveLength(2);
    expect(stored?.cards).toEqual(
      expect.arrayContaining([
        { term: 'apple', translations: ['apple-uk'], reviewed: true },
        { term: 'pear', translations: ['pear-uk'], reviewed: true },
      ]),
    );

    await user.click(within(section).getByRole('link', { name: 'Open in the community' }));
    // the shared deck's screen (its title is the deck's name too)
    expect(await screen.findByText('by Orest', {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Like: Fruit' })).toBeInTheDocument();
  });

  it('a catalog deck is not shared again', async () => {
    const deck = await addDeck('Travel', ['ticket']);
    await db.decks.update(deck.id, { catalogId: 'topic-travel-en-uk' });
    await openSignedIn(`/decks/${deck.id}`);
    expect(
      await screen.findByText('Decks from the catalog are there for everyone already.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share the deck' })).toBeNull();
  });

  it('search finds decks by their words, from the beginning of a word; the language filter narrows', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await shareAs(accounts.client, other, 'Kitchen', ['apple', 'knife']);
    await shareAs(accounts.client, other, 'Office', ['desk', 'paper']);
    await shareAs(accounts.client, other, 'Küche', ['Apfel'], 'de');
    await openSignedIn('/community', accounts);
    expect(
      await screen.findByRole('link', { name: 'Office' }, { timeout: 10000 }),
    ).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search decks and words' }), 'app');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Office' })).toBeNull());
    expect(screen.getByRole('link', { name: 'Kitchen' })).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search decks and words' }));
    // the search waits a moment after typing: all decks back first
    expect(await screen.findByRole('link', { name: 'Office' })).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'de');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Kitchen' })).toBeNull());
    expect(screen.getByRole('link', { name: 'Küche' })).toBeInTheDocument();
  });

  it('pages: twenty at a time, "show more" brings the rest, no deck twice', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    for (let i = 0; i < 25; i++) {
      await shareAs(accounts.client, other, `Deck ${String(i).padStart(2, '0')}`, ['word']);
    }
    await openSignedIn('/community', accounts);
    await screen.findByRole('link', { name: 'Deck 24' }, { timeout: 10000 });
    const list = () =>
      screen.getAllByRole('listitem').filter((li) => li.classList.contains('community-card'));
    expect(list()).toHaveLength(20);
    await user.click(screen.getByRole('radio', { name: 'New' }));
    await user.click(await screen.findByRole('button', { name: 'Show more' }));
    await waitFor(() => expect(list()).toHaveLength(25));
    const names = list().map((li) => within(li).getByRole('link').textContent);
    expect(new Set(names).size).toBe(25);
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('a like counts once and can be taken back', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    const id = await shareAs(accounts.client, other, 'Kitchen', ['apple']);
    await openSignedIn('/community', accounts);
    const like = await screen.findByRole('button', { name: 'Like: Kitchen' }, { timeout: 10000 });
    await user.click(like);
    const liked = screen.getByRole('button', { name: 'Take back the like: Kitchen' });
    expect(liked).toHaveAttribute('aria-pressed', 'true');
    expect(liked).toHaveTextContent('1');
    await waitFor(() => expect(accounts.shared.get(id)?.likes).toBe(1));
    await user.click(liked);
    await waitFor(() => expect(accounts.shared.get(id)?.likes).toBe(0));
  });

  it('"add to my decks" makes an own copy without progress; then it offers to open it', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    const id = await shareAs(accounts.client, other, 'Kitchen', ['apple', 'knife']);
    await openSignedIn(`/community/${id}`, accounts);
    await user.click(
      await screen.findByRole('button', { name: 'Add to my decks' }, { timeout: 10000 }),
    );
    // the copy opens. Wait for something only the own deck page has: the title "Kitchen" and the
    // words are on the shared deck page too, so a query could find them there a moment before that
    // page is replaced, and the element would no longer be in the document (a flaky failure on CI).
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/decks\//), { timeout: 10000 });
    expect(
      await screen.findByRole('button', { name: 'Share the deck' }, { timeout: 10000 }),
    ).toBeInTheDocument();
    const [deck] = await createRepo(db).listDecks();
    expect(deck?.source).toBe(`community:${id}`);
    expect((await createRepo(db).listCards(deck!.id)).map((c) => c.term)).toEqual([
      'apple',
      'knife',
    ]);

    window.location.hash = `#/community/${id}`;
    expect(
      await screen.findByRole('link', { name: 'In your decks already: open' }),
    ).toHaveAttribute('href', `#/decks/${deck!.id}`);
  });

  it('the author can stop sharing', async () => {
    const user = userEvent.setup();
    const deck = await addDeck('Fruit', ['apple']);
    const accounts = await openSignedIn(`/decks/${deck.id}`);
    await user.click(await screen.findByRole('button', { name: 'Share the deck' }));
    await user.click(await screen.findByRole('button', { name: 'Stop sharing' }));
    const dialog = await screen.findByRole('dialog', { name: 'Stop sharing this deck?' });
    await user.click(within(dialog).getByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(accounts.shared.size).toBe(0));
    expect(await screen.findByRole('button', { name: 'Share the deck' })).toBeInTheDocument();
  });

  it('the community is reached from the decks screen', async () => {
    const user = userEvent.setup();
    await addDeck('Fruit', ['apple']);
    await openSignedIn('/decks');
    await user.click(await screen.findByRole('link', { name: 'Community decks' }));
    expect(
      await screen.findByRole('heading', { name: 'Community', level: 1 }, { timeout: 10000 }),
    ).toBeInTheDocument();
  });
});
