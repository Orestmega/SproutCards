import { useI18n } from '../../i18n';
import { PageHeader } from '../components/Layout';

/** What is stored where, in plain words (accounts are optional). */
export function PrivacyScreen() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t('privacy.title')} backTo="/account" />
      <div className="prose privacy">
        <p>{t('privacy.local')}</p>
        <p>{t('privacy.account')}</p>
        <p>{t('privacy.what')}</p>
        <p>{t('privacy.shared')}</p>
        <p>{t('privacy.not')}</p>
        <p>{t('privacy.delete')}</p>
        <p className="muted">{t('privacy.project')}</p>
      </div>
    </>
  );
}
