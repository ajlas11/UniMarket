import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Box,
  CheckCircle2,
  CreditCard,
  MapPin,
  Smartphone,
  Truck,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Button, Input } from '../components/ui';
import {
  Costs,
  Fulfillment,
  Stepper,
  steps,
  paymentHint,
} from '../components/CheckoutSummary';
import {
  checkoutDetails,
  emptyAddress,
  fees,
  fields,
  payments,
  quote,
  savedAddress,
  validField,
  type Delivery,
  type Payment,
} from '../services/checkout';
import { shopping, total } from '../services/shopping';
import { euros } from '../services/price';
import type { Listing } from '../types/marketplace';

const icons: Record<Delivery | Payment, LucideIcon> = {
  standard: Truck,
  express: Zap,
  locker: Box,
  pickup: MapPin,
  card: CreditCard,
  paypal: Wallet,
  applePay: Smartphone,
  cash: Banknote,
};
function Choice({
  option,
  hint,
  price,
  selected,
  change,
}: {
  option: Delivery | Payment;
  hint: string;
  price?: string;
  selected: boolean;
  change: () => void;
}) {
  const { t } = useTranslation();
  const Icon = icons[option];
  return (
    <label
      className={
        'flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border p-3 sm:p-4 ' +
        (selected
          ? 'border-forest bg-sage/40 ring-1 ring-forest'
          : 'border-line hover:border-forest')
      }
    >
      <input
        type="radio"
        name={price ? 'delivery' : 'payment'}
        value={option}
        checked={selected}
        onChange={change}
        className="size-4 shrink-0 accent-forest"
      />
      <Icon className="shrink-0" size={22} />
      <span className="min-w-0 flex-1">
        <strong>{t(option)}</strong>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      {price && <strong className="text-sm">{price}</strong>}
    </label>
  );
}
export function Checkout({
  items,
  id,
  children,
}: {
  items: Listing[];
  id?: string;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState(emptyAddress);
  const [delivery, setDelivery] = useState<Delivery>(
    total(items) === 0 ? 'pickup' : 'standard',
  );
  const [payment, setPayment] = useState<Payment>('card');
  const [validate, setValidate] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const costs = quote(total(items), delivery);
  const selection = { delivery, address, payment };
  const details = checkoutDetails(costs.subtotal, selection);
  const pickup = delivery === 'pickup';
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  function next() {
    if (!details) {
      setStep(0);
      setValidate(true);
      return;
    }
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    const order = shopping.confirm(items, selection);
    if (order)
      navigate('/narocilo/' + order, {
        replace: true,
        state: { purchased: true },
      });
    else setFailed(true);
  }
  return (
    <div className="mx-auto max-w-6xl text-forest">
      <Stepper step={step} back={setStep} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            next();
          }}
          className="grid min-w-0 gap-5 rounded-3xl border border-line bg-white p-5 wrap-anywhere sm:p-8"
        >
          <h1
            className="text-2xl focus:outline-none sm:text-3xl"
            tabIndex={-1}
            ref={heading}
          >
            {t(steps[step])}
          </h1>
          {step === 0 && (
            <>
              <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
                <input
                  type="checkbox"
                  className="size-5 accent-forest"
                  checked={pickup}
                  onChange={(e) =>
                    setDelivery(e.target.checked ? 'pickup' : 'standard')
                  }
                />
                {t('pickup')}
              </label>
              {pickup ? (
                <p>{t('pickupTime')}</p>
              ) : (
                <>
                  <button
                    type="button"
                    className="flex min-h-12 items-center gap-2 rounded-xl border border-line px-3 text-left text-sm font-semibold hover:bg-sage"
                    onClick={() => setAddress(savedAddress)}
                  >
                    <MapPin size={18} />
                    {t('useSaved')}
                  </button>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.map((key) => {
                      const invalid =
                        validate && !validField(key, address[key]);
                      return (
                        <label
                          key={key}
                          className="grid min-w-0 gap-1 text-sm font-semibold"
                        >
                          {t(key)}
                          <Input
                            name={key}
                            required
                            maxLength={100}
                            type={key === 'phone' ? 'tel' : 'text'}
                            value={address[key]}
                            aria-invalid={invalid}
                            onChange={(event) =>
                              setAddress({
                                ...address,
                                [key]: event.target.value,
                              })
                            }
                          />
                          {invalid && (
                            <span className="text-xs text-error">
                              {t(
                                !address[key].trim()
                                  ? 'fieldRequired'
                                  : key === 'phone'
                                    ? 'invalidPhone'
                                    : 'invalidField',
                              )}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                  {validate && !details && (
                    <p role="alert" className="text-sm text-error">
                      {t('checkAddress')}
                    </p>
                  )}
                </>
              )}
            </>
          )}
          {step === 1 && (
            <fieldset className="grid min-w-0 gap-3">
              <legend className="sr-only">{t('deliveryMethod')}</legend>
              {(Object.keys(fees) as Delivery[]).map((option) => (
                <Choice
                  key={option}
                  option={option}
                  selected={delivery === option}
                  change={() => setDelivery(option)}
                  hint={t(option + 'Time')}
                  price={
                    fees[option]
                      ? euros(i18n.language).format(fees[option] / 100)
                      : t('free')
                  }
                />
              ))}
              {!details && <p className="text-sm">{t('checkAddress')}</p>}
            </fieldset>
          )}
          {step === 2 &&
            (costs.grandTotal === 0 ? (
              <p>{t('nothingDue')}</p>
            ) : (
              <fieldset className="grid min-w-0 gap-3">
                <legend className="sr-only">{t('paymentMethod')}</legend>
                {payments.map((option) => (
                  <Choice
                    key={option}
                    option={option}
                    selected={payment === option}
                    change={() => setPayment(option)}
                    hint={paymentHint(option)}
                  />
                ))}
              </fieldset>
            ))}
          {step === 3 && details && <Fulfillment details={details} />}
          {failed && (
            <p role="alert" className="text-error">
              {t('failure')}
            </p>
          )}
          <small className="text-sm text-muted">{t('noPayment')}</small>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            {step === 0 ? (
              <Link
                className="flex min-h-11 items-center gap-1 text-sm underline"
                to={id ? '/oglasi/' + id : '/kosarica'}
              >
                <ArrowLeft size={16} />
                {t(id ? 'backProduct' : 'viewCart')}
              </Link>
            ) : (
              <button
                type="button"
                className="flex min-h-11 items-center gap-1 text-sm font-bold"
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeft size={16} />
                {t('previousStep')}
              </button>
            )}
            <Button type="submit">
              {step === 3 ? (
                <>
                  <CheckCircle2 size={18} />
                  {t('confirmPurchase')}
                </>
              ) : (
                <>
                  {t(
                    step === 1 && !details ? 'deliveryAddress' : 'continueStep',
                  )}
                  <ArrowRight size={18} />
                </>
              )}
            </Button>
          </div>
        </form>
        <aside
          className={
            (step === 3 ? 'order-first lg:order-last ' : '') +
            'grid min-w-0 gap-4 rounded-3xl border border-line bg-white p-5 wrap-anywhere sm:p-7 lg:sticky lg:top-5'
          }
        >
          <h2 className="text-xl">{t('summary')}</h2>
          <div className="lg:max-h-[42vh] lg:overflow-y-auto">{children}</div>
          <Costs costs={costs} />
        </aside>
      </div>
    </div>
  );
}
