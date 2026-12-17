import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Heart,
  LockKeyhole,
  Phone,
  UserRound,
} from 'lucide-react';
import { ListingCard } from '../components/ListingCard';
import { ProductGallery } from '../components/ProductGallery';
import { Badge, Button, EmptyState, SectionHeading } from '../components/ui';
import { listings } from '../mocks/marketplace';
import { findListing, relatedListings } from '../services/listingDetails';
import { euros } from '../services/price';

const dateFormat = new Intl.DateTimeFormat('sl-SI', {
  dateStyle: 'long',
  timeZone: 'Europe/Ljubljana',
});

function SellerPanel({ seller }: { seller: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="mt-7 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-sage">
          <UserRound aria-hidden />
        </span>
        <div>
          <h2 className="font-sans text-sm font-medium tracking-normal text-muted">
            Prodajalec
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
          {open ? 'Skrij obvestilo' : 'Prikaži kontakt'}
        </Button>
      </div>
      <div
        hidden={!open}
        id="contact"
        className="mt-4 rounded-xl bg-cream p-4 text-sm"
      >
        <p className="flex items-start gap-2 leading-relaxed">
          <LockKeyhole className="mt-0.5 shrink-0" size={18} />
          Za ogled telefonske številke prodajalca se moraš prijaviti.
        </p>
        <Link
          to="/prijava"
          className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          Prijavi se
        </Link>
      </div>
    </section>
  );
}
export function ListingDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const back = '/oglasi' + (state?.listingSearch ?? '');
  const listing = findListing(listings, id);
  if (!listing)
    return (
      <EmptyState>
        <h1 className="text-3xl">Oglasa ni mogoče najti.</h1>
        <p>Oglas ne obstaja ali pa je bil odstranjen.</p>
        <Button to={back}>Nazaj na oglase</Button>
      </EmptyState>
    );
  const related = relatedListings(listings, listing);
  return (
    <div className="pt-6 text-forest">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <nav
          aria-label="Pot do oglasa"
          className="flex flex-wrap items-center gap-x-2 text-muted"
        >
          <Link className="py-3 hover:underline" to="/">
            Domov
          </Link>
          <span aria-hidden>/</span>
          <Link className="py-3 hover:underline" to={back}>
            Oglasi
          </Link>
          <span aria-hidden>/</span>
          <Link
            className="py-3 hover:underline"
            to={
              '/oglasi?' + new URLSearchParams({ kategorija: listing.category })
            }
          >
            {listing.category}
          </Link>
        </nav>
        <Link
          className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          to={back}
        >
          <ArrowLeft size={17} />
          Nazaj na oglase
        </Link>
      </div>
      <article
        key={listing.id}
        className="grid items-start gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-12 xl:gap-16"
      >
        <ProductGallery listing={listing} />
        <div>
          <div className="flex items-center justify-between gap-3">
            <Badge>{listing.category}</Badge>
            <Link
              to="/prijava"
              aria-label="Prijavi se za dodajanje med priljubljene"
              className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-white hover:bg-sage"
            >
              <Heart size={22} />
            </Link>
          </div>
          <h1 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl xl:text-5xl">
            {listing.title}
          </h1>
          <p className="mt-4 text-3xl font-bold">
            {euros.format(listing.price)}
          </p>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <CalendarDays size={16} />
            Objavljeno{' '}
            <time dateTime={listing.createdAt}>
              {dateFormat.format(new Date(listing.createdAt))}
            </time>
          </p>
          <section className="mt-6 border-t border-line pt-5">
            <h2 className="text-xl">Opis oglasa</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-ink">
              {listing.description}
            </p>
          </section>
          <SellerPanel seller={listing.seller} />
        </div>
      </article>
      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <SectionHeading>Podobni oglasi.</SectionHeading>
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
