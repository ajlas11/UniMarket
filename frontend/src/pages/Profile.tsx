import { Orders } from './Shopping';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import {
  Button,
  EmptyState,
  LoadError,
  LoadingSpinner,
} from '../components/ui';
import { ListingCard } from '../components/ListingCard';
import { findListing } from '../services/listingDetails';
import { loadSellerListings, markSold } from '../services/listings';
import { session } from '../services/session';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import { useCatalog } from '../hooks/useCatalog';
const grid = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
export function Favorites() {
  const { t } = useTranslation();
  const user = useUser()!;
  const items = useCatalog().filter((item) => user.favorites.includes(item.id));
  return (
    <section className="mt-8">
      <h1 className="mb-6 text-3xl">{t('favorites')}</h1>
      {items.length ? (
        <div className={grid}>
          {items.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      ) : (
        <EmptyState>
          {t('emptySaved')}
          <Button to="/oglasi">{t('browse')}</Button>
        </EmptyState>
      )}
    </section>
  );
}
export function Profile() {
  const { t } = useTranslation();
  const user = useUser()!;
  const { state } = useLocation();
  const [message, setMessage] = useState(state?.deleted ? 'deleted' : '');
  const [sold, setSold] = useState(false);
  const [busy, setBusy] = useState('');
  const own = useRemote(loadSellerListings, String(user.id));
  const listings = useCatalog();
  const items = (own.data ?? [])
    .map((item) => findListing(listings, item.id) ?? item)
    .filter((item) => !!item.sold === sold);
  async function sell(id: string) {
    setBusy(id);
    try {
      await markSold(id);
      setMessage('');
      setSold(true);
    } catch {
      setMessage('failure');
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <section className="panel max-w-2xl">
        <div className="flex flex-wrap justify-between gap-2">
          <h1>{t('profile')}</h1>
          <button
            className="min-h-11 underline"
            onClick={() => {
              session.logout();
            }}
          >
            {t('logout')}
          </button>
        </div>
        <p className="wrap-anywhere">
          <strong>
            {user.firstName} {user.lastName}
          </strong>
          <br />
          {user.email}
        </p>
        <Button variant="accent" to="/priljubljeni">
          {t('favorites')}
        </Button>
        {message && (
          <p role={message === 'failure' ? 'alert' : 'status'}>{t(message)}</p>
        )}
      </section>
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl">{t('mine')}</h2>
          <Button to="/objavi">{t('post')}</Button>
        </div>
        <div className="my-5 flex gap-2">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              className="min-h-11 rounded-xl px-4 aria-pressed:bg-sage"
              aria-pressed={sold === value}
              onClick={() => setSold(value)}
            >
              {t(value ? 'sold' : 'active')}
            </button>
          ))}
        </div>
        {own.loading ? (
          <div className="grid place-items-center py-16">
            <LoadingSpinner />
          </div>
        ) : own.error ? (
          <LoadError retry={own.retry} />
        ) : items.length ? (
          <div className={grid}>
            {items.map((item) => (
              <div key={item.id}>
                <ListingCard listing={item} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button to={'/oglasi/' + item.id + '/uredi'}>
                    {t('edit')}
                  </Button>
                  {!sold && (
                    <Button
                      variant="accent"
                      disabled={!!busy}
                      onClick={() => void sell(item.id)}
                    >
                      {t('markSold')}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState>{t('emptyMine')}</EmptyState>
        )}
      </section>
      <Orders />
    </>
  );
}
