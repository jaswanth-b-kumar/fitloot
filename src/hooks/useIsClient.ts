import { useSyncExternalStore } from 'react';

const unsubscribe = () => {};
const subscribe = () => unsubscribe;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function useIsClient() {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}
