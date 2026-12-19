import { useSyncExternalStore } from 'react';
import { shopping } from '../services/shopping';
export const useShopping = () =>
  useSyncExternalStore(shopping.subscribe, shopping.snapshot);
