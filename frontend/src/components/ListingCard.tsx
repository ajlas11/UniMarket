import { useTranslation } from 'react-i18next';
import { categoryKey } from '../mocks/marketplace';
import { Favorite } from './Favorite';
import { Link, useLocation } from 'react-router-dom';
import type { Listing } from '../types/marketplace';
import { ListingImage } from './ListingImage';
import { Card, SoldBadge } from './ui';
import { euros } from '../services/price';
export function ListingCard({
  listing,
  alignPrice = false,
}: {
  listing: Listing;
  alignPrice?: boolean;
}) {
  const { t, i18n } = useTranslation();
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
        {listing.sold && (
          <span className="absolute left-2 top-3">
            <SoldBadge />
          </span>
        )}
        <ListingImage
          image={listing.image}
          alt={t(listing.alt)}
          className="aspect-[5/4] w-full rounded-t-2xl bg-sage object-contain p-4"
        />
        <div
          className={
            alignPrice ? 'flex grow flex-col p-3 sm:p-5' : 'p-3 sm:p-5'
          }
        >
          <p className="text-xs text-muted">
            {t(categoryKey(listing.category))}
          </p>
          <h3 className="my-2 wrap-anywhere text-base sm:text-lg">
            {listing.title}
          </h3>
          <strong className="mt-auto text-lg text-forest">
            {listing.price === 0
              ? t('free')
              : euros(i18n.language).format(listing.price)}
          </strong>
        </div>
      </Link>
      <div className="absolute top-2 right-2">
        <Favorite id={listing.id} />
      </div>
    </Card>
  );
}
