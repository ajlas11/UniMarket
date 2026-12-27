import { useTranslation } from 'react-i18next';
import { categoryKey } from '../mocks/marketplace';
import { euros } from '../services/price';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { Button, IconButton, Input } from '../components/ui';
import { MarketplaceFilters } from '../components/marketplace/MarketplaceFilters';
import { ListingGrid } from '../components/marketplace/ListingGrid';
import { Pagination } from '../components/marketplace/Pagination';
import { useMarketplaceFilters } from '../hooks/useMarketplaceFilters';
import {
  normalize,
  resultCount,
  sorts,
  type Filters,
} from '../services/marketplace';
function SearchBar({
  query,
  submit,
}: {
  query: string;
  submit: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(query);
  return (
    <form
      role="search"
      className="my-7 flex items-center rounded-2xl border border-line bg-white p-2 sm:gap-2 sm:p-3 sm:pl-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit(normalize(draft));
      }}
    >
      <Search aria-hidden className="hidden text-forest sm:block" />
      <Input
        aria-label={t('searchListings')}
        className="flex-1 border-none"
        placeholder={t('query')}
        name="q"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      {(draft || query) && (
        <IconButton
          aria-label={t('clearSearch')}
          onClick={() => {
            setDraft('');
            submit('');
          }}
        >
          <X size={18} />
        </IconButton>
      )}
      <Button type="submit">{t('search')}</Button>
    </form>
  );
}
export function Marketplace() {
  const { t, i18n } = useTranslation();
  const { key } = useLocation();
  const { criteria, results, update, clear } = useMarketplaceFilters();
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, reset] = useState(0);
  const chips = {
    q: criteria.q,
    kategorija: criteria.kategorija && t(categoryKey(criteria.kategorija)),
    min:
      criteria.min &&
      t('fromPrice', {
        price: euros(i18n.language).format(Number(criteria.min)),
      }),
    max:
      criteria.max &&
      t('toPrice', {
        price: euros(i18n.language).format(Number(criteria.max)),
      }),
  };
  const active = Object.entries(chips).filter(([, label]) => label);
  const count = active.filter(([name]) => name !== 'q').length;
  const form = (
    <MarketplaceFilters
      key={key + revision}
      value={criteria}
      apply={(filters: Filters) => {
        dialog.current?.close();
        update(filters);
      }}
      clear={() => {
        dialog.current?.close();
        clear();
      }}
    />
  );
  return (
    <div className="pt-7 text-forest">
      <nav
        aria-label={t('path')}
        className="mb-5 flex gap-3 text-sm text-muted"
      >
        <Link to="/" className="hover:underline">
          {t('home')}
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{t('listings')}</span>
      </nav>
      <h1 className="text-4xl sm:text-5xl">{t('market')}</h1>
      <p className="mt-3 text-muted">{t('subtitle')}</p>
      <SearchBar key={key} query={criteria.q} submit={(q) => update({ q })} />
      <div className="grid items-start gap-7 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-10">
        <aside className="hidden rounded-2xl border border-line bg-white p-5 lg:block">
          <h2 className="mb-4 flex items-center gap-2 text-xl">
            <SlidersHorizontal size={19} />
            {t('filters')}
          </h2>
          {form}
        </aside>
        <section className="min-w-0" aria-label={t('results')}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 role="status" className="w-full text-xl sm:w-auto">
              {results.data
                ? resultCount(results.data.total)
                : results.loading && t('loading')}
            </h2>
            <button
              className="flex min-h-12 items-center gap-2 rounded-xl bg-sage px-3 text-sm font-bold sm:ml-auto lg:hidden"
              aria-haspopup="dialog"
              onClick={() => dialog.current?.showModal()}
            >
              <SlidersHorizontal size={18} />
              {t('filters')} ({count})
            </button>
            <select
              aria-label={t('sort')}
              value={criteria.sort}
              onChange={(e) => update({ sort: e.target.value })}
              className="min-h-12 rounded-xl border border-line bg-white px-3 text-sm font-semibold"
            >
              {Object.entries(sorts).map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
          </div>
          {active.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {active.map(([name, label]) => (
                <button
                  key={name}
                  onClick={() => update({ [name]: '' })}
                  aria-label={t('remove', { label })}
                  className="flex min-h-11 max-w-full items-center gap-2 rounded-full bg-sage px-4 text-sm hover:bg-apricot"
                >
                  <span className="truncate">{label}</span>
                  <X className="shrink-0" size={16} />
                </button>
              ))}
            </div>
          )}
          <ListingGrid
            items={results.data?.items ?? []}
            clear={clear}
            loading={results.loading}
            error={results.error}
            retry={results.retry}
          />
          {results.data && (
            <Pagination
              current={results.data.current}
              pages={results.data.pages}
              go={(page) => update({ page: String(page) })}
            />
          )}
        </section>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="filters-title"
        className="m-auto max-h-[92dvh] w-[94%] max-w-sm overscroll-contain rounded-2xl bg-white p-5 text-forest backdrop:bg-pine/50"
        onClose={() => reset((i) => i + 1)}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="filters-title" className="text-xl">
            {t('filters')}
          </h2>
          <IconButton
            aria-label={t('closeFilters')}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </IconButton>
        </div>
        {form}
      </dialog>
    </div>
  );
}
