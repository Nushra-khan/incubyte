import { useEffect } from 'react';

const SITE = 'Departures';

/** Names the current page in the browser tab and in search results, e.g. "My bookings · Departures". */
export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Event tickets`;
  }, [title]);
}
