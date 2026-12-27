import type { Listing } from '../types/marketplace';
/** An image shown in the editor. New images also carry their file. */
export type Photo = { image: string; alt: string; file?: File };
export function photosOf(item: Listing): Photo[] {
  return item.image
    ? [{ image: item.image, alt: item.alt }, ...(item.additionalImages ?? [])]
    : [];
}
/** Positions of removed images, last first so earlier positions stay valid. */
export function removedPositions(saved: Listing, kept: readonly Photo[]) {
  return photosOf(saved)
    .flatMap(({ image }, position) =>
      kept.some((photo) => photo.image === image) ? [] : [position],
    )
    .reverse();
}
export function validImages(
  files: Pick<File, 'type' | 'size'>[],
  count: number,
) {
  return (
    files.length + count <= 5 &&
    files.every(
      (f) =>
        ['image/jpeg', 'image/png'].includes(f.type) &&
        f.size > 0 &&
        f.size <= 5 * 1024 * 1024,
    )
  );
}
export async function readImage(file: File): Promise<Photo> {
  const image = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const photo = new Image();
  photo.src = image;
  await photo.decode();
  return { image, alt: 'image', file };
}
