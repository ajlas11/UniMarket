import { PurchaseActions } from './Shopping';
import { Favorite } from '../components/Favorite';
import { session } from '../services/demo';
import { useCatalog } from '../hooks/useCatalog';
import { useUser } from '../hooks/useUser';
import { useTranslation } from 'react-i18next';
import { categoryKey } from '../mocks/marketplace';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  LockKeyhole,
  Phone,
  UserRound,
} from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { ProductGallery } from '../components/ProductGallery';
import {
  Badge,
  SoldBadge,
  Button,
  EmptyState,
  SectionHeading,
} from '../components/ui';

import {
  loadListing,
  reportedListings,
  reportListing,
  type DetailResult,
  relatedListings,
} from '../services/listingDetails';
import { euros } from '../services/price';

const dateFormat = (language: string) =>
  new Intl.DateTimeFormat(language, {
    dateStyle: 'long',
    timeZone: 'Europe/Ljubljana',
  });

function SellerPanel({ seller, owner }: { seller: string; owner?: string }) {
  const { t } = useTranslation();
  const user = useUser();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <section className="mt-7 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-sage">
          <UserRound aria-hidden />
        </span>
        <div>
          <h2 className="font-sans text-sm font-medium tracking-normal text-muted">
            {t('seller')}
          </h2>
          <p className="font-bold">{seller}</p>
        </div>
      </div>
      <div className="grid">
        <Button
          aria-expanded={open}
          aria-controls="contact"
          onClick={() => setOpen(!open)}
        >
          <Phone size={18} />
          {open ? t('hide') : t('contact')}
        </Button>
      </div>
      <div
        hidden={!open}
        id="contact"
        className="mt-4 rounded-xl bg-cream p-4 text-sm"
      >
        {user ? (
          <p>
            {t('phone')} · {session.contact(owner) || t('noPhone')}
          </p>
        ) : (
          <>
            <p className="flex items-start gap-2 leading-relaxed">
              <LockKeyhole className="mt-0.5 shrink-0" size={18} />
              {t('loginMessage')}
            </p>
            <Link
              to="/prijava"
              state={{ from: pathname }}
              className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
            >
              {t('signIn')}
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
export function ListingDetails() {
  const listings = useCatalog();
  const { t, i18n } = useTranslation();
  const viewer = useUser();
  const { id } = useParams();
  const { state } = useLocation();
  const back = '/oglasi' + (state?.listingSearch ?? '');
  const [result, setResult] = useState<DetailResult>();
  const [reports, setReports] = useState(reportedListings);
  useEffect(() => {
    let active = true;
    loadListing(listings, id).then(
      (value) => {
        if (active) setResult(value);
      },
      () => {
        if (active) setResult({ id, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [id, listings]);
  if (!result || result.id !== id) return <p role="status">{t('loading')}</p>;
  if (result.error)
    return (
      <EmptyState>
        <p role="alert">{t('failure')}</p>
        <Button to={back}>{t('backListings')}</Button>
      </EmptyState>
    );
  const listing = result.listing;
  if (!listing)
    return (
      <EmptyState>
        <h1 className="text-3xl">{t('listingMissing')}</h1>
        <p>{t('removed')}</p>
        <Button to={back}>{t('backListings')}</Button>
      </EmptyState>
    );
  const related = relatedListings(
    listings.filter((i) => !i.sold),
    listing,
  );
  return (
    <div className="pt-6 text-forest">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <nav
          aria-label={t('listingPath')}
          className="flex flex-wrap items-center gap-x-2 text-muted"
        >
          <Link className="py-3 hover:underline" to="/">
            {t('home')}
          </Link>
          <span aria-hidden>/</span>
          <Link className="py-3 hover:underline" to={back}>
            {t('listings')}
          </Link>
          <span aria-hidden>/</span>
          <Link
            className="py-3 hover:underline"
            to={
              '/oglasi?' + new URLSearchParams({ kategorija: listing.category })
            }
          >
            {t(categoryKey(listing.category))}
          </Link>
        </nav>
        <Link
          className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          to={back}
        >
          <ArrowLeft size={17} />
          {t('backListings')}
        </Link>
      </div>
      <article
        style={{ overflowWrap: 'anywhere' }}
        key={listing.id}
        className="grid items-start gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-12 xl:gap-16"
      >
        <ProductGallery listing={listing} />
        <div>
          <div className="flex items-center justify-between gap-3">
            {listing.sold ? (
              <SoldBadge />
            ) : (
              <Badge>{t(categoryKey(listing.category))}</Badge>
            )}
            <Favorite id={listing.id} />
          </div>
          <h1 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl xl:text-5xl">
            {listing.title}
          </h1>
          <p className="mt-4 text-3xl font-bold">
            {listing.price === 0
              ? t('free')
              : euros(i18n.language).format(listing.price)}
          </p>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            {listing.location} · {t(listing.condition)}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <CalendarDays size={16} />
            {t('published')}{' '}
            <time dateTime={listing.createdAt}>
              {dateFormat(i18n.language).format(new Date(listing.createdAt))}
            </time>
          </p>
          <section className="mt-6 border-t border-line pt-5">
            <h2 className="text-xl">{t('description')}</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-ink">
              {listing.description}
            </p>
          </section>
          {state?.saved && (
            <p
              role="status"
              className="mt-4 text-sm font-semibold text-success"
            >
              {t(state.published ? 'listingPublished' : 'saved')}
            </p>
          )}
          {viewer && viewer.email === listing.owner ? (
            <Button to={'/oglasi/' + id + '/uredi'}>{t('edit')}</Button>
          ) : (
            <>
              <PurchaseActions key={listing.id} item={listing} />
              <SellerPanel owner={listing.owner} seller={listing.seller} />
            </>
          )}
          {reports.has(listing.id) ? (
            <p role="status">{t('reported')}</p>
          ) : (
            <button
              className="min-h-11 underline text-sm"
              onClick={() => setReports(reportListing(listing.id))}
            >
              {t('report')}
            </button>
          )}
        </div>
      </article>
      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <SectionHeading>{t('similar')}</SectionHeading>
          <div className="grid auto-rows-fr gap-4 min-[440px]:grid-cols-2 md:grid-cols-3 lg:gap-6">
            {related.map((item) => (
              <ListingCard key={item.id} listing={item} alignPrice />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
