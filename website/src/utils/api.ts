const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '';

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${configuredApiBaseUrl.replace(/\/+$/, '')}${normalizedPath}`;
}
