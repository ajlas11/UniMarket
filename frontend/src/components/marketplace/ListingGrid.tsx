import type { Listing } from '../../types/marketplace';
import { ListingCard } from '../ListingCard';
import { LoadingSpinner, EmptyState, Button } from '../ui';
export function ListingGrid({
  items,
  clear,
  loading,
  error,
}: {
  items: Listing[];
  clear: () => void;
  loading?: boolean;
  error?: string;
}) {
  if (loading)
    return (
      <div className="grid place-items-center py-16">
        <LoadingSpinner />
      </div>
    );
  if (error)
    return (
      <p role="alert" className="text-error">
        {error}
      </p>
    );
  if (!items.length)
    return (
      <EmptyState>
        <h2 className="text-2xl">Ni najdenih oglasov.</h2>
        <p>Poskusi z drugim iskalnim izrazom ali spremeni filtre.</p>
        <Button onClick={clear}>Počisti filtre</Button>
      </EmptyState>
    );
  return (
    <div className="grid auto-rows-fr gap-4 min-[440px]:grid-cols-2 lg:grid-cols-3 xl:gap-6">
      {items.map((item) => (
        <ListingCard key={item.id} listing={item} alignPrice />
      ))}
    </div>
  );
}
