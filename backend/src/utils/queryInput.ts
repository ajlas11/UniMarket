import { HttpError } from './httpError.js';

export const maxPrice = 1_000_000;
export const maxInteger = 2_147_483_647;
/** Escapes LIKE wildcards, which Prisma passes through. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

export function readParam(query: Record<string, unknown>, key: string): string {
  const value = query[key];
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.includes('\0'))
    throw new HttpError(400, `Parameter "${key}" ni veljaven.`);
  return value.trim();
}

export function readPriceParam(
  query: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = readParam(query, key);
  if (!value) return undefined;
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > maxPrice)
    throw new HttpError(400, 'Cenovni filter ni veljaven.');
  return Number(value);
}

export function readIdParam(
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
