import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { uploadsDirectory } from '../config/uploads.js';
import type { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { getUserById } from './authService.js';
import type {
  ListingInput,
  ListingPage,
  ListingQuery,
  ListingUpdate,
  PublicListing,
} from '../types/listing.js';

const pageSize = 12;
const relatedSize = 4;
export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Select only public seller fields so contact data never reaches a response.
export const listingFields = {
  id: true,
  title: true,
  description: true,
  priceCents: true,
  condition: true,
  status: true,
  location: true,
  createdAt: true,
  category: { select: { slug: true, name: true } },
  images: {
    select: { path: true, alt: true },
    orderBy: { position: 'asc' },
  },
  seller: { select: { id: true, firstName: true } },
} satisfies Prisma.ListingSelect;
type ListingRow = Prisma.ListingGetPayload<{ select: typeof listingFields }>;

// The id is a tie-breaker that keeps pages stable when values are equal.
const orders = {
  newest: [{ createdAt: 'desc' }, { id: 'asc' }],
  oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
  asc: [{ priceCents: 'asc' }, { id: 'asc' }],
  desc: [{ priceCents: 'desc' }, { id: 'asc' }],
} satisfies Record<
  ListingQuery['sort'],
  Prisma.ListingOrderByWithRelationInput[]
>;

const toCents = (price: number) => Math.round(price * 100);
const toCondition = (condition: 'new' | 'used') =>
  condition === 'new' ? 'NEW' : 'USED';
// Prisma passes LIKE wildcards through, so match them literally.
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

export function toPublic(row: ListingRow): PublicListing {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.priceCents / 100,
    category: row.category,
    condition: row.condition === 'NEW' ? 'new' : 'used',
    sold: row.status === 'SOLD',
    location: row.location,
    images: row.images.map(({ path, alt }) => ({
      url: '/uploads/' + path,
      alt,
    })),
    seller: { id: row.seller.id, name: row.seller.firstName },
    createdAt: row.createdAt,
  };
}

async function findCategoryId(slug: string): Promise<number> {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!category) throw new HttpError(400, 'Kategorija ne obstaja.');
  return category.id;
}

export async function requireOwner(id: string, userId: number): Promise<void> {
  const listing = uuidPattern.test(id)
    ? await prisma.listing.findUnique({
        where: { id },
        select: { sellerId: true },
      })
    : null;
  if (!listing) throw new HttpError(404, 'Oglas ne obstaja.');
  if (listing.sellerId !== userId)
    throw new HttpError(403, 'Spreminjate lahko samo svoje oglase.');
}

export function getCategories() {
  return prisma.category.findMany({
    select: { slug: true, name: true },
    orderBy: { id: 'asc' },
  });
}

export async function findListings(query: ListingQuery): Promise<ListingPage> {
  const contains = escapeLike(query.q);
  const where: Prisma.ListingWhereInput = {
    // A seller's own page also shows sold listings.
    ...(query.seller === undefined
      ? { status: 'ACTIVE' }
      : { sellerId: query.seller }),
    ...(query.category && { category: { slug: query.category } }),
    priceCents: {
      gte: query.minPrice === undefined ? undefined : toCents(query.minPrice),
      lte: query.maxPrice === undefined ? undefined : toCents(query.maxPrice),
    },
    ...(query.q && {
      OR: [
        { title: { contains, mode: 'insensitive' } },
        { description: { contains, mode: 'insensitive' } },
      ],
    }),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      select: listingFields,
      orderBy: orders[query.sort],
      skip: (query.page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    items: rows.map(toPublic),
    total,
    page: query.page,
    pages: Math.ceil(total / pageSize),
  };
}

export async function getListing(id: string): Promise<PublicListing> {
  const row = uuidPattern.test(id)
    ? await prisma.listing.findUnique({ where: { id }, select: listingFields })
    : null;
  if (!row) throw new HttpError(404, 'Oglas ne obstaja.');
  return toPublic(row);
}

export async function getRelatedListings(id: string): Promise<PublicListing[]> {
  const listing = await getListing(id);
  const rows = await prisma.listing.findMany({
    where: {
      id: { not: id },
      status: 'ACTIVE',
      category: { slug: listing.category.slug },
    },
    select: listingFields,
    orderBy: orders.newest,
    take: relatedSize,
  });
  return rows.map(toPublic);
}

/** Returns the seller's phone number to a signed-in user. */
export async function getContact(id: string, userId: number) {
  await getUserById(userId);
  const listing = uuidPattern.test(id)
    ? await prisma.listing.findUnique({
        where: { id },
        select: { seller: { select: { phone: true } } },
      })
    : null;
  if (!listing) throw new HttpError(404, 'Oglas ne obstaja.');
  return { phone: listing.seller.phone };
}

export async function createListing(
  userId: number,
  input: ListingInput,
): Promise<PublicListing> {
  // A valid token can outlive its account.
  await getUserById(userId);
  const row = await prisma.listing.create({
    data: {
      title: input.title,
      description: input.description,
      priceCents: toCents(input.price),
      condition: toCondition(input.condition),
      location: input.location,
      sellerId: userId,
      categoryId: await findCategoryId(input.category),
    },
    select: listingFields,
  });
  return toPublic(row);
}

export async function updateListing(
  id: string,
  userId: number,
  update: ListingUpdate,
): Promise<PublicListing> {
  await requireOwner(id, userId);
  const { title, description, location, price, condition, category, sold } =
    update;
  const row = await prisma.listing.update({
    where: { id, sellerId: userId },
    data: {
      title,
      description,
      location,
      priceCents: price === undefined ? undefined : toCents(price),
      condition: condition && toCondition(condition),
      categoryId:
        category === undefined ? undefined : await findCategoryId(category),
      status: sold === undefined ? undefined : sold ? 'SOLD' : 'ACTIVE',
    },
    select: listingFields,
  });
  return toPublic(row);
}

export async function deleteListing(id: string, userId: number): Promise<void> {
  await requireOwner(id, userId);
  await prisma.listing.deleteMany({ where: { id, sellerId: userId } });
  // The id is a validated UUID. A leftover file must not fail the request.
  await rm(join(uploadsDirectory, id), { recursive: true, force: true }).catch(
    console.error,
  );
}
