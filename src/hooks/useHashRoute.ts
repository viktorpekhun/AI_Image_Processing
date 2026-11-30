import { useEffect, useState } from 'react';

export type Route = 'dataset' | 'training' | 'classify';

export const ROUTES: readonly Route[] = ['dataset', 'training', 'classify'];

const parse = (hash: string): Route | null => {
  const name = hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : null;
};

export const routeHref = (route: Route) => `#/${route}`;

/**
 * Hash routing (#/dataset, #/training, #/classify): every page has its own URL,
 * Back/Forward work, and no server rewrite rules are needed.
 */
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash) ?? 'dataset');

  useEffect(() => {
    // An empty or unknown hash shows Dataset; rewrite the URL to match, without adding a history entry.
    const sync = () => {
      const parsed = parse(window.location.hash);
      if (!parsed) window.history.replaceState(null, '', routeHref('dataset'));
      setRoute(parsed ?? 'dataset');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return route;
}
