import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Button,
  EmptyState,
  Input,
  LoadError,
  LoadingSpinner,
} from '../components/ui';
import { ProductGallery } from '../components/ProductGallery';
import { categories, categoryKey } from '../mocks/marketplace';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import {
  createListing,
  deleteImage,
  deleteListing,
  loadListing,
  maxPrice,
  updateListing,
  uploadImages,
} from '../services/listings';
import {
  photosOf,
  readImage,
  removedPositions,
  validImages,
  type Photo,
} from '../services/images';
import { priceError } from '../services/marketplace';
import { euros } from '../services/price';
import type { Listing } from '../types/marketplace';

export function Editor() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { data: item, loading, error, retry } = useRemote(loadListing, id);
  const user = useUser();
  if (loading)
    return (
      <div className="grid place-items-center py-16">
        <LoadingSpinner />
      </div>
    );
  if (error) return <LoadError retry={retry} />;
  if (id && (!item || item.owner !== user?.owner))
    return <EmptyState>{t('listingMissing')}</EmptyState>;
  return <ListingForm key={id ?? 'create'} item={item} />;
}
function cover([first, ...additionalImages]: Photo[]) {
  return { image: first.image, alt: first.alt, additionalImages };
}
function ListingForm({ item }: { item?: Listing }) {
  const { t, i18n } = useTranslation();
  const user = useUser()!;
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [free, setFree] = useState(item?.price === 0);
  const [images, setImages] = useState(() => (item ? photosOf(item) : []));
  // Retries after a failed upload must not publish the listing twice.
  const saved = useRef(item);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Listing>();
  async function run(action: () => Promise<string>) {
    setBusy(true);
    setError('');
    try {
      const to = await action();
      navigate(to, {
        replace: true,
        state: { saved: true, published: !item, deleted: to === '/profil' },
      });
    } catch (reason) {
      const partial =
        reason instanceof Error && reason.message === 'photosFailed';
      setError(partial ? 'photosFailed' : 'failure');
      setBusy(false);
    }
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
            Number(price) > maxPrice ||
            (!free && Number(price) === 0)
          )
            return setError(Number(price) === 0 ? 'positive' : 'invalidPrice');
          if (!images.length) return setError('photos');
          setError('');
          setPreview({
            ...item,
            id: item?.id ?? '',
            title,
            description,
            location,
            category,
            price: Number(price),
            condition: read('condition') === 'used' ? 'used' : 'newItem',
            seller: user.firstName,
            owner: user.owner,
            createdAt: item?.createdAt ?? new Date().toISOString(),
            ...cover(images),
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
              disabled={busy}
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
            disabled={busy}
            onClick={() =>
              run(async () => {
                const { title, description, price } = preview;
                const { category, condition, location } = preview;
                const input = {
                  title,
                  description,
                  price,
                  category,
                  condition,
                  location,
                };
                const listing = saved.current
                  ? await updateListing(saved.current.id, input)
                  : await createListing(input);
                saved.current = listing;
                const files = images.flatMap(({ file }) => file ?? []);
                try {
                  for (const position of removedPositions(listing, images))
                    await deleteImage(listing.id, position);
                  if (files.length) await uploadImages(listing.id, files);
                } catch {
                  throw new Error('photosFailed');
                }
                return '/oglasi/' + listing.id;
              })
            }
          >
            {t(busy ? 'loading' : item ? 'save' : 'post')}
          </Button>
          <Button
            variant="accent"
            disabled={busy}
            onClick={() => setPreview(undefined)}
          >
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
                void run(async () => {
                  await deleteListing(item.id);
                  return '/profil';
                });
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
