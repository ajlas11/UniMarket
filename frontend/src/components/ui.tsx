import { useTranslation } from 'react-i18next';
import type { ComponentProps, ReactNode } from 'react';
import { LoaderCircle, Search, SearchX } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
const styles = {
  primary: 'bg-forest text-white hover:bg-pine',
  accent: 'bg-apricot text-pine hover:bg-orange-200',
  outline: 'border border-cream/60 text-cream hover:bg-white/10',
};
type Action = { variant?: keyof typeof styles; children: ReactNode } & (
  (ComponentProps<'button'> & { to?: never }) | { to: string }
);
export function Button({ variant = 'primary', children, ...props }: Action) {
  const className =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold ' +
    styles[variant];
  if (props.to !== undefined)
    return (
      <Link className={className} to={props.to}>
        {children}
      </Link>
    );
  return (
    <button type="button" {...props} className={className}>
      {children}
    </button>
  );
}
export function IconButton(
  props: ComponentProps<'button'> & { 'aria-label': string },
) {
  return (
    <button
      type="button"
      {...props}
      className="grid size-11 place-items-center rounded-full bg-surface text-forest hover:bg-sage"
    />
  );
}
export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return (
    <input
      {...props}
      className={
        'min-h-12 min-w-0 rounded-xl border border-line bg-surface px-3 placeholder:text-muted focus:border-forest ' +
        className
      }
    />
  );
}
export function SearchInput() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate(
          '/oglasi?' +
            new URLSearchParams({
              q: String(new FormData(e.currentTarget).get('q')),
            }),
        );
      }}
      action="/oglasi"
      role="search"
      className="flex items-center gap-1 rounded-2xl border border-line bg-surface p-2 shadow-sm sm:gap-3 sm:p-3 sm:pl-6"
    >
      <Search aria-hidden className="hidden text-forest sm:block" />
      <Input
        type="search"
        name="q"
        aria-label={t('searchLabel')}
        placeholder={t('study')}
        className="flex-1 border-none text-sm sm:text-lg"
      />
      <Button type="submit">{t('search')}</Button>
    </form>
  );
}
type Content = { children: ReactNode };
export function SoldBadge() {
  const { t } = useTranslation();
  return (
    <span className="inline-flex rounded-full bg-forest px-3 py-1 text-sm font-bold text-white">
      {t('sold')}
    </span>
  );
}
export function Badge({ children }: Content) {
  return (
    <span className="inline-block rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest">
      {children}
    </span>
  );
}
export function Card({ children }: Content) {
  return (
    <article className="relative rounded-2xl border border-line bg-surface hover:border-forest/40">
      {children}
    </article>
  );
}
export function Container({ children }: Content) {
  return <div className="mx-auto w-[92%] max-w-7xl">{children}</div>;
}
export function LoadingSpinner() {
  const { t } = useTranslation();
  return (
    <span role="status">
      <LoaderCircle className="motion-safe:animate-spin" />
      <span className="sr-only">{t('loading')}</span>
    </span>
  );
}
export function LoadError({
  retry,
  message = 'loadError',
}: {
  retry: () => void;
  message?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-center gap-4 py-16 text-center">
      <p role="alert" className="text-error">
        {t(message)}
      </p>
      <Button onClick={retry}>{t('tryAgain')}</Button>
    </div>
  );
}
export function EmptyState({ children }: Content) {
  return (
    <div className="grid justify-items-center gap-4 py-20 text-center">
      <SearchX size={40} />
      {children}
    </div>
  );
}
export function SectionHeading({
  children,
  action,
}: Content & { action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-3 text-forest">
      <h2 className="text-2xl sm:text-3xl">{children}</h2>
      {action}
    </div>
  );
}
