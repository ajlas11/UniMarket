import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Listing } from '../mocks/marketplace';
import { Card, IconButton } from './ui';
const euros = new Intl.NumberFormat('sl-SI', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
});
export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Card>
      <Link to={'/oglasi/' + listing.id} className="block rounded-2xl">
        <img
          loading="lazy"
          src={'/' + listing.id + '.svg'}
          alt={listing.alt}
          className="aspect-[5/4] w-full rounded-t-2xl bg-sage object-contain p-4"
        />
        <div className="p-3 sm:p-5">
          <p className="text-xs text-muted">{listing.category}</p>
          <h3 className="my-2 text-base sm:text-lg">{listing.title}</h3>
          <strong className="text-lg text-forest">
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
