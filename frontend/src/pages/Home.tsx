import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, SearchInput, SectionHeading } from '../components/ui';
import { ListingCard } from '../components/ListingCard';
import { categories, listings } from '../mocks/marketplace';
import { HeroArt } from '../components/HeroArt';
export function Home() {
  return (
    <div className="pt-6 sm:pt-8">
      <section className="grid items-center overflow-hidden rounded-3xl bg-forest text-cream lg:grid-cols-[53%_47%]">
        <div className="px-6 pt-9 sm:px-12 lg:py-14 lg:pr-0 xl:pl-16">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-apricot">
            <span className="w-7 border-t-2" />
            OD ŠTUDENTOV ZA ŠTUDENTE
          </p>
          <h1 className="my-5 text-[clamp(2.15rem,4.6vw,4rem)] leading-[1.08] tracking-[-0.045em]">
            Novo poglavje
            <br />
            za rabljene stvari.
          </h1>
          <p className="max-w-[28rem] leading-relaxed text-cream/90 sm:text-lg">
            Manj zapravljanja. Več priložnosti. Odkrij študentsko tržnico, kjer
            stvari dobijo novo življenje.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 max-sm:flex-col">
            <Button variant="accent" to="/oglasi">
              Razišči tržnico <ArrowRight size={18} />
            </Button>
            <Button variant="outline" to="/objavi">
              <Plus size={18} />
              Objavi oglas
            </Button>
          </div>
        </div>
        <HeroArt />
      </section>
      <div className="mx-auto mt-5 max-w-5xl">
        <SearchInput />
      </div>
      <section className="mt-12">
        <SectionHeading>Najdi svojo kategorijo.</SectionHeading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {categories.map(({ label, icon: Icon, color }) => (
            <Link
              key={label}
              to={'/oglasi?' + new URLSearchParams({ kategorija: label })}
              className={
                color +
                ' flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl px-3 text-center text-sm font-semibold text-forest hover:ring-2 hover:ring-forest'
              }
            >
              <Icon size={34} strokeWidth={1.6} />
              {label}
            </Link>
          ))}
        </div>
      </section>
      <section className="mt-14">
        <SectionHeading
          action={
            <Link
              className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold hover:underline"
              to="/oglasi"
            >
              Vsi oglasi <ArrowRight size={17} />
            </Link>
          }
        >
          Sveže na tržnici.
        </SectionHeading>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-6">
          {listings.slice(0, 8).map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>
      <section className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-sage p-7 text-forest md:p-12">
        <div>
          <h2 className="text-3xl">Tvoje stvari. Nova zgodba.</h2>
          <p className="mt-2">
            Kar ti ne potrebuješ več, nekdo drug ravno išče.
          </p>
        </div>
        <Button to="/objavi">
          <Plus size={18} />
          Objavi oglas
        </Button>
      </section>
    </div>
  );
}
