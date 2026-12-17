import { useSyncExternalStore } from 'react';
import { session } from '../services/demo';
export const useUser = () =>
  useSyncExternalStore(session.subscribe, session.snapshot);
