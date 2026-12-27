import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { getUserById } from './authService.js';
import { listingFields, toPublic, uuidPattern } from './listingService.js';
import type { PublicListing } from '../types/listing.js';

export async function getFavorites(userId: number): Promise<PublicListing[]> {
  await getUserById(userId);
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    select: { listing: { select: listingFields } },
    orderBy: [{ createdAt: 'desc' }, { listingId: 'asc' }],
  });
  return favorites.map(({ listing }) => toPublic(listing));
}

export async function addFavorite(
  userId: number,
  listingId: string,
): Promise<void> {
  await getUserById(userId);
  const listing = uuidPattern.test(listingId)
    ? await prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true },
      })
    : null;
  if (!listing) throw new HttpError(404, 'Oglas ne obstaja.');
  // Repeated requests keep the original entry.
  await prisma.favorite.createMany({
    data: [{ userId, listingId }],
    skipDuplicates: true,
  });
}

export async function removeFavorite(
  userId: number,
  listingId: string,
): Promise<void> {
  if (uuidPattern.test(listingId))
    await prisma.favorite.deleteMany({ where: { userId, listingId } });
}
