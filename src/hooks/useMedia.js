import { useSyncExternalStore } from 'react';

export function useMedia(query) {
  return useSyncExternalStore(
    (fn) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', fn);
      return () => list.removeEventListener('change', fn);
    },
    () => window.matchMedia(query).matches,
  );
}
