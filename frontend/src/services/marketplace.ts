import i18n from '../i18n.ts';
import type { Listing } from '../types/marketplace';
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
const lower = (text: string) => normalize(text).toLocaleLowerCase('sl-SI');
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
export function browse(items: Listing[], criteria: Criteria) {
  const { q, kategorija, min, max, sort, page } = criteria;
  const keyword = lower(q);
  const matches = items.filter(
    (item) =>
      (!kategorija || item.category === kategorija) &&
      (!min || item.price >= Number(min)) &&
      (!max || item.price <= Number(max)) &&
      (!keyword ||
        lower(item.title).includes(keyword) ||
        lower(item.description).includes(keyword)),
  );
  matches.sort((a, b) => {
    if (sort === 'asc') return a.price - b.price;
    if (sort === 'desc') return b.price - a.price;
    const date = a.createdAt.localeCompare(b.createdAt);
    return sort === 'oldest' ? date : -date;
  });
  const size = 12;
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = /^[1-9]\d*$/.test(page) ? Math.min(Number(page), pages) : 1;
  return {
    items: matches.slice((current - 1) * size, current * size),
    total: matches.length,
    current,
    pages,
  };
}
export function resultCount(total: number) {
  return i18n.t('count', { count: total });
}
