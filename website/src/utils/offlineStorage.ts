import { formatNum } from '../data/translations';
import { Book, Language, StoryPage } from '../types/book';
import { apiUrl } from './api';

export const MAX_SHELF_BOOKS = 10;
export const OFFLINE_VALIDITY_DAYS = 30;
export const OFFLINE_CACHE_NAME = 'zippy-offline-books-v1';

const DB_NAME = 'zippy_offline_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const STORE_CACHED_BOOKS = 'cachedBooks';

export interface CachedBookRecord {
  key: string; // `${bookSlug}:${language}`
  bookSlug: string;
  language: Language;
  cachedAt: string;
  lastVerifiedAt: string;
  assetUrls: string[];
  pages: StoryPage[];
  hasAudio: boolean;
}

export function getShelfPairKey(bookSlug: string, lang: Language): string {
  return `${bookSlug}:${lang}`;
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_CACHED_BOOKS)) {
          db.createObjectStore(STORE_CACHED_BOOKS, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSetKV<T>(key: string, value: T): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put({ key, value, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbGetKV<T>(key: string): Promise<T | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => {
        const record = req.result as { key: string; value: T } | undefined;
        resolve(record ? record.value : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getAllCachedBookRecords(): Promise<CachedBookRecord[]> {
  const db = await openOfflineDb();
  if (!db) return [];
  return new Promise<CachedBookRecord[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_CACHED_BOOKS, 'readonly');
      const req = tx.objectStore(STORE_CACHED_BOOKS).getAll();
      req.onsuccess = () => {
        resolve(Array.isArray(req.result) ? (req.result as CachedBookRecord[]) : []);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function getCachedBookRecord(
  bookSlug: string,
  lang: Language
): Promise<CachedBookRecord | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  const key = getShelfPairKey(bookSlug, lang);
  return new Promise<CachedBookRecord | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_CACHED_BOOKS, 'readonly');
      const req = tx.objectStore(STORE_CACHED_BOOKS).get(key);
      req.onsuccess = () => {
        resolve((req.result as CachedBookRecord | undefined) || null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putCachedBookRecord(record: CachedBookRecord): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_CACHED_BOOKS, 'readwrite');
      tx.objectStore(STORE_CACHED_BOOKS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function cacheBookPackToDevice(
  book: Book,
  editionLang: Language,
  onProgress?: (percent: number) => void
): Promise<CachedBookRecord> {
  onProgress?.(10);

  let resolvedPages: StoryPage[] = book.pages;
  try {
    const pagesApiUrl = apiUrl(`/api/books/${encodeURIComponent(book.slug)}/pages`);
    const res = await fetch(pagesApiUrl);
    if (res.ok) {
      if ('caches' in window) {
        const cache = await window.caches.open(OFFLINE_CACHE_NAME);
        await cache.put(pagesApiUrl, res.clone());
      }
      const data = (await res.json()) as {
        en?: { pageNumber: number; image: string }[];
        bn?: { pageNumber: number; image: string }[];
      };
      const langOverrides = data[editionLang] || [];
      if (langOverrides.length > 0) {
        const map = new Map<number, string>();
        for (const item of langOverrides) {
          map.set(item.pageNumber, item.image);
        }
        resolvedPages = book.pages.map((p) => {
          const overrideImg = map.get(p.pageNumber);
          return overrideImg ? { ...p, illustration: overrideImg } : p;
        });
      }
    }
  } catch {
    // Use local mock pages if backend override API is unreachable
  }

  const pdfAssetUrl = book.pdfUrls?.[editionLang] || '';
  const audioAssetUrl = book.audioUrls?.[editionLang] || book.audioUrl || '';
  const uniqueUrls = Array.from(
    new Set([
      book.covers[editionLang],
      ...(pdfAssetUrl ? [pdfAssetUrl] : []),
      ...(audioAssetUrl ? [audioAssetUrl] : []),
      ...resolvedPages.map((p) => p.illustration).filter(Boolean),
    ])
  );

  const cache =
    typeof window !== 'undefined' && 'caches' in window
      ? await window.caches.open(OFFLINE_CACHE_NAME).catch(() => null)
      : null;

  const totalAssets = Math.max(1, uniqueUrls.length);
  for (let i = 0; i < uniqueUrls.length; i += 1) {
    const url = uniqueUrls[i];
    if (cache && url) {
      try {
        const alreadyCached = await cache.match(url);
        if (!alreadyCached) {
          const response = await fetch(url.startsWith('/api/') ? apiUrl(url) : url);
          if (response.ok) {
            await cache.put(url, response);
          }
        }
      } catch {
        // Continue caching remaining assets gracefully
      }
    }
    const pct = Math.min(92, 15 + Math.round(((i + 1) / totalAssets) * 75));
    onProgress?.(pct);
  }

  // Ensure users notice smooth caching completion feedback
  await new Promise((resolve) => window.setTimeout(resolve, 260));

  const nowIso = new Date().toISOString();
  const record: CachedBookRecord = {
    key: getShelfPairKey(book.slug, editionLang),
    bookSlug: book.slug,
    language: editionLang,
    cachedAt: nowIso,
    lastVerifiedAt: nowIso,
    assetUrls: uniqueUrls,
    pages: resolvedPages,
    hasAudio: book.hasAudio,
  };

  await putCachedBookRecord(record);
  onProgress?.(100);
  return record;
}

export async function removeBookPackFromDevice(
  bookSlug: string,
  editionLang: Language
): Promise<void> {
  const db = await openOfflineDb();
  const key = getShelfPairKey(bookSlug, editionLang);

  const targetRecord = await getCachedBookRecord(bookSlug, editionLang);
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CACHED_BOOKS, 'readwrite');
        tx.objectStore(STORE_CACHED_BOOKS).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  if (targetRecord && typeof window !== 'undefined' && 'caches' in window) {
    try {
      const remaining = await getAllCachedBookRecords();
      const stillReferenced = new Set<string>();
      for (const rec of remaining) {
        for (const url of rec.assetUrls) {
          stillReferenced.add(url);
        }
      }
      const cache = await window.caches.open(OFFLINE_CACHE_NAME);
      for (const url of targetRecord.assetUrls) {
        if (!stillReferenced.has(url)) {
          await cache.delete(url);
        }
      }
    } catch {
      // Ignore cache cleanup errors
    }
  }
}

export async function clearAllOfflineBookPacks(): Promise<void> {
  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CACHED_BOOKS, 'readwrite');
        tx.objectStore(STORE_CACHED_BOOKS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await window.caches.delete(OFFLINE_CACHE_NAME);
    } catch {
      // Ignore cache deletion error
    }
  }
}

export interface OfflineLicenseInfo {
  elapsedDays: number;
  remainingDays: number;
  isValid: boolean;
  bannerLabel: string;
  shortVerifiedLabel: string;
}

export function getOfflineLicenseInfo(
  lastVerifiedAtIso: string | null | undefined,
  lang: Language
): OfflineLicenseInfo {
  const verifiedMs = lastVerifiedAtIso ? Date.parse(lastVerifiedAtIso) : Date.now();
  const safeMs = Number.isFinite(verifiedMs) ? verifiedMs : Date.now();
  const elapsedDays = Math.max(0, Math.floor((Date.now() - safeMs) / (1000 * 60 * 60 * 24)));
  const remainingDays = Math.max(0, OFFLINE_VALIDITY_DAYS - elapsedDays);
  const isValid = elapsedDays < OFFLINE_VALIDITY_DAYS;

  if (!isValid) {
    return {
      elapsedDays,
      remainingDays: 0,
      isValid: false,
      bannerLabel:
        lang === 'bn'
          ? '৩০ দিনের অফলাইন মেয়াদ শেষ • আবার যাচাই করতে একবার ইন্টারনেটে যুক্ত হন'
          : '30-day offline check expired • Connect online once to re-verify',
      shortVerifiedLabel:
        lang === 'bn' ? 'পুনরায় অনলাইন যাচাই প্রয়োজন' : 'Needs online verification',
    };
  }

  if (elapsedDays === 0) {
    return {
      elapsedDays: 0,
      remainingDays: OFFLINE_VALIDITY_DAYS,
      isValid: true,
      bannerLabel:
        lang === 'bn'
          ? 'আজ যাচাইকৃত • ৩০ দিন অফলাইনে পড়া যাবে'
          : 'Verified today • Valid offline for 30 days',
      shortVerifiedLabel: lang === 'bn' ? 'আজ যাচাইকৃত' : 'Verified today',
    };
  }

  return {
    elapsedDays,
    remainingDays,
    isValid: true,
    bannerLabel:
      lang === 'bn'
        ? `${formatNum(elapsedDays, 'bn')} দিন আগে যাচাইকৃত • আরও ${formatNum(remainingDays, 'bn')} দিন অফলাইনে পড়া যাবে`
        : `Verified ${elapsedDays} ${elapsedDays === 1 ? 'day' : 'days'} ago • ${remainingDays} days offline left`,
    shortVerifiedLabel:
      lang === 'bn'
        ? `${formatNum(elapsedDays, 'bn')} দিন আগে যাচাইকৃত`
        : `Verified ${elapsedDays}d ago`,
  };
}
