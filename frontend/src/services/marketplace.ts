import i18n from '../i18n.ts';
export const sorts = {
  newest: 'newest',
  oldest: 'oldest',
  asc: 'asc',
  desc: 'desc',
};
export type Filters = { kategorija: string; min: string; max: string };
export type Criteria = Filters & { q: string; sort: string; page: string };
export const emptyFilters = { kategorija: '', min: '', max: '' };
export const normalize = (text: string) =>
  text.normalize('NFC').trim().replace(/\s+/gu, ' ');
export function priceError({ min, max }: Filters) {
  if ([min, max].some((value) => Number(value) < 0)) return 'negative';
  if (
    [min, max].some(
      (value) =>
        value &&
        (!/^\d+([.]\d{1,2})?$/.test(value) || !Number.isFinite(Number(value))),
    )
  )
    return 'invalidPrice';
  if (min && max && Number(min) > Number(max)) return 'range';
  return '';
}
export function readCriteria(
  params: URLSearchParams,
  labels: string[],
): Criteria {
  const get = (key: string) => params.get(key) ?? '';
  const filters = {
    kategorija: labels.includes(get('kategorija')) ? get('kategorija') : '',
    min: get('min').replace(',', '.'),
    max: get('max').replace(',', '.'),
  };
  if (priceError(filters)) {
    filters.min = '';
    filters.max = '';
  }
  return {
    ...filters,
    q: normalize(get('q')),
    sort: Object.hasOwn(sorts, get('sort')) ? get('sort') : 'newest',
    page: get('page'),
  };
}
export function resultCount(total: number) {
  return i18n.t('count', { count: total });
}
