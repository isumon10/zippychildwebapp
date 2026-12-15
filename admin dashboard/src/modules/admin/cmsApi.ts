import { Article, Book, Series } from '../../types/book';
import { SiteConfig } from '../../types/siteConfig';
import { AuthApiError } from '../auth/authApi';
import { apiUrl } from '../apiBase';

export interface MediaUploadResponse {
  url: string;
}

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export interface CmsSiteConfigBundle {
  draftConfig: Partial<SiteConfig>;
  publishedConfig: Partial<SiteConfig>;
}

export interface PublicCmsResponse {
  siteConfig: Partial<SiteConfig>;
  branding: Partial<SiteConfig['branding']>;
}

export interface AdminContentBundle {
  books: Book[];
  series: Series[];
  articles: Article[];
}

export type AdminContentCollection = keyof AdminContentBundle;

async function cmsRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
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
      err.message || `CMS request failed with status ${res.status}.`,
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

export function fetchAdminContent(token: string | null): Promise<AdminContentBundle> {
  return cmsRequest<AdminContentBundle>('/api/admin/cms', { token });
}

export async function saveAdminContent<T extends Book | Series | Article>(
  token: string | null,
  collection: AdminContentCollection,
  record: T,
  create = false,
): Promise<T> {
  const collectionPath = `/api/admin/cms/${collection}`;
  const path = record.id && !create
    ? `${collectionPath}/${encodeURIComponent(record.id)}`
    : collectionPath;
  const method = record.id && !create ? 'PUT' : 'POST';
  const payload = await cmsRequest<Record<string, unknown>>(path, {
    method,
    body: record,
    token,
  });
  const singular = collection === 'series' ? 'seriesItem' : collection.slice(0, -1);
  const saved = payload[singular];
  if (!saved || typeof saved !== 'object') {
    throw new AuthApiError(502, 'INVALID_CMS_RESPONSE', 'CMS did not return the saved content.');
  }
  return saved as T;
}

export function deleteAdminContent(
  token: string | null,
  collection: AdminContentCollection,
  id: string,
): Promise<{ ok: boolean }> {
  return cmsRequest<{ ok: boolean }>(
    `/api/admin/cms/${collection}/${encodeURIComponent(id)}`,
    { method: 'DELETE', token },
  );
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

export async function uploadAdminMediaFile(
  token: string | null,
  file: File,
): Promise<MediaUploadResponse> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const extensionMimeTypes: Record<string, string> = {
    ico: 'image/x-icon',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    pdf: 'application/pdf',
    png: 'image/png',
    webp: 'image/webp',
  };
  const allowedTypes = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/x-icon',
    'image/vnd.microsoft.icon',
  ]);
  const declaredMimeType = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  const fallbackMimeType = extensionMimeTypes[extension || ''] || '';
  const mimeType = allowedTypes.has(declaredMimeType)
    ? declaredMimeType
    : fallbackMimeType;
  if (!allowedTypes.has(mimeType)) {
    throw new AuthApiError(400, 'UNSUPPORTED_UPLOAD_TYPE', 'Only PNG, JPEG, WebP, ICO, or PDF files are supported.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new AuthApiError(400, 'UPLOAD_TOO_LARGE', 'File exceeds the 50 MB limit.');
  }
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    'Content-Type': mimeType,
    'X-File-Name': file.name,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl('/api/upload'), {
    method: 'POST',
    headers,
    credentials: 'include',
    body: file,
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
      err.code || 'UPLOAD_FAILED',
      err.message || 'File upload failed.',
    );
  }
  return payload as MediaUploadResponse;
}
