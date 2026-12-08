import { SiteConfig } from '../../types/siteConfig';
import { AuthApiError } from '../auth/authApi';
import { apiUrl } from '../apiBase';

export interface MediaUploadResponse {
  url: string;
}

export interface CmsSiteConfigBundle {
  draftConfig: Partial<SiteConfig>;
  publishedConfig: Partial<SiteConfig>;
}

export interface PublicCmsResponse {
  siteConfig: Partial<SiteConfig>;
  branding: Partial<SiteConfig['branding']>;
}

async function cmsRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT';
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(apiUrl(url), {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = (payload && typeof payload === 'object' ? payload : {}) as {
      code?: string;
      message?: string;
    };
    throw new AuthApiError(
      res.status,
      err.code || 'CMS_REQUEST_FAILED',
      err.message || 'CMS request failed.',
    );
  }

  return payload as T;
}

export function fetchPublishedCms(): Promise<PublicCmsResponse> {
  return cmsRequest<PublicCmsResponse>('/api/cms');
}

export function fetchAdminCmsSiteConfig(
  token: string | null,
): Promise<CmsSiteConfigBundle> {
  return cmsRequest<CmsSiteConfigBundle>('/api/admin/cms/site-config', { token });
}

export function saveCmsSiteConfig(
  token: string | null,
  action: 'save_draft' | 'publish',
  siteConfig: SiteConfig,
): Promise<CmsSiteConfigBundle> {
  return cmsRequest<CmsSiteConfigBundle>('/api/admin/cms/site-config', {
    method: 'PUT',
    body: { action, siteConfig },
    token,
  });
}

export function uploadAdminMediaImage(
  token: string | null,
  dataUrl: string,
): Promise<MediaUploadResponse> {
  return cmsRequest<MediaUploadResponse>('/api/upload', {
    method: 'POST',
    body: { dataUrl },
    token,
  });
}
