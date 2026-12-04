import { useEffect, useState } from 'react';
import { shareable } from '../../core/community';
import type { Card, Deck } from '../../core/types';
import { useI18n } from '../../i18n';
import { useAccount } from '../account';
import { useSettings } from '../AppProviders';
import { Button, ButtonLink } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { Notice } from './Notice';
import { accountErrorKey } from './SignInForm';

/**
 * "Share with the community" on a deck's screen: publish the deck (its words only, never the progress),
 * update the shared copy, stop sharing. Only with an account and the network; catalog decks are not
 * shared again (they are in the catalog for everyone).
 */
export function ShareDeck({ deck, cards }: { deck: Deck; cards: readonly Card[] }) {
  const { t, tp } = useI18n();
  const { community } = useAccount();
  const settings = useSettings();
  const [shared, setShared] = useState<{ id: string; likes: number } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);

  // is this deck shared already? (offline: offered as not shared; publishing says what went wrong)
  useEffect(() => {
    if (!community) return;
    let cancelled = false;
    community.mine().then(
      (mine) => {
        const found = mine.find((m) => m.sourceDeckId === deck.id);
        if (!cancelled) setShared(found ? { id: found.id, likes: found.likes } : null);
      },
      () => !cancelled && setShared(null),
    );
    return () => {
      cancelled = true;
    };
  }, [community, deck.id]);

  if (!community) return null;
  const check = shareable(deck, cards);
  const author = settings.profileName || t('community.anonymous');

  async function publish() {
    if (!community || !check.ok) return;
    setBusy(true);
    setMessage(null);
    try {
      const id = await community.publish(check.value, author);
      setMessage({ kind: 'success', text: t(shared ? 'share.updated' : 'share.done') });
      setShared({ id, likes: shared?.likes ?? 0 });
    } catch (error) {
      setMessage({ kind: 'error', text: t(accountErrorKey(error)) });
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    if (!community || !shared) return;
    setConfirmStop(false);
    setBusy(true);
    setMessage(null);
    try {
      await community.unpublish(shared.id);
      setShared(null);
    } catch (error) {
      setMessage({ kind: 'error', text: t(accountErrorKey(error)) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" aria-labelledby="deck-share">
      <h2 className="section__title" id="deck-share">
        {t('share.title')}
      </h2>
      <div className="setting-group">
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        {!check.ok ? (
          <p className="muted">{t(`share.refused.${check.reason}`)}</p>
        ) : (
          <>
            {shared ? (
              <p>
                <strong>{t('share.isShared')}</strong> {tp('community.likes', shared.likes)}
              </p>
            ) : (
              <p className="muted">{t('share.text')}</p>
            )}
            <p className="muted">{t('share.author', { author })}</p>
            <div className="row">
              <Button small disabled={busy || shared === undefined} onClick={() => void publish()}>
                {shared ? t('share.update') : t('share.publish')}
              </Button>
              {shared && (
                <>
                  <ButtonLink to={`/community/${shared.id}`} variant="secondary" small>
                    {t('share.view')}
                  </ButtonLink>
                  <Button
                    variant="secondary"
                    small
                    disabled={busy}
                    onClick={() => setConfirmStop(true)}
                  >
                    {t('community.unpublish')}
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </div>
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
    </section>
  );
}
