import { Orders } from './Shopping';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import {
  Button,
  EmptyState,
  Input,
  LoadError,
  LoadingSpinner,
} from '../components/ui';
import { ListingCard } from '../components/ListingCard';
import { ApiError } from '../services/api';
import { loadFavorites } from '../services/favorites';
import { findListing } from '../services/listingDetails';
import { loadSellerListings, markSold } from '../services/listings';
import { session } from '../services/session';
import { useFavorites } from '../hooks/useFavorites';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import { useCatalog } from '../hooks/useCatalog';
const grid = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
export function Favorites() {
  const { t } = useTranslation();
  const user = useUser()!;
  const saved = useRemote(loadFavorites, String(user.id));
  const ids = useFavorites();
  const listings = useCatalog();
  const items = ids.flatMap((id) => findListing(listings, id) ?? []);
  return (
    <section className="mt-8">
      <h1 className="mb-6 text-3xl">{t('favorites')}</h1>
      {saved.loading && !items.length ? (
        <div className="grid place-items-center py-16">
          <LoadingSpinner />
        </div>
      ) : saved.error ? (
        <LoadError retry={saved.retry} />
      ) : items.length ? (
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
  async function saveProfile(data: FormData) {
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const [firstName, lastName, phone] = ['firstName', 'lastName', 'phone'].map(
      read,
    );
    if (!firstName || !lastName) return setMessage('badProfile');
    setBusy('profile');
    try {
      await session.update({ firstName, lastName, phone: phone || null });
      setMessage('saved');
    } catch (error) {
      const invalid = error instanceof ApiError && error.status === 400;
      setMessage(invalid ? 'badProfile' : 'failure');
    } finally {
      setBusy('');
    }
  }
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
        <p className="wrap-anywhere">{user.email}</p>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void saveProfile(new FormData(e.currentTarget));
          }}
        >
          {(['firstName', 'lastName'] as const).map((name) => (
            <label key={name}>
              {t(name)}
              <Input name={name} defaultValue={user[name]} maxLength={100} />
            </label>
          ))}
          <label className="sm:col-span-2">
            {t('phone')}
            <Input
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              defaultValue={user.phone ?? ''}
              aria-describedby="phone-hint"
            />
            <span id="phone-hint" className="text-sm font-normal text-muted">
              {t('phoneHint')}
            </span>
          </label>
          <Button type="submit" disabled={!!busy}>
            {t('save')}
          </Button>
          <Button variant="accent" to="/priljubljeni">
            {t('favorites')}
          </Button>
          <Button variant="accent" to="/povprasevanja">
            {t('tutoring.inquiries')}
          </Button>
          <Button variant="accent" to="/tutorji/moj-profil">
            {t('tutoring.own')}
          </Button>
        </form>
        {message && (
          <p
            role={
              ['failure', 'badProfile'].includes(message) ? 'alert' : 'status'
            }
          >
            {t(message)}
          </p>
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
