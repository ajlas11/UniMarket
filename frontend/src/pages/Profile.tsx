import { Orders } from './Shopping';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Button, Input, EmptyState } from '../components/ui';
import { ListingCard } from '../components/ListingCard';
import { session } from '../services/demo';
import { catalog } from '../services/catalog';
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
  const items = useCatalog().filter(
    (item) => item.owner === user.email && !!item.sold === sold,
  );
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
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            if (
              !session.edit(
                String(data.get('name')),
                String(data.get('phone')).trim(),
              )
            )
              return setMessage('badProfile');
            catalog.refreshSeller();
            setMessage('saved');
          }}
        >
          <label>
            {t('displayName')}
            <Input name="name" defaultValue={user.name} maxLength={50} />
          </label>
          <label>
            {t('phone')}
            <Input name="phone" type="tel" defaultValue={user.phone} />
          </label>
          <Button type="submit">{t('save')}</Button>
          <Button variant="accent" to="/priljubljeni">
            {t('favorites')}
          </Button>
        </form>
        {message && (
          <p role={message === 'badProfile' ? 'alert' : 'status'}>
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
        {items.length ? (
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
                      onClick={() => {
                        if (catalog.save({ ...item, sold: true }))
                          setSold(true);
                      }}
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
