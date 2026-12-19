import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input, EmptyState } from '../components/ui';
import { ProductGallery } from '../components/ProductGallery';
import { categories, categoryKey } from '../mocks/marketplace';
import { useCatalog } from '../hooks/useCatalog';
import { useUser } from '../hooks/useUser';
import { catalog, readImage, validImages } from '../services/catalog';
import { priceError } from '../services/marketplace';
import { euros } from '../services/price';
import type { Listing } from '../types/marketplace';

export function Editor() {
  const { id } = useParams();
  const { t } = useTranslation();
  const item = useCatalog().find((i) => i.id === id);
  const user = useUser();
  if (id && (!item || item.owner !== user?.email))
    return <EmptyState>{t('listingMissing')}</EmptyState>;
  return <ListingForm key={id ?? 'create'} item={item} />;
}
function ListingForm({ item }: { item?: Listing }) {
  const { t, i18n } = useTranslation();
  const user = useUser()!;
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [free, setFree] = useState(item?.price === 0);
  const [images, setImages] = useState(
    item
      ? [{ image: item.image, alt: item.alt }, ...(item.additionalImages ?? [])]
      : [],
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Listing>();
  function finish(success: boolean, to: string) {
    if (success)
      navigate(to, {
        replace: true,
        state: { saved: true, published: !item, deleted: to === '/profil' },
      });
    else setError('failure');
  }
  return (
    <section className="panel max-w-2xl">
      <h1>{t(preview ? 'preview' : item ? 'edit' : 'post')}</h1>
      <form
        hidden={!!preview}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (key: string) => String(data.get(key) ?? '').trim();
          const title = read('title'),
            description = read('description'),
            location = read('location'),
            category = read('category');
          const price = free ? '0' : read('price').replace(',', '.');
          if (!title || !description || !location || !category || !price)
            return setError('requiredFields');
          if (
            priceError({ min: price, max: '', kategorija: '' }) ||
            (!free && Number(price) === 0)
          )
            return setError(Number(price) === 0 ? 'positive' : 'invalidPrice');
          if (!images.length) return setError('photos');
          setError('');
          setPreview({
            ...item,
            id: item?.id ?? crypto.randomUUID(),
            title,
            description,
            location,
            category,
            price: Number(price),
            condition: read('condition') === 'used' ? 'used' : 'newItem',
            seller: user.name,
            owner: user.email,
            createdAt: item?.createdAt ?? new Date().toISOString(),
            ...images[0],
            additionalImages: images.slice(1),
          });
        }}
      >
        <div className="grid gap-4">
          <label>
            {t('title')}
            <Input name="title" maxLength={100} defaultValue={item?.title} />
          </label>
          <label>
            {t('description')}
            <textarea
              className="rounded-xl border border-line p-3"
              rows={5}
              name="description"
              maxLength={4000}
              defaultValue={item?.description}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              {t('category')}
              <select
                className="min-w-0 rounded-xl border border-line p-3"
                name="category"
                defaultValue={item?.category}
              >
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.key} value={c.label}>
                    {t(c.key)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('condition')}
              <select
                className="rounded-xl border border-line p-3"
                name="condition"
                defaultValue={item?.condition}
              >
                {['used', 'newItem'].map((c) => (
                  <option key={c} value={c}>
                    {t(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('location')}
              <Input
                name="location"
                maxLength={70}
                defaultValue={item?.location}
              />
            </label>
            <label>
              {t('amount')}
              <Input
                disabled={free}
                name="price"
                inputMode="decimal"
                maxLength={10}
                defaultValue={
                  item?.price
                    ? new Intl.NumberFormat(i18n.language, {
                        useGrouping: false,
                      }).format(item.price)
                    : ''
                }
              />
            </label>
          </div>
          <label className="grid-cols-[auto_1fr] items-center min-h-11">
            <input
              className="size-5 accent-forest"
              type="checkbox"
              checked={free}
              onChange={(e) => setFree(e.target.checked)}
            />
            {t('free')}
          </label>
          <label className="relative cursor-pointer rounded-xl border border-dashed border-forest p-4 bg-cream focus-within:ring">
            {t('photos')}
            <input
              className="absolute inset-0 w-full opacity-0"
              disabled={busy}
              type="file"
              multiple
              accept="image/jpeg,image/png"
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = '';
                if (!validImages(files, images.length))
                  return setError('photos');
                setBusy(true);
                try {
                  const added = await Promise.all(files.map(readImage));
                  setImages((prev) => [...prev, ...added]);
                  setError('');
                } catch {
                  setError('photos');
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            {images.map((photo, index) => (
              <button
                type="button"
                className="text-xs underline"
                key={index}
                onClick={() => setImages(images.filter((_, i) => i !== index))}
              >
                <img
                  className="size-24 rounded-xl object-cover"
                  alt=""
                  src={photo.image}
                />
                {t('removePhoto')} {index + 1}
              </button>
            ))}
          </div>
          <Button disabled={busy} type="submit">
            {t(busy ? 'loading' : 'preview')}
          </Button>
          {item && (
            <button
              type="button"
              className="min-h-11 text-error"
              onClick={() => dialog.current?.showModal()}
            >
              {t('delete')}
            </button>
          )}
        </div>
      </form>
      {error && <p role="alert">{t(error)}</p>}
      {preview && (
        <>
          <ProductGallery listing={preview} />
          <h2 className="text-2xl">{preview.title}</h2>
          <strong>
            {free ? t('free') : euros(i18n.language).format(preview.price)}
          </strong>
          <p>
            {t(categoryKey(preview.category))} · {t(preview.condition)} ·{' '}
            {preview.location}
          </p>
          <p className="whitespace-pre-line">{preview.description}</p>
          <Button
            onClick={() =>
              finish(catalog.save(preview), '/oglasi/' + preview.id)
            }
          >
            {t(item ? 'save' : 'post')}
          </Button>
          <Button variant="accent" onClick={() => setPreview(undefined)}>
            {t('edit')}
          </Button>
        </>
      )}
      {item && (
        <dialog
          className="m-auto rounded-2xl p-6 backdrop:bg-black/50"
          ref={dialog}
          aria-label={t('confirmDelete')}
        >
          <h2>{t('confirmDelete')}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => dialog.current?.close()}>
              {t('cancel')}
            </Button>
            <Button
              variant="accent"
              onClick={() => {
                dialog.current?.close();
                finish(catalog.remove(item.id), '/profil');
              }}
            >
              {t('delete')}
            </Button>
          </div>
        </dialog>
      )}
    </section>
  );
}
