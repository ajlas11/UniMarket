import { useCatalog } from '../hooks/useCatalog';
import { useSearchParams } from 'react-router-dom';
import { categories } from '../mocks/marketplace';
import { browse, readCriteria, type Criteria } from '../services/marketplace';
export function useMarketplaceFilters() {
  const listings = useCatalog().filter((item) => !item.sold);
  const [params, setParams] = useSearchParams();
  const criteria = readCriteria(
    params,
    categories.map((c) => c.label),
  );
  const results = browse(listings, criteria);
  function update(change: Partial<Criteria>) {
    const next = { ...criteria, page: '', ...change };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (
        value &&
        !(key === 'sort' && value === 'newest') &&
        !(key === 'page' && value === '1')
      )
        search.set(key, value);
    }
    setParams(search);
  }
  return { criteria, results, update, clear: () => setParams({}) };
}
