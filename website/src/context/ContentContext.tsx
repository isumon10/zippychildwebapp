import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ArticleCategory, BlogPost, Book, Series } from '../types/book';
import { DEFAULT_SITE_CONFIG, SiteConfig } from '../types/siteConfig';
import { apiUrl } from '../utils/api';
import { applySiteThemeToDocument } from '../utils/siteTheme';

export const CMS_SYNC_CHANNEL = 'zippy_cms_sync';
export const CMS_UPDATED_EVENT = 'zippy-cms-updated';
const STORAGE_SITE_CONFIG_KEY = 'zippy_cms_site_config_v1';

declare global {
  interface Window {
    __ZIPPY_INITIAL_CMS__?: {
      siteConfig?: SiteConfig;
    };
  }
}

function normalizeSiteConfig(cfg: SiteConfig): SiteConfig {
  return {
    ...cfg,
    branding: {
      ...DEFAULT_SITE_CONFIG.branding,
      ...cfg.branding,
      browserTitle:
        cfg.branding?.browserTitle !== undefined
          ? cfg.branding.browserTitle
          : DEFAULT_SITE_CONFIG.branding.browserTitle,
      faviconUrl:
        cfg.branding?.faviconUrl !== undefined
          ? cfg.branding.faviconUrl
          : DEFAULT_SITE_CONFIG.branding.faviconUrl,
    },
  };
}

function persistSiteConfigCache(cfg: SiteConfig) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_SITE_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

function getInitialSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONFIG;
  const injected = window.__ZIPPY_INITIAL_CMS__?.siteConfig;
  if (injected && typeof injected === 'object' && injected.navigation && injected.theme) {
    const normalized = normalizeSiteConfig(injected);
    persistSiteConfigCache(normalized);
    return normalized;
  }
  try {
    const cached = window.localStorage.getItem(STORAGE_SITE_CONFIG_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as SiteConfig;
      if (parsed && typeof parsed === 'object' && parsed.navigation && parsed.theme) {
        return normalizeSiteConfig(parsed);
      }
    }
  } catch {
    // Ignore malformed cache
  }
  return DEFAULT_SITE_CONFIG;
}

const INITIAL_HYDRATED_SITE_CONFIG = getInitialSiteConfig();
applySiteThemeToDocument(INITIAL_HYDRATED_SITE_CONFIG, false);

interface ContentContextValue {
  publishedBooks: Book[];
  publishedSeries: Series[];
  publishedArticles: BlogPost[];
  articleCategories: ArticleCategory[];
  siteConfig: SiteConfig;
  previewSiteConfig: SiteConfig | null;
  setPreviewSiteConfig: (config: SiteConfig | null) => void;
  applyPublishedSiteConfig: (config: SiteConfig) => void;
  effectiveSiteConfig: SiteConfig;
  isCmsLoading: boolean;
  refreshPublishedCms: () => Promise<void>;
}

const ContentContext = createContext<ContentContextValue | undefined>(undefined);

export function broadcastCmsUpdate() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CMS_UPDATED_EVENT));
  if ('BroadcastChannel' in window) {
    try {
      const channel = new BroadcastChannel(CMS_SYNC_CHANNEL);
      channel.postMessage({ type: 'cms-updated', at: Date.now() });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export function sortBooksBySeriesOrder(books: Book[], series?: Series | null): Book[] {
  if (!series || !Array.isArray(series.bookOrder) || series.bookOrder.length === 0) {
    return books;
  }
  const orderMap = new Map<string, number>();
  series.bookOrder.forEach((id, idx) => orderMap.set(id, idx));

  return [...books].sort((a, b) => {
    const idxA = orderMap.get(a.id);
    const idxB = orderMap.get(b.id);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return 0;
  });
}

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const [publishedBooks, setPublishedBooks] = useState<Book[]>([]);
  const [publishedSeries, setPublishedSeries] = useState<Series[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<BlogPost[]>([]);
  const [articleCategories, setArticleCategories] = useState<ArticleCategory[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(INITIAL_HYDRATED_SITE_CONFIG);
  const [previewSiteConfig, setPreviewSiteConfig] = useState<SiteConfig | null>(null);
  const [isCmsLoading, setIsCmsLoading] = useState<boolean>(true);

  const applyPublishedSiteConfig = useCallback((config: SiteConfig) => {
    const normalized = normalizeSiteConfig(config);
    setSiteConfig(normalized);
    persistSiteConfigCache(normalized);
  }, []);

  const refreshPublishedCms = useCallback(async () => {
    const fetchPayload = async (path: string): Promise<unknown | null> => {
      try {
        const res = await fetch(apiUrl(path), { cache: 'no-store' });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    };

    try {
      const [booksPayload, seriesPayload, articlesPayload, configPayload] = await Promise.all([
        fetchPayload('/api/books'),
        fetchPayload('/api/series'),
        fetchPayload('/api/articles'),
        fetchPayload('/api/site-config'),
      ]);

      const books = Array.isArray(booksPayload)
        ? booksPayload
        : (booksPayload as { books?: Book[] } | null)?.books;
      const series = Array.isArray(seriesPayload)
        ? seriesPayload
        : (seriesPayload as { series?: Series[] } | null)?.series;
      const articles = Array.isArray(articlesPayload)
        ? articlesPayload
        : (articlesPayload as { articles?: BlogPost[] } | null)?.articles;
      setPublishedBooks(Array.isArray(books) ? books : []);
      setPublishedSeries(Array.isArray(series) ? series : []);
      setPublishedArticles(Array.isArray(articles) ? articles : []);
      const articleCategoryPayload = articlesPayload as
        | { articleCategories?: ArticleCategory[]; categories?: ArticleCategory[] }
        | null;
      const categories = articleCategoryPayload?.articleCategories ?? articleCategoryPayload?.categories;
      setArticleCategories(Array.isArray(categories) ? categories : []);

      const config =
        configPayload && typeof configPayload === 'object' && 'siteConfig' in configPayload
          ? (configPayload as { siteConfig?: SiteConfig }).siteConfig
          : (configPayload as SiteConfig | null);
      if (config && typeof config === 'object' && 'navigation' in config && 'theme' in config) {
        const normalized = normalizeSiteConfig(config);
        setSiteConfig(normalized);
        persistSiteConfigCache(normalized);
      }
    } finally {
      setIsCmsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublishedCms();

    const handleLocalUpdate = () => {
      void refreshPublishedCms();
    };
    window.addEventListener(CMS_UPDATED_EVENT, handleLocalUpdate);

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(CMS_SYNC_CHANNEL);
        channel.onmessage = () => {
          void refreshPublishedCms();
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener(CMS_UPDATED_EVENT, handleLocalUpdate);
      channel?.close();
    };
  }, [refreshPublishedCms]);

  const effectiveSiteConfig = previewSiteConfig || siteConfig;

  return (
    <ContentContext.Provider
      value={{
        publishedBooks,
        publishedSeries,
        publishedArticles,
        articleCategories,
        siteConfig,
        previewSiteConfig,
        setPreviewSiteConfig,
        applyPublishedSiteConfig,
        effectiveSiteConfig,
        isCmsLoading,
        refreshPublishedCms,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return ctx;
}
