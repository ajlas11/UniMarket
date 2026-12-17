import { Heart } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { Listing } from '../types/marketplace';
import { Card, IconButton } from './ui';
import { euros } from '../services/price';
export function ListingCard({
  listing,
  alignPrice = false,
}: {
  listing: Listing;
  alignPrice?: boolean;
}) {
  const location = useLocation();
  const listingSearch = location.state?.listingSearch ?? location.search;
  return (
    <Card>
      <Link
        to={'/oglasi/' + listing.id}
        state={{ listingSearch }}
        className={
          alignPrice ? 'flex h-full flex-col rounded-2xl' : 'block rounded-2xl'
        }
      >
        <img
          loading="lazy"
          src={listing.image}
          alt={listing.alt}
          className="aspect-[5/4] w-full rounded-t-2xl bg-sage object-contain p-4"
        />
        <div
          className={
            alignPrice ? 'flex grow flex-col p-3 sm:p-5' : 'p-3 sm:p-5'
          }
        >
          <p className="text-xs text-muted">{listing.category}</p>
          <h3 className="my-2 text-base sm:text-lg">{listing.title}</h3>
          <strong className="mt-auto text-lg text-forest">
            {euros.format(listing.price)}
          </strong>
        </div>
      </Link>
      <div className="absolute top-2 right-2">
        <IconButton
          disabled
          aria-label="Shranjevanje med priljubljene še ni na voljo"
        >
          <Heart size={20} />
        </IconButton>
      </div>
    </Card>
  );
}
