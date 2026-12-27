import { useSyncExternalStore } from 'react';
import { favorites } from '../services/favorites';
export const useFavorites = () =>
  useSyncExternalStore(favorites.subscribe, favorites.snapshot);
