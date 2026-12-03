import { useI18n } from '../../i18n';
import { usePwa } from '../pwa';
import { AutoUpdate } from './AutoUpdate';
import { Button } from './Button';

/**
 * The "ready offline" message, and the automatic update (see AutoUpdate). Shown on normal screens
 * only, never inside a study session, so an update cannot interrupt a lesson.
 */
export function PwaBanner() {
  const { t } = useI18n();
  const pwa = usePwa();

  if (pwa.offlineReady) {
    return (
      <>
        <AutoUpdate />
        <div className="notice notice--success banner" role="status">
          <div className="row">
            <span>{t('pwa.offlineReady')}</span>
            <Button small variant="secondary" onClick={pwa.dismissOfflineReady}>
              {t('pwa.dismiss')}
            </Button>
          </div>
        </div>
      </>
    );
  }
  return <AutoUpdate />;
}
