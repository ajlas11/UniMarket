import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from '../ui';
export function Pagination({
  current,
  pages,
  go,
}: {
  current: number;
  pages: number;
  go: (page: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  if (pages < 2) return null;
  return (
    <nav
      aria-label={t('pages')}
      className="mt-10 flex flex-wrap justify-center gap-2"
    >
      <IconButton
        aria-label={t('prevPage')}
        disabled={current === 1}
        onClick={() => go(current - 1)}
      >
        <ChevronLeft />
      </IconButton>
      {Array.from({ length: pages }, (_, i) => i + 1).map((page) => (
        <button
          key={page}
          aria-label={t('page', { page: number.format(page) })}
          aria-current={page === current ? 'page' : undefined}
          className="size-11 rounded-full bg-white font-semibold hover:bg-sage aria-[current=page]:bg-forest aria-[current=page]:text-white"
          onClick={() => go(page)}
        >
          {number.format(page)}
        </button>
      ))}
      <IconButton
        aria-label={t('nextPage')}
        disabled={current === pages}
        onClick={() => go(current + 1)}
      >
        <ChevronRight />
      </IconButton>
    </nav>
  );
}
