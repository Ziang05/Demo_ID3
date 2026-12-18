import { useSyncExternalStore } from 'react';

function currentPath() {
  return window.location.hash.slice(1) || '/';
}
function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
export function useRoute() {
  return useSyncExternalStore(subscribe, currentPath, () => '/');
}
export function navigate(path: string) {
  window.location.hash = path;
}
