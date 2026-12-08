/**
 * Defines strict PWA offline cache boundaries:
 * - Reader routes (/reader/*, /books/:slug/read), /my-shelf, and book assets may be cached offline.
 * - Future commerce routes (/shop, /cart, /checkout) and commerce APIs must ALWAYS bypass SW caches.
 */
export const OFFLINE_ELIGIBLE_ROUTE_PREFIXES = ['/reader', '/my-shelf'] as const;

export const COMMERCE_NETWORK_ONLY_ROUTE_PREFIXES = ['/shop', '/cart', '/checkout'] as const;

export const COMMERCE_NETWORK_ONLY_PATTERNS: RegExp[] = [
  /^\/shop(?:\/|$)/i,
  /^\/cart(?:\/|$)/i,
  /^\/checkout(?:\/|$)/i,
  /^\/api\/(?:shop|cart|checkout|orders|payments)(?:\/|$)/i,
];

export function isOfflineReaderOrShelfRoute(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  if (normalized === '/my-shelf' || normalized.startsWith('/my-shelf/')) {
    return true;
  }
  if (normalized === '/reader' || normalized.startsWith('/reader/')) {
    return true;
  }
  if (/^\/books\/[^/]+\/read(?:\/|$)/i.test(normalized)) {
    return true;
  }
  return false;
}

export function isNetworkOnlyCommerceRoute(pathname: string): boolean {
  const normalized = pathname.trim();
  return COMMERCE_NETWORK_ONLY_PATTERNS.some((pattern) => pattern.test(normalized));
}
