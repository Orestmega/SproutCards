import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { communitySource, sharedToBundle } from '../../core/community';
import type { SharedDeck } from '../../core/community';
import { useI18n } from '../../i18n';
import { useAccount } from '../account';
import { useRepo } from '../AppProviders';
import { Button, ButtonLink } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/Layout';
import { Notice } from '../components/Notice';
import { accountErrorKey } from '../components/SignInForm';
import { LikeButton } from './CommunityScreen';

/** How many cards of a shared deck are shown before adding it. */
const PREVIEW = 30;

/**
 * One shared deck: who shared it, its words, a like, and "add to my decks" (a copy of its own, without
 * anyone's progress). The author can stop sharing it here.
 */
export function SharedDeckScreen() {
  const { id = '' } = useParams();
  const { t, tp, languageName } = useI18n();
  const { community, user } = useAccount();
  const repo = useRepo();
  const navigate = useNavigate();
  const [deck, setDeck] = useState<SharedDeck | null | undefined>(undefined);
  const [liked, setLiked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  // a copy of this shared deck that the user added already
  const copy = useLiveQuery(
    async () => (await repo.listDecks()).find((d) => communitySource(d) === id),
    [repo, id],
  );

  useEffect(() => {
    if (!community) return;
    let cancelled = false;
    Promise.all([community.get(id), community.likedAmong([id])])
      .then(([found, likes]) => {
        if (cancelled) return;
        setDeck(found);
        setLiked(likes.has(id));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [community, id]);

  if (!community) {
    return (
      <>
        <PageHeader title={t('community.title')} backTo="/community" />
        <Notice>{t('community.offline')}</Notice>
      </>
    );
  }
  if (failed) {
    return (
      <>
        <PageHeader title={t('community.title')} backTo="/community" />
        <Notice kind="error">{t('community.error')}</Notice>
      </>
    );
  }
  if (deck === undefined) return null;
  if (deck === null) {
    return (
      <>
        <PageHeader title={t('community.title')} backTo="/community" />
        <Notice>{t('community.notFound')}</Notice>
      </>
    );
  }
  const shown = deck;
  const mine = user?.id === shown.ownerId;
  const unchecked = shown.cards.some((c) => !c.reviewed);

  async function toggleLike() {
    if (!community) return;
    const on = !liked;
    setLiked(on);
    setDeck({ ...shown, likes: shown.likes + (on ? 1 : -1) });
    try {
      await (on ? community.like(shown.id) : community.unlike(shown.id));
    } catch {
      setLiked(!on);
      setDeck(shown);
    }
  }

  async function add() {
    setBusy(true);
    setMessage(null);
    try {
      const [created] = await repo.importBundles([sharedToBundle(shown, Date.now())]);
      if (created) navigate(`/decks/${created.id}`);
    } catch {
      setMessage(t('community.addFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    if (!community) return;
    setConfirmStop(false);
    try {
      await community.unpublish(shown.id);
      navigate('/community', { replace: true });
    } catch (error) {
      setMessage(t(accountErrorKey(error)));
    }
  }

  return (
    <>
      <PageHeader title={shown.name} backTo="/community" />
      <div className="card community-head">
        <div className="community-card__main">
          <span className="muted">
            {languageName(shown.learningLang)} → {languageName(shown.translationLang)} ·{' '}
            {tp('count.cards', shown.cardCount)}
          </span>
          <span className="muted">
            {t('community.by', { author: shown.author || t('community.anonymous') })}
          </span>
          {shown.description && <p>{shown.description}</p>}
          {unchecked && <p className="muted">{t('community.unchecked')}</p>}
        </div>
        <LikeButton deck={shown} liked={liked} onToggle={() => void toggleLike()} />
      </div>

      {message && <Notice kind="error">{message}</Notice>}
      <div className="row">
        {copy ? (
          <ButtonLink to={`/decks/${copy.id}`}>{t('community.alreadyAdded')}</ButtonLink>
        ) : (
          <Button disabled={busy} onClick={() => void add()}>
            {t('community.add')}
          </Button>
        )}
        {mine && (
          <Button variant="secondary" onClick={() => setConfirmStop(true)}>
            {t('community.unpublish')}
          </Button>
        )}
      </div>

      <section className="section" aria-labelledby="shared-cards">
        <h2 className="section__title" id="shared-cards">
          {t('community.cardsPreview')}
        </h2>
        <ul className="list community-words">
          {shown.cards.slice(0, PREVIEW).map((card, i) => (
            <li key={i} className="list-row">
              <span className="list-row__main">
                <span className="list-row__title" lang={shown.learningLang}>
                  {card.term}
                </span>
                <span className="muted" lang={shown.translationLang}>
                  {card.translations.join('; ')}
                </span>
              </span>
            </li>
          ))}
        </ul>
        {shown.cards.length > PREVIEW && (
          <p className="muted">{t('community.andMore', { count: shown.cards.length - PREVIEW })}</p>
        )}
      </section>

      {confirmStop && (
        <ConfirmDialog
          title={t('community.unpublishTitle')}
          confirmLabel={t('community.unpublish')}
          onConfirm={() => void stop()}
          onCancel={() => setConfirmStop(false)}
        >
          <p>{t('community.unpublishText')}</p>
        </ConfirmDialog>
      )}
    </>
  );
}
