import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';
/** Shows a placeholder when a listing has no image or it fails to load. */
export function ListingImage({
  image,
  alt,
  className,
}: {
  image: string;
  alt: string;
  className: string;
}) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  if (failed || !image)
    return (
      <span
        role="img"
        aria-label={t('noImage')}
        className={className + ' grid place-items-center text-forest'}
      >
        <ImageOff size={28} />
      </span>
    );
  return (
    <img
      loading="lazy"
      src={image}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
