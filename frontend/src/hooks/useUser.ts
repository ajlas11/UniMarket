import { useSyncExternalStore } from 'react';
import { session } from '../services/session';
export const useUser = () =>
  useSyncExternalStore(session.subscribe, session.snapshot);
export const useSessionStatus = () =>
  useSyncExternalStore(session.subscribe, session.status);
