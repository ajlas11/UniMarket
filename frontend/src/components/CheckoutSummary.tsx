import { useTranslation } from 'react-i18next';
import { Check, MapPin, Wallet } from 'lucide-react';
import type { Details, Payment } from '../services/checkout';
import { euros } from '../services/price';

export const steps = [
  'deliveryAddress',
  'deliveryMethod',
  'paymentMethod',
  'reviewOrder',
  'orderConfirmation',
];
export function Stepper({
  step,
  back,
}: {
  step: number;
  back?: (index: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <ol
      aria-label={t('checkout')}
      className="mx-auto my-6 flex max-w-4xl text-forest"
    >
      {steps.map((key, i) => {
        const content = (
          <>
            <span
              className={
                'relative z-10 grid size-9 place-items-center rounded-full font-bold ' +
                (i < step
                  ? 'bg-forest text-white'
                  : i === step
                    ? 'bg-apricot text-pine'
                    : 'border border-line bg-white text-muted')
              }
            >
              {i < step ? <Check size={18} /> : i + 1}
            </span>
            <span className="sr-only text-center text-xs md:not-sr-only">
              {t(key)}
            </span>
          </>
        );
        const style =
          'relative flex w-full flex-col items-center gap-2 min-h-11';
        return (
          <li
            key={key}
            aria-current={i === step ? 'step' : undefined}
            className="relative min-w-0 flex-1"
          >
            {i > 0 && (
              <span
                className={
                  'absolute top-[17px] right-1/2 h-0.5 w-full ' +
                  (i <= step ? 'bg-forest' : 'bg-line')
                }
              />
            )}
            {i < step && back ? (
              <button
                type="button"
                className={style + ' hover:underline'}
                onClick={() => back(i)}
              >
                {content}
              </button>
            ) : (
              <span className={style + (i === step ? ' font-bold' : '')}>
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Costs({
  costs,
}: {
  costs: Pick<Details, 'subtotal' | 'shipping' | 'grandTotal'>;
}) {
  const { t, i18n } = useTranslation();
  const money = euros(i18n.language);
  return (
    <dl className="grid gap-3 text-sm">
      {(
        [
          ['subtotal', costs.subtotal],
          ['shipping', costs.shipping],
          ['total', costs.grandTotal],
        ] as const
      ).map(([key, value]) => (
        <div
          key={key}
          className="flex flex-wrap justify-between gap-2 last:border-t last:border-line last:pt-3 last:text-xl last:font-bold"
        >
          <dt>{t(key)}</dt>
          <dd>{money.format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
export function paymentHint(method: Payment) {
  return {
    card: 'Visa •••• 4242',
    paypal: 'nika@example.com',
    applePay: 'Mastercard •••• 1138',
    cash: '',
  }[method];
}
export function Fulfillment({ details }: { details: Details }) {
  const { t } = useTranslation();
  const { delivery, address, payment } = details;
  return (
    <div className="grid gap-4 text-sm">
      <section className="flex gap-3">
        <MapPin className="shrink-0" />
        <div>
          <h3 className="text-base">{t(delivery)}</h3>
          <p className="mb-2 text-muted">{t(delivery + 'Time')}</p>
          {address && (
            <address className="not-italic">
              {address.firstName} {address.lastName}
              <br />
              {address.street} {address.houseNumber}
              <br />
              {address.postalCode} {address.city}, {address.country}
              <br />
              {address.phone}
            </address>
          )}
        </div>
      </section>
      <section className="flex gap-3 border-t border-line pt-4">
        <Wallet />
        <div>
          <h3>{t('paymentMethod')}</h3>
          {payment ? (
            <p>
              {t(payment)} {paymentHint(payment)}
            </p>
          ) : (
            t('nothingDue')
          )}
        </div>
      </section>
    </div>
  );
}
