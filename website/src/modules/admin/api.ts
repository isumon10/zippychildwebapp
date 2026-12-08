import { AdminRole } from './rbac';
import { apiUrl } from '../../utils/api';

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'AdminApiError';
  }
}

export interface AdminRequestOptions extends RequestInit {
  token: string;
  previewRole?: AdminRole | null;
  onUnauthorized?: () => void;
}

export async function adminFetch<T>(
  path: string,
  { token, previewRole, onUnauthorized, headers, ...rest }: AdminRequestOptions
): Promise<T> {
  const mergedHeaders = new Headers(headers);
  mergedHeaders.set('Authorization', `Bearer ${token}`);
  if (previewRole) {
    mergedHeaders.set('X-Admin-Preview-Role', previewRole);
  }
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(apiUrl(path), {
    ...rest,
    headers: mergedHeaders,
  });

  if (res.status === 401) {
    onUnauthorized?.();
    throw new AdminApiError('Admin session expired. Please sign in again.', 401);
  }

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    message?: string;
  };
  if (!res.ok) {
    throw new AdminApiError(
      data?.error || data?.message || `Request failed with status ${res.status}`,
      res.status
    );
  }

  return data;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAdminCmsImage(
  file: File,
  token: string,
  previewRole?: AdminRole | null,
  onUnauthorized?: () => void
): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a PNG, JPEG, or WebP image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be under 5 MB.');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const res = await adminFetch<{ url: string }>('/api/admin/media/image', {
    method: 'POST',
    token,
    previewRole,
    onUnauthorized,
    body: JSON.stringify({ dataUrl }),
  });
  return res.url;
}

export async function uploadAdminCmsAudio(
  file: File,
  token: string,
  previewRole?: AdminRole | null,
  onUnauthorized?: () => void
): Promise<string> {
  const allowed = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm'];
  const extAllowed = /\.(mp3|wav|ogg|webm)$/i.test(file.name);
  if (!allowed.includes(file.type) && !extAllowed) {
    throw new Error('Please upload an MP3, WAV, or OGG audio file.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Audio file must be under 12 MB.');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const res = await adminFetch<{ url: string }>('/api/admin/media/audio', {
    method: 'POST',
    token,
    previewRole,
    onUnauthorized,
    body: JSON.stringify({ dataUrl }),
  });
  return res.url;
}

export async function uploadAdminCmsPdf(
  file: File,
  token: string,
  previewRole?: AdminRole | null,
  onUnauthorized?: () => void
): Promise<string> {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = /\.pdf$/i.test(file.name);
  if (!isPdfMime && !isPdfExt) {
    throw new Error('Please upload a valid PDF file (.pdf).');
  }
  if (file.size > 50 * 1024 * 1024) {
    throw new Error('PDF file must be under 50 MB.');
  }

  const headers = new Headers();
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/pdf');
  if (previewRole) {
    headers.set('X-Admin-Preview-Role', previewRole);
  }

  const res = await fetch(apiUrl('/api/admin/media/pdf'), {
    method: 'POST',
    headers,
    body: file,
  });

  if (res.status === 401) {
    onUnauthorized?.();
    throw new AdminApiError('Admin session expired. Please sign in again.', 401);
  }

  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
    message?: string;
  };
  if (!res.ok || !data.url) {
    throw new AdminApiError(
      data?.error || data?.message || `PDF upload failed with status ${res.status}`,
      res.status
    );
  }
  return data.url;
}

