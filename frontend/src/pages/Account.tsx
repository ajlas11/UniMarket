import { useState } from 'react';
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input } from '../components/ui';
import { session, type Mode } from '../services/demo';
import { useUser } from '../hooks/useUser';
export function Protected() {
  const location = useLocation();
  return useUser() ? (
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
  const navigate = useNavigate();
  const { state } = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const user = useUser();
  if (user) return <Navigate replace to={state?.from ?? '/profil'} />;
  const next = {
    register: '/potrdi',
    forgot: '/ponastavi',
    reset: '/prijava',
    login: '',
    verify: '',
  }[mode];
  return (
    <section className="panel max-w-md">
      <h1>{t(mode)}</h1>
      <p className="rounded-xl bg-sage p-3 text-sm">{t('demo')}</p>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (key: string) => String(data.get(key) ?? '');
          setBusy(true);
          try {
            const message = await session.submit(
              mode,
              read('email'),
              read('password'),
              read('repeat'),
            );
            setError(message);
            if (!message && next) navigate(next, { state });
          } catch {
            setError('failure');
          } finally {
            setBusy(false);
          }
        }}
      >
        {mode !== 'verify' && mode !== 'reset' && (
          <label>
            {t('email')}
            <Input type="email" name="email" autoComplete="email" required />
          </label>
        )}
        {mode !== 'verify' && mode !== 'forgot' && (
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
        )}
        {(mode === 'register' || mode === 'reset') && (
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
        <>
          <Button variant="accent" onClick={session.google}>
            {t('google')}
          </Button>
          <div className="flex flex-wrap justify-between gap-3 underline">
            <Link state={state} to="/registracija">
              {t('register')}
            </Link>
            <Link state={state} to="/pozabljeno">
              {t('forgot')}
            </Link>
          </div>
        </>
      ) : (
        <Link className="underline" state={state} to="/prijava">
          {t('login')}
        </Link>
      )}
    </section>
  );
}
