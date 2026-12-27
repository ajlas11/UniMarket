import { HttpError } from './httpError.js';
import type {
  ListingInput,
  ListingQuery,
  ListingUpdate,
} from '../types/listing.js';

const maxPrice = 1_000_000;
const maxInteger = 2_147_483_647;
const textLimits = { title: 120, description: 5000, location: 120 } as const;
const textLabels = {
  title: 'Naslov',
  description: 'Opis',
  location: 'Lokacija',
} as const;
const sorts = ['newest', 'oldest', 'asc', 'desc'] as const;

function readText(value: unknown, field: keyof typeof textLimits): string {
  const text = typeof value === 'string' ? value.trim() : '';
  // PostgreSQL text columns cannot store null characters.
  if (!text || text.includes('\0'))
    throw new HttpError(400, `${textLabels[field]} je obvezen podatek.`);
  if (text.length > textLimits[field])
    throw new HttpError(
      400,
      `${textLabels[field]}: dovoljenih je največ ${textLimits[field]} znakov.`,
    );
  return text;
}

function readPrice(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > maxPrice ||
    Number(value.toFixed(2)) !== value
  )
    throw new HttpError(
      400,
      'Cena mora biti med 0 in 1.000.000 € z največ dvema decimalkama.',
    );
  return value;
}

function readCategory(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
    throw new HttpError(400, 'Izberite kategorijo.');
  return value.trim();
}

function readCondition(value: unknown): 'new' | 'used' {
  if (value !== 'new' && value !== 'used')
    throw new HttpError(400, 'Stanje mora biti "new" ali "used".');
  return value;
}

export function parseListingInput(body: unknown): ListingInput {
  const data = (body ?? {}) as Record<string, unknown>;
  return {
    title: readText(data.title, 'title'),
    description: readText(data.description, 'description'),
    price: readPrice(data.price),
    category: readCategory(data.category),
    condition: readCondition(data.condition),
    location: readText(data.location, 'location'),
  };
}

export function parseListingUpdate(body: unknown): ListingUpdate {
  const data = (body ?? {}) as Record<string, unknown>;
  const update: ListingUpdate = {};
  if (data.title !== undefined) update.title = readText(data.title, 'title');
  if (data.description !== undefined)
    update.description = readText(data.description, 'description');
  if (data.price !== undefined) update.price = readPrice(data.price);
  if (data.category !== undefined)
    update.category = readCategory(data.category);
  if (data.condition !== undefined)
    update.condition = readCondition(data.condition);
  if (data.location !== undefined)
    update.location = readText(data.location, 'location');
  if (data.sold !== undefined) {
    if (typeof data.sold !== 'boolean')
      throw new HttpError(400, 'Polje "sold" mora biti true ali false.');
    update.sold = data.sold;
  }
  if (!Object.keys(update).length)
    throw new HttpError(400, 'Ni podatkov za posodobitev.');
  return update;
}

function readParam(query: Record<string, unknown>, key: string): string {
  const value = query[key];
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.includes('\0'))
    throw new HttpError(400, `Parameter "${key}" ni veljaven.`);
  return value.trim();
}

function readPriceParam(
  query: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = readParam(query, key);
  if (!value) return undefined;
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > maxPrice)
    throw new HttpError(400, 'Cenovni filter ni veljaven.');
  return Number(value);
}

function readIdParam(
  query: Record<string, unknown>,
  key: string,
  limit: number,
): number | undefined {
  const value = readParam(query, key);
  if (!value) return undefined;
  if (!/^[1-9]\d*$/.test(value) || Number(value) > limit)
    throw new HttpError(400, `Parameter "${key}" ni veljaven.`);
  return Number(value);
}

export function parseListingQuery(
  query: Record<string, unknown>,
): ListingQuery {
  const min = readPriceParam(query, 'minPrice');
  const max = readPriceParam(query, 'maxPrice');
  if (min !== undefined && max !== undefined && min > max)
    throw new HttpError(
      400,
      'Najnižja cena ne sme biti višja od najvišje cene.',
    );
  const sort = readParam(query, 'sort') || 'newest';
  const knownSort = sorts.find((value) => value === sort);
  if (!knownSort) throw new HttpError(400, 'Parameter "sort" ni veljaven.');
  return {
    q: readParam(query, 'q').replace(/\s+/gu, ' '),
    category: readParam(query, 'category'),
    minPrice: min,
    maxPrice: max,
    sort: knownSort,
    page: readIdParam(query, 'page', 1_000_000) ?? 1,
    seller: readIdParam(query, 'seller', maxInteger),
  };
}
