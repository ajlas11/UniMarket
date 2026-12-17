import { useTranslation } from 'react-i18next';
import { categoryKey } from '../../mocks/marketplace';
import { useId, useState } from 'react';
import { categories } from '../../mocks/marketplace';
import { priceError, type Filters } from '../../services/marketplace';
import { Input, Button } from '../ui';
type Props = {
  value: Filters;
  apply: (filters: Filters) => void;
  clear: () => void;
};
export function MarketplaceFilters({ value, apply, clear }: Props) {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const id = useId();
  return (
    <form
      className="grid gap-6 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const price = (name: string) =>
          String(data.get(name)).trim().replace(',', '.');
        const filters = {
          kategorija: String(data.get('kategorija')),
          min: price('min'),
          max: price('max'),
        };
        const message = priceError(filters);
        setError(message);
        if (!message) apply(filters);
      }}
    >
      <fieldset>
        <legend className="mb-2 font-bold">{t('category')}</legend>
        {['', ...categories.map((c) => c.label)].map((label) => (
          <label
            key={label}
            className="flex min-h-11 cursor-pointer items-center gap-3 hover:text-forest"
          >
            <input
              className="size-4 shrink-0 accent-forest"
              type="radio"
              name="kategorija"
              value={label}
              defaultChecked={label === value.kategorija}
            />
            {label ? t(categoryKey(label)) : t('allCategories')}
          </label>
        ))}
      </fieldset>
      <div className="border-t border-line pt-5">
        <div className="grid grid-cols-2 gap-3">
          {(['min', 'max'] as const).map((key) => (
            <label key={key} className="font-semibold">
              {key === 'min' ? t('minPrice') : t('maxPrice')}
              <Input
                name={key}
                inputMode="decimal"
                defaultValue={value[key]}
                aria-invalid={!!error}
                aria-describedby={error ? id : undefined}
                onChange={() => setError('')}
                className="mt-2 w-full font-normal"
              />
            </label>
          ))}
        </div>
        {error && (
          <p id={id} role="alert" className="mt-2 text-error">
            {t(error)}
          </p>
        )}
      </div>
      <div className="grid gap-1">
        <Button type="submit">{t('apply')}</Button>
        <button
          type="button"
          className="min-h-11 font-semibold text-forest hover:underline"
          onClick={clear}
        >
          {t('clear')}
        </button>
      </div>
    </form>
  );
}
