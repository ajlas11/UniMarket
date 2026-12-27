import { Checkout } from './Checkout';
import { Costs, Fulfillment, Stepper } from '../components/CheckoutSummary';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, ShoppingCart, Trash2 } from 'lucide-react';
import { Button, EmptyState, IconButton, SoldBadge } from '../components/ui';
import { ListingImage } from '../components/ListingImage';
import { useCatalog } from '../hooks/useCatalog';
import { useShopping } from '../hooks/useShopping';
import { canPurchase } from '../services/catalog';
import { shopping, total, type Product } from '../services/shopping';
import { euros } from '../services/price';
import type { Listing } from '../types/marketplace';

function PurchaseStatus({ multiple }: { multiple: boolean }) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, []);
  return visible ? (
    <p role="status" className="text-sm font-semibold text-success">
      {t(multiple ? 'itemsPurchased' : 'itemPurchased')}
    </p>
  ) : null;
}

export function PurchaseActions({ item }: { item: Listing }) {
  const { t } = useTranslation();
  const { cart } = useShopping();
  const [added, setAdded] = useState(false);
  if (!canPurchase(item)) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {cart.some((p) => p.id === item.id) ? (
        <Button to="/kosarica">
          <ShoppingCart size={18} />
          {t('viewCart')}
        </Button>
      ) : (
        <Button onClick={() => setAdded(shopping.add(item.id))}>
          <ShoppingCart size={18} />
          {t('addCart')}
        </Button>
      )}
      <Button variant="accent" to={'/nakup/' + item.id}>
        {t(item.price === 0 ? 'claim' : 'buyNow')}
      </Button>
      {added && (
        <p role="status" className="w-full text-sm font-semibold text-success">
          {t('cartAdded')}
        </p>
      )}
    </div>
  );
}

function Row({
  item,
  sold = false,
  unavailable = false,
  removable = false,
}: {
  item: Product;
  sold?: boolean;
  unavailable?: boolean;
  removable?: boolean;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-center gap-3 border-b border-line py-4">
      <ListingImage
        alt=""
        image={item.image}
        className="size-16 shrink-0 rounded-xl object-cover sm:size-24"
      />
      <div className="min-w-0 flex-1">
        <Link className="font-bold hover:underline" to={'/oglasi/' + item.id}>
          {item.title}
        </Link>
        <p className="text-sm text-muted">
          {t('seller')} · {item.seller} · {item.location}
        </p>
        <strong>
          {item.price === 0
            ? t('free')
            : euros(i18n.language).format(item.price)}
        </strong>
        {sold && (
          <div className="mt-1">
            <SoldBadge />
          </div>
        )}
        {unavailable && (
          <p className="text-sm text-error">{t('unavailable')}</p>
        )}
      </div>
      {removable && (
        <IconButton
          aria-label={t('remove', { label: item.title })}
          onClick={() => shopping.remove(item.id)}
        >
          <Trash2 size={19} />
        </IconButton>
      )}
    </div>
  );
}
function Total({ items }: { items: readonly Product[] }) {
  const { t, i18n } = useTranslation();
  return (
    <p className="flex flex-wrap justify-between gap-2 text-xl font-bold">
      {t('total')} <span>{euros(i18n.language).format(total(items))}</span>
    </p>
  );
}

export function ShoppingPage({ checkout = false }: { checkout?: boolean }) {
  const { t } = useTranslation();
  const { cart } = useShopping();
  const listings = useCatalog();
  const { id } = useParams();

  const direct = listings.find((item) => item.id === id);
  const products = id ? (direct ? [direct] : []) : cart;
  const rows = products.map((saved) => ({
    saved,
    current: listings.find((item) => item.id === saved.id),
  }));
  const reviewed = rows.flatMap(({ current }) =>
    current && canPurchase(current) ? [current] : [],
  );
  const valid = products.length > 0 && reviewed.length === products.length;
  if (checkout && valid)
    return (
      <Checkout key={id ?? 'cart'} items={reviewed} id={id}>
        {reviewed.map((item) => (
          <Row key={item.id} item={item} />
        ))}
      </Checkout>
    );
  return (
    <section className="panel max-w-3xl">
      <h1>{t(checkout ? 'checkout' : 'cart')}</h1>
      {!products.length ? (
        <EmptyState>
          {t(id ? 'listingMissing' : 'emptyCart')}
          <Button to="/oglasi">{t('browse')}</Button>
        </EmptyState>
      ) : (
        <>
          <div>
            {checkout && <h2 className="text-xl">{t('summary')}</h2>}
            {rows.map(({ current, saved }) => (
              <Row
                key={saved.id}
                item={current ?? saved}
                sold={current?.sold}
                unavailable={!current || !canPurchase(current)}
                removable={!checkout}
              />
            ))}
          </div>
          <Total items={reviewed} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              className="inline-flex min-h-11 items-center underline"
              to={checkout ? (id ? '/oglasi/' + id : '/kosarica') : '/oglasi'}
            >
              {t(checkout ? (id ? 'backProduct' : 'viewCart') : 'browse')}
            </Link>
            {valid && !checkout && <Button to="/nakup">{t('checkout')}</Button>}
          </div>
        </>
      )}
    </section>
  );
}

export function Orders({ confirmation = false }: { confirmation?: boolean }) {
  const { t, i18n } = useTranslation();
  const { orders } = useShopping();
  const { state } = useLocation();
  const { id } = useParams();
  const visible = confirmation
    ? orders.filter((order) => order.id === id)
    : orders;
  return (
    <>
      {confirmation && visible.length > 0 && <Stepper step={4} />}
      <section id="history" className="panel max-w-2xl">
        {confirmation ? (
          <h1>
            {visible.length ? (
              <>
                <CheckCircle2
                  aria-hidden
                  size={56}
                  className="mb-4 rounded-full bg-sage p-2 text-success"
                />{' '}
                {t('confirmed')}
              </>
            ) : (
              t('notFound')
            )}
          </h1>
        ) : (
          <h2 className="text-2xl">{t('history')}</h2>
        )}
        {!confirmation && !visible.length && <p>{t('noOrders')}</p>}
        {visible.map((order) => (
          <article key={order.id} className="grid gap-3">
            {confirmation && state?.purchased && (
              <PurchaseStatus multiple={order.products.length > 1} />
            )}
            {confirmation && <h2 className="text-xl">{t('summary')}</h2>}
            <strong>
              {t('orderNumber')} UM-{order.id.slice(0, 8).toUpperCase()}
            </strong>
            <time className="text-sm text-muted" dateTime={order.createdAt}>
              {new Date(order.createdAt).toLocaleString(i18n.language)}
            </time>
            {order.products.map((item) => (
              <Row key={item.id} item={item} sold />
            ))}
            <Costs costs={order.details} />
            <Fulfillment details={order.details} />
          </article>
        ))}
        {confirmation && (
          <div className="flex flex-wrap gap-3">
            <Button to="/profil#history">{t('viewHistory')}</Button>
            <Button variant="accent" to="/oglasi">
              {t('continueShopping')}
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
