import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input, LoadError, LoadingSpinner } from '../components/ui';
import { session, type Mode } from '../services/session';
import { useSessionStatus, useUser } from '../hooks/useUser';
export function Protected() {
  const location = useLocation();
  const user = useUser();
  const status = useSessionStatus();
  if (status === 'loading')
    return (
      <div className="grid place-items-center py-16">
        <LoadingSpinner />
      </div>
    );
  if (status === 'error')
    return <LoadError message="failure" retry={() => void session.restore()} />;
  return user ? (
    <Outlet />
  ) : (
    <Navigate
      replace
      to="/prijava"
      state={{ from: location.pathname + location.search }}
    />
  );
}
export function Account({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const { state } = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const user = useUser();
  if (user) return <Navigate replace to={state?.from ?? '/profil'} />;
  return (
    <section className="panel max-w-md">
      <h1>{t(mode)}</h1>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (key: string) => String(data.get(key) ?? '');
          setBusy(true);
          try {
            setError(
              await session.submit(mode, {
                email: read('email'),
                password: read('password'),
                repeat: read('repeat'),
                firstName: read('firstName'),
                lastName: read('lastName'),
              }),
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {mode === 'register' &&
          (['firstName', 'lastName'] as const).map((name) => (
            <label key={name}>
              {t(name)}
              <Input
                name={name}
                maxLength={100}
                autoComplete={
                  name === 'firstName' ? 'given-name' : 'family-name'
                }
                required
              />
            </label>
          ))}
        <label>
          {t('email')}
          <Input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          {t('password')}
          <Input
            name="password"
            type="password"
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            required
          />
        </label>
        {mode === 'register' && (
          <label>
            {t('repeat')}
            <Input
              name="repeat"
              type="password"
              autoComplete="new-password"
              required
            />
          </label>
        )}
        {error && <p role="alert">{t(error)}</p>}
        <Button disabled={busy} type="submit">
          {t(mode)}
        </Button>
      </form>
      {mode === 'login' ? (
        <div className="flex flex-wrap justify-between gap-3 underline">
          <Link state={state} to="/registracija">
            {t('register')}
          </Link>
          <Link state={state} to="/pozabljeno">
            {t('forgot')}
          </Link>
        </div>
      ) : (
        <Link className="underline" state={state} to="/prijava">
          {t('login')}
        </Link>
      )}
    </section>
  );
}
