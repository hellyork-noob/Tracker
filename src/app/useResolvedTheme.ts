import { useEffect, useState } from 'react';
import type { ThemeMode } from './appearance';

export function useMediaPreference(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function useResolvedTheme(mode: ThemeMode): 'dark' | 'light' {
  const systemDark = useMediaPreference('(prefers-color-scheme: dark)');
  return mode === 'system' ? systemDark ? 'dark' : 'light' : mode;
}
