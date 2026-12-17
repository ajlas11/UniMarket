import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import type { Listing } from '../types/marketplace';
import { IconButton } from './ui';
function ProductImage({ image, alt }: Pick<Listing, 'image' | 'alt'>) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  if (failed || !image)
    return (
      <span
        role="img"
        aria-label={t('noImage')}
        className="grid h-full place-items-center text-forest"
      >
        <ImageOff size={32} />
      </span>
    );
  return (
    <img
      src={image}
      alt={t(alt)}
      onError={() => setFailed(true)}
      className="h-full w-full object-contain"
    />
  );
}
export function ProductGallery({ listing }: { listing: Listing }) {
  const { t } = useTranslation();
  const images = [listing, ...(listing.additionalImages ?? [])];
  const [index, setIndex] = useState(0);
  const multiple = images.length > 1;
  function step(amount: number) {
    setIndex((i) => (i + amount + images.length) % images.length);
  }
  return (
    <section
      aria-label={t('gallery')}
      onKeyDown={(e) => {
        if (!multiple || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          step(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div className="relative aspect-[5/4] rounded-3xl bg-sage p-[13%] sm:p-[10%]">
        <ProductImage key={index} {...images[index]} />
        {multiple && (
          <>
            <div className="absolute inset-y-0 left-2 flex items-center sm:left-4">
              <IconButton aria-label={t('prevImage')} onClick={() => step(-1)}>
                <ChevronLeft />
              </IconButton>
            </div>
            <div className="absolute inset-y-0 right-2 flex items-center sm:right-4">
              <IconButton aria-label={t('nextImage')} onClick={() => step(1)}>
                <ChevronRight />
              </IconButton>
            </div>
            <span
              role="status"
              className="absolute bottom-3 left-4 rounded-full bg-white px-3 py-1 text-xs font-semibold"
            >
              <span className="sr-only">
                {t(images[index].alt)}, {t('image')}{' '}
              </span>
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {multiple && (
        <div className="mt-4 flex flex-wrap gap-3">
          {images.map((image, i) => (
            <button
              type="button"
              aria-label={t('showImage', { index: i + 1, alt: t(image.alt) })}
              aria-pressed={i === index}
              key={image.image}
              onClick={() => setIndex(i)}
              className="size-16 rounded-xl border-2 border-transparent bg-sage p-2 hover:border-muted aria-pressed:border-forest sm:size-20"
            >
              <ProductImage {...image} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
