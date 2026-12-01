import { useRouter, type Href } from 'expo-router';
import { useMemo } from 'react';

/** Moving between screens by path, the way the website does. */
export function useNav() {
  const router = useRouter();
  return useMemo(() => ({
    go: (path: string) => router.push(path as Href),
    replace: (path: string) => router.replace(path as Href),
    canGoBack: () => router.canGoBack(),
    /** Back to where the person came from; if this screen was opened directly, to `fallback`. */
    back: (fallback = '/today') => { if (router.canGoBack()) router.back(); else router.replace(fallback as Href); },
  }), [router]);
}
