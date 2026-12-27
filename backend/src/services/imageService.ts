import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { maxImages, uploadsDirectory } from '../config/uploads.js';
import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { getListing, requireOwner } from './listingService.js';
import type { PublicListing } from '../types/listing.js';

const maxSide = 1600;
const maxPixels = 100_000_000;

/** Checks the real file content and re-encodes it without metadata such as GPS. */
async function prepareImage(content: Buffer) {
  try {
    const image = sharp(content, { limitInputPixels: maxPixels });
    const { format } = await image.metadata();
    if (format !== 'jpeg' && format !== 'png') throw new Error('Format');
    const resized = image.autoOrient().resize({
      width: maxSide,
      height: maxSide,
      fit: 'inside',
      withoutEnlargement: true,
    });
    return format === 'png'
      ? { extension: 'png', data: await resized.png().toBuffer() }
      : {
          extension: 'jpg',
          data: await resized.jpeg({ quality: 82 }).toBuffer(),
        };
  } catch {
    throw new HttpError(400, 'Dovoljene so samo veljavne slike JPG in PNG.');
  }
}

const removeFile = (path: string) =>
  rm(join(uploadsDirectory, path), { force: true }).catch(console.error);

export async function addImages(
  id: string,
  userId: number,
  files: Buffer[],
): Promise<PublicListing> {
  if (!files.length) throw new HttpError(400, 'Izberite vsaj eno sliko.');
  await requireOwner(id, userId);
  const prepared: Awaited<ReturnType<typeof prepareImage>>[] = [];
  // One at a time keeps memory use low.
  for (const file of files) prepared.push(await prepareImage(file));
  const paths = prepared.map(
    ({ extension }) => `${id}/${randomUUID()}.${extension}`,
  );
  try {
    await mkdir(join(uploadsDirectory, id), { recursive: true });
    await Promise.all(
      paths.map((path, index) =>
        writeFile(join(uploadsDirectory, path), prepared[index].data),
      ),
    );
    await prisma.$transaction(async (tx) => {
      // Lock the listing so parallel uploads cannot exceed the limit.
      const locked = await tx.$queryRaw<unknown[]>`
        SELECT 1 FROM "Listing" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!locked.length) throw new HttpError(404, 'Oglas ne obstaja.');
      const count = await tx.listingImage.count({ where: { listingId: id } });
      if (count + paths.length > maxImages)
        throw new HttpError(400, 'Oglas ima lahko največ 5 slik.');
      await tx.listingImage.createMany({
        data: paths.map((path, index) => ({
          path,
          position: count + index,
          listingId: id,
        })),
      });
    });
  } catch (error) {
    await Promise.all(paths.map(removeFile));
    throw error;
  }
  return getListing(id);
}

/** Removes one image and closes the gap, so positions match the image order. */
export async function deleteImage(
  id: string,
  userId: number,
  position: number,
): Promise<void> {
  await requireOwner(id, userId);
  const path = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT 1 FROM "Listing" WHERE "id" = ${id}::uuid FOR UPDATE`;
    const images = await tx.listingImage.findMany({
      where: { listingId: id },
      orderBy: { position: 'asc' },
    });
    const removed = images.find((image) => image.position === position);
    if (!removed) throw new HttpError(404, 'Slika ne obstaja.');
    await tx.listingImage.delete({ where: { id: removed.id } });
    for (const image of images)
      if (image.position > position)
        await tx.listingImage.update({
          where: { id: image.id },
          data: { position: image.position - 1 },
        });
    return removed.path;
  });
  await removeFile(path);
}
