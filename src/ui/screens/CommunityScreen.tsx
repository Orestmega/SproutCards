import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { nextCursor, PAGE_SIZE, searchQuery } from '../../core/community';
import type { CommunitySort, PageCursor, SharedDeckSummary } from '../../core/community';
import { useI18n } from '../../i18n';
import { useAccount } from '../account';
import { Button } from '../components/Button';
import { SearchField } from '../components/Fields';
import { Icon } from '../components/Icons';
import { PageHeader } from '../components/Layout';
import { Notice } from '../components/Notice';

/** Languages offered in the filter (any other code still works for the decks that use it). */
const LANGUAGES = ['en', 'uk', 'de', 'fr', 'es', 'it', 'pl', 'pt', 'ja', 'zh'];
const SORTS: CommunitySort[] = ['popular', 'new'];

/** The like of a shared deck: a heart and the count; pressed when the user liked it. */
export function LikeButton({
  deck,
  liked,
  onToggle,
}: {
  deck: Pick<SharedDeckSummary, 'name' | 'likes'>;
  liked: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={liked ? 'like-btn like-btn--on' : 'like-btn'}
      aria-pressed={liked}
      aria-label={t(liked ? 'community.unlike' : 'community.like', { name: deck.name })}
      onClick={onToggle}
    >
      <Icon name="heart" />
      <span aria-hidden="true">{deck.likes}</span>
    </button>
  );
}

/**
 * The community catalog: decks other users shared, popular or new first, with a search over names and
 * words, a language filter and "show more" pages (keyset pages from the server).
 */
export function CommunityScreen() {
  const { t, tp, languageName } = useI18n();
  const { community } = useAccount();
  const [sort, setSort] = useState<CommunitySort>('popular');
  const [text, setText] = useState('');
  const [search, setSearch] = useState<string | null>(null);
  const [lang, setLang] = useState('');
  const [decks, setDecks] = useState<SharedDeckSummary[]>([]);
  const [cursor, setCursor] = useState<PageCursor | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const request = useRef(0);

  // the search starts a moment after typing stops
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchQuery(text)), 300);
    return () => clearTimeout(timer);
  }, [text]);

  /** A page after `after`, and which of its decks the user liked; an older answer is ignored. */
  const load = useCallback(
    (after: PageCursor | null) => {
      if (!community) return;
      const mine = ++request.current;
      community
        .list({ sort, search, learningLang: lang || null, cursor: after, limit: PAGE_SIZE })
        .then(async (page) => ({ page, likes: await community.likedAmong(page.map((d) => d.id)) }))
        .then(
          ({ page, likes }) => {
            if (mine !== request.current) return;
            setDecks((shown) => (after ? [...shown, ...page] : page));
            setLiked((known) => (after ? new Set([...known, ...likes]) : likes));
            setCursor(nextCursor(page, sort));
            setState('ready');
          },
          () => {
            if (mine === request.current) setState('failed');
          },
        );
    },
    [community, sort, search, lang],
  );

  // a new order, search or language: from the first page
  useEffect(() => load(null), [load]);

  function more() {
    setState('loading');
    load(cursor);
  }

  async function toggleLike(deck: SharedDeckSummary) {
    if (!community) return;
    const on = !liked.has(deck.id);
    // shown at once; put back if the server says no
    const apply = (yes: boolean) => {
      setLiked((s) => {
        const next = new Set(s);
        if (yes) next.add(deck.id);
        else next.delete(deck.id);
        return next;
      });
      setDecks((list) =>
        list.map((d) => (d.id === deck.id ? { ...d, likes: d.likes + (yes ? 1 : -1) } : d)),
      );
    };
    apply(on);
    try {
      await (on ? community.like(deck.id) : community.unlike(deck.id));
    } catch {
      apply(!on);
    }
  }

  return (
    <>
      <PageHeader title={t('community.title')} backTo="/decks" />
      {!community ? (
        <Notice>{t('community.offline')}</Notice>
      ) : (
        <>
          <p className="muted">{t('community.intro')}</p>
          <div className="community-controls">
            <div className="seg" role="radiogroup" aria-label={t('community.sort')}>
              {SORTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={sort === s}
                  className="seg__btn"
                  onClick={() => setSort(s)}
                >
                  {t(`community.sort.${s}`)}
                </button>
              ))}
            </div>
            <SearchField label={t('community.search')} value={text} onChange={setText} />
            <label className="field community-lang">
              <span className="field__label">{t('community.lang')}</span>
              <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="">{t('community.lang.all')}</option>
                {LANGUAGES.map((code) => (
                  <option key={code} value={code}>
                    {languageName(code)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {state === 'failed' && decks.length === 0 ? (
            <Notice kind="error">
              {t('community.error')}{' '}
              <Button
                small
                variant="secondary"
                onClick={() => {
                  setState('loading');
                  load(null);
                }}
              >
                {t('community.retry')}
              </Button>
            </Notice>
          ) : state === 'ready' && decks.length === 0 ? (
            <p className="muted">
              {search || lang ? t('common.nothingFound') : t('community.empty')}
            </p>
          ) : (
            <ul className="community-list" aria-busy={state === 'loading'}>
              {decks.map((deck) => (
                <li key={deck.id} className="card community-card">
                  <div className="community-card__main">
                    <Link to={`/community/${deck.id}`} className="community-card__name">
                      {deck.name}
                    </Link>
                    <span className="muted">
                      {languageName(deck.learningLang)} → {languageName(deck.translationLang)} ·{' '}
                      {tp('count.cards', deck.cardCount)}
                    </span>
                    <span className="muted">
                      {t('community.by', { author: deck.author || t('community.anonymous') })}
                    </span>
                    {deck.description && (
                      <span className="community-card__desc">{deck.description}</span>
                    )}
                  </div>
                  <LikeButton
                    deck={deck}
                    liked={liked.has(deck.id)}
                    onToggle={() => void toggleLike(deck)}
                  />
                </li>
              ))}
            </ul>
          )}

          {cursor && (
            <Button variant="secondary" block disabled={state === 'loading'} onClick={more}>
              {t('community.more')}
            </Button>
          )}
          {state === 'failed' && decks.length > 0 && (
            <Notice kind="error">{t('community.error')}</Notice>
          )}
        </>
      )}
    </>
  );
}
