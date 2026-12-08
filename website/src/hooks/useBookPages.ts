import { useCallback, useEffect, useMemo, useState } from 'react';
import { Language, StoryPage } from '../types/book';
import { apiUrl } from '../utils/api';
import { getCachedBookRecord } from '../utils/offlineStorage';

export interface BackendPageOverride {
  pageNumber: number;
  image: string;
  updatedAt: string;
}

export interface BookPagesApiResponse {
  slug: string;
  en: BackendPageOverride[];
  bn: BackendPageOverride[];
}

const BOOK_PAGES_UPDATED_EVENT = 'zippy:book-pages-updated';

export function broadcastBookPagesUpdate(payload: BookPagesApiResponse) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(BOOK_PAGES_UPDATED_EVENT, { detail: payload }));
}

export function useBookPages(slug: string, storyLang: Language, fallbackPages: StoryPage[]) {
  const [overrides, setOverrides] = useState<{ en: BackendPageOverride[]; bn: BackendPageOverride[] }>({
    en: [],
    bn: [],
  });
  const [cachedOfflinePages, setCachedOfflinePages] = useState<StoryPage[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadPages = useCallback(
    async (signal?: AbortSignal) => {
      if (!slug) return;
      try {
        const res = await fetch(apiUrl(`/api/books/${encodeURIComponent(slug)}/pages`), { signal });
        if (res.ok) {
          const data = (await res.json()) as Partial<BookPagesApiResponse>;
          setOverrides({
            en: Array.isArray(data.en) ? data.en : [],
            bn: Array.isArray(data.bn) ? data.bn : [],
          });
          setCachedOfflinePages(null);
          if (!signal?.aborted) {
            setIsLoading(false);
          }
          return;
        }
      } catch {
        // Fallback to offline IndexedDB record when offline
      }

      try {
        const record = await getCachedBookRecord(slug, storyLang);
        if (!signal?.aborted && record && Array.isArray(record.pages) && record.pages.length > 0) {
          setCachedOfflinePages(record.pages);
        }
      } catch {
        // Keep local fallbackPages
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [slug, storyLang]
  );

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    loadPages(controller.signal);

    const handleUpdate = (event: Event) => {
      const detail = (event as CustomEvent<BookPagesApiResponse>).detail;
      if (!detail || detail.slug !== slug) return;
      setOverrides({
        en: Array.isArray(detail.en) ? detail.en : [],
        bn: Array.isArray(detail.bn) ? detail.bn : [],
      });
    };

    window.addEventListener(BOOK_PAGES_UPDATED_EVENT, handleUpdate);
    return () => {
      controller.abort();
      window.removeEventListener(BOOK_PAGES_UPDATED_EVENT, handleUpdate);
    };
  }, [slug, loadPages]);

  const resolvedPages = useMemo<StoryPage[]>(() => {
    const langOverrides = overrides[storyLang] || [];
    if (langOverrides.length === 0) {
      if (cachedOfflinePages && cachedOfflinePages.length > 0) {
        return cachedOfflinePages;
      }
      return fallbackPages;
    }

    const overrideMap = new Map<number, string>();
    for (const item of langOverrides) {
      overrideMap.set(item.pageNumber, item.image);
    }

    const merged: StoryPage[] = fallbackPages.map((page) => {
      const backendImage = overrideMap.get(page.pageNumber);
      return backendImage ? { ...page, illustration: backendImage } : page;
    });

    // Include any additional uploaded pages beyond fallbackPages.length
    const maxBasePage = fallbackPages.reduce((max, p) => Math.max(max, p.pageNumber), 0);
    for (const item of langOverrides) {
      if (item.pageNumber > maxBasePage) {
        merged.push({
          pageNumber: item.pageNumber,
          illustration: item.image,
          text: { en: '', bn: '' },
          soundCue: { en: '', bn: '' },
        });
      }
    }

    return merged.sort((a, b) => a.pageNumber - b.pageNumber);
  }, [fallbackPages, overrides, storyLang, cachedOfflinePages]);

  return {
    pages: resolvedPages,
    overrides,
    isLoading,
    refresh: loadPages,
  };
}
