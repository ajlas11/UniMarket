import { useSyncExternalStore } from 'react';
import { catalog } from '../services/catalog';
export const useCatalog = () =>
  useSyncExternalStore(catalog.subscribe, catalog.snapshot);
