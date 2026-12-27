import { useTranslation } from 'react-i18next';
import { useRemote } from '../hooks/useRemote';
import { loadContact } from '../services/listings';
import { LoadError } from './ui';
export function SellerPhone({ id }: { id: string }) {
  const { t } = useTranslation();
  const { data, error, retry } = useRemote(loadContact, id);
  if (error) return <LoadError message="failure" retry={retry} />;
  if (!data) return <p role="status">{t('loading')}</p>;
  return (
    <p>
      {t('phone')} ·{' '}
      {data.phone ? (
        <a
          className="font-bold underline"
          href={'tel:' + data.phone.replace(/[^\d+]/g, '')}
        >
          {data.phone}
        </a>
      ) : (
        t('noPhone')
      )}
    </p>
  );
}
