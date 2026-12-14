const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '';

function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return configuredApiBaseUrl;

  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://127.0.0.1:5000';
  }

  if (hostname.endsWith('.app.github.dev')) {
    return `${window.location.protocol}//${hostname.replace(/-3000\.app\.github\.dev$/, '-5000.app.github.dev')}`;
  }

  return configuredApiBaseUrl;
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}
