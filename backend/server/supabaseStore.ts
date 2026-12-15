import crypto from 'node:crypto';

type ContentTable = 'books' | 'series' | 'articles' | 'cms_pages';

export interface ActivitySheetRecord {
  id: string;
  title: { en: string; bn: string };
  subject: string;
  age_group: string | null;
  description: { en: string; bn: string };
  thumbnail_url: string | null;
  pdf_url: string | null;
  status: 'draft' | 'published';
  created_at: string;
  updated_at: string;
}

export type ActivitySheetInput = Omit<
  ActivitySheetRecord,
  'id' | 'created_at' | 'updated_at'
> & { id?: string };

export interface SiteConfigRecord {
  id: string;
  draft_config: Record<string, unknown>;
  published_config: Record<string, unknown>;
}

export class SupabaseStoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getSupabaseCredentials(): { url: string; key: string } {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new SupabaseStoreError(503, 'SUPABASE_NOT_CONFIGURED', 'Supabase is not configured.');
  }
  return { url, key };
}

async function supabaseRequest<T>(resource: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = getSupabaseCredentials();
  const response = await fetch(`${url}/rest/v1/${resource}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  if (!response.ok) {
    let detail = text.trim();
    if (detail) {
      try {
        const parsed = JSON.parse(detail) as { message?: unknown; details?: unknown; hint?: unknown };
        detail = [parsed.message, parsed.details, parsed.hint]
          .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
          .join(' ');
      } catch {
        // Keep the raw response text when Supabase does not return JSON.
      }
    }
    throw new SupabaseStoreError(
      502,
      'SUPABASE_REQUEST_FAILED',
      detail
        ? `Supabase request failed (${response.status}): ${detail}`
        : `Supabase request failed with status ${response.status}.`,
    );
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new SupabaseStoreError(502, 'SUPABASE_INVALID_RESPONSE', 'Supabase returned an invalid response.');
  }
}

function unwrapContentRow(row: Record<string, unknown>): Record<string, unknown> {
  const data = row.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const payload = data as Record<string, unknown>;
    return {
      ...payload,
      id: typeof payload.id === 'string' ? payload.id : row.id,
      ...(typeof row.status === 'string' ? { status: row.status } : {}),
      ...(typeof row.slug === 'string' && !payload.slug ? { slug: row.slug } : {}),
    };
  }
  return row;
}

export async function listContent(table: ContentTable, publishedOnly = false): Promise<Record<string, unknown>[]> {
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `${table}?select=*&order=created_at.asc.nullslast`,
  );
  return rows
    .map(unwrapContentRow)
    .filter((record) => !publishedOnly || record.status === 'published');
}

export async function getContentBySlug(table: ContentTable, slug: string): Promise<Record<string, unknown> | null> {
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `${table}?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
  );
  return rows.length ? unwrapContentRow(rows[0]) : null;
}

export async function getContentById(table: ContentTable, id: string): Promise<Record<string, unknown> | null> {
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `${table}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return rows.length ? unwrapContentRow(rows[0]) : null;
}

export async function upsertContent(
  table: ContentTable,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const id = typeof input.id === 'string' && input.id.trim() ? input.id : crypto.randomUUID();
  const payload: Record<string, unknown> = { ...input, id };
  const row = {
    id,
    slug: typeof payload.slug === 'string' ? payload.slug : null,
    status: typeof payload.status === 'string' ? payload.status : 'draft',
    data: payload,
  };
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `${table}?on_conflict=id`,
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(row),
    },
  );
  return rows.length ? unwrapContentRow(rows[0]) : payload;
}

export async function deleteContent(table: ContentTable, id: string): Promise<boolean> {
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `${table}?id=eq.${encodeURIComponent(id)}&select=id`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } },
  );
  return rows.length > 0;
}

export async function listActivitySheets(
  subject?: string,
  publishedOnly = false,
): Promise<ActivitySheetRecord[]> {
  const filters = [
    'select=*',
    'order=created_at.desc.nullslast',
    ...(publishedOnly ? ['status=eq.published'] : []),
    ...(subject ? [`subject=eq.${encodeURIComponent(subject)}`] : []),
  ];
  return supabaseRequest<ActivitySheetRecord[]>(`activity_sheets?${filters.join('&')}`);
}

export async function getActivitySheet(id: string): Promise<ActivitySheetRecord | null> {
  const rows = await supabaseRequest<ActivitySheetRecord[]>(
    `activity_sheets?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return rows[0] ?? null;
}

export async function upsertActivitySheet(input: ActivitySheetInput): Promise<ActivitySheetRecord> {
  const id = typeof input.id === 'string' && input.id.trim() ? input.id : crypto.randomUUID();
  const existing = input.id ? await getActivitySheet(id) : null;
  const now = new Date().toISOString();
  const record: ActivitySheetRecord = {
    ...input,
    id,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  const rows = await supabaseRequest<ActivitySheetRecord[]>(
    'activity_sheets?on_conflict=id',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(record),
    },
  );
  if (!rows.length) {
    throw new SupabaseStoreError(502, 'SUPABASE_EMPTY_RESPONSE', 'Supabase did not return the saved activity sheet.');
  }
  return rows[0];
}

export async function deleteActivitySheet(id: string): Promise<boolean> {
  const rows = await supabaseRequest<Record<string, unknown>[]>(
    `activity_sheets?id=eq.${encodeURIComponent(id)}&select=id`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } },
  );
  return rows.length > 0;
}

export async function getSiteConfig(): Promise<SiteConfigRecord | null> {
  const rows = await supabaseRequest<SiteConfigRecord[]>(
    'site_config?select=*&id=eq.primary&limit=1',
  );
  return rows[0] ?? null;
}

export async function saveSiteConfig(input: {
  action: 'save_draft' | 'publish';
  siteConfig: Record<string, unknown>;
}): Promise<SiteConfigRecord> {
  const existing = await getSiteConfig();
  const now = new Date().toISOString();
  const next: SiteConfigRecord = {
    id: 'primary',
    draft_config: {
      ...(existing?.draft_config ?? {}),
      ...input.siteConfig,
      status: 'draft',
      updatedAt: now,
    },
    published_config:
      input.action === 'publish'
        ? { ...input.siteConfig, status: 'published', updatedAt: now }
        : existing?.published_config ?? {},
  };
  const rows = await supabaseRequest<SiteConfigRecord[]>('site_config?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify(next),
  });
  return rows[0] ?? next;
}

export async function uploadToSupabaseStorage(input: {
  bytes: Buffer;
  mimeType: string;
  filename: string;
}): Promise<string> {
  const { url, key } = getSupabaseCredentials();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim();
  if (!bucket) {
    throw new SupabaseStoreError(503, 'SUPABASE_BUCKET_NOT_CONFIGURED', 'Supabase storage bucket is not configured.');
  }
  const objectPath = `${crypto.randomUUID()}-${input.filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const endpoint = `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
  const body = new Uint8Array(new ArrayBuffer(input.bytes.byteLength));
  body.set(input.bytes);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': input.mimeType,
      'x-upsert': 'true',
    },
    body,
  });
  if (!response.ok) {
    throw new SupabaseStoreError(502, 'SUPABASE_UPLOAD_FAILED', 'Supabase Storage rejected the upload.');
  }
  return `${url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}
