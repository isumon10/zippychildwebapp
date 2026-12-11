import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ArticleCategory,
  BlogPost,
  Book,
  LocalizedText,
  Series,
  StoryPage,
} from '../types/book';
import { DEFAULT_SITE_CONFIG, SiteConfig } from '../types/siteConfig';
import { apiUrl } from '../utils/api';
import { applySiteThemeToDocument } from '../utils/siteTheme';

export const CMS_SYNC_CHANNEL = 'zippy_cms_sync';
export const CMS_UPDATED_EVENT = 'zippy-cms-updated';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function localizedText(value: unknown, fallback = ''): LocalizedText {
  if (typeof value === 'string') return { en: value, bn: value };
  const record = asRecord(value);
  return {
    en: asText(record.en, fallback),
    bn: asText(record.bn, fallback),
  };
}

function normalizeNavHref(href: unknown): string {
  if (typeof href !== 'string') return '';
  const trimmed = href.trim();
  return trimmed === '/catalog' ? '/books' : trimmed;
}

declare global {
  interface Window {
    __ZIPPY_INITIAL_CMS__?: {
      siteConfig?: SiteConfig;
    };
  }
}

function normalizeDynamicPages(value: unknown): SiteConfig['dynamicPages'] {
  const pages = asRecord(value);
  return Object.fromEntries(
    Object.entries(pages).flatMap(([slug, page]) => {
      const record = asRecord(page);
      if (!record.title) return [];
      const sections = Array.isArray(record.sections)
        ? record.sections.map((section, index) => {
            const item = asRecord(section);
            const type = ['paragraph', 'bullet_list', 'faq_qa', 'callout', 'heading']
              .includes(asText(item.type))
              ? item.type as 'paragraph' | 'bullet_list' | 'faq_qa' | 'callout' | 'heading'
              : 'paragraph';
            return {
              id: asText(item.id, `${slug}-section-${index}`),
              type,
              ...(item.heading ? { heading: localizedText(item.heading) } : {}),
              ...(item.body ? { body: localizedText(item.body) } : {}),
              ...(Array.isArray(item.items)
                ? { items: item.items.map((entry) => localizedText(entry)) }
                : {}),
            };
          })
        : [];
      return [[slug, {
        slug: asText(record.slug, slug),
        title: localizedText(record.title),
        ...(record.subtitle ? { subtitle: localizedText(record.subtitle) } : {}),
        ...(record.fullContent ? { fullContent: localizedText(record.fullContent) } : {}),
        ...(typeof record.lastUpdated === 'string' ? { lastUpdated: record.lastUpdated } : {}),
        ...(typeof record.isCustom === 'boolean' || typeof record.isSystemLegal === 'boolean'
          ? { isCustom: record.isCustom === true || record.isSystemLegal === false }
          : {}),
        sections,
      }]];
    }),
  );
}

function normalizeFooterColumns(value: unknown): SiteConfig['navigation']['footerColumns'] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((column, index) => {
    const record = asRecord(column);
    const heading = localizedText(record.heading);
    if (!heading.en && !heading.bn) return [];
    const links = Array.isArray(record.links)
      ? record.links.flatMap((link, linkIndex) => {
          const item = asRecord(link);
          if (typeof item.href !== 'string') return [];
          const label = localizedText(item.label);
          if (!label.en && !label.bn) return [];
          return [{
            id: asText(item.id, `footer-${index}-${linkIndex}`),
            href: normalizeNavHref(item.href),
            label,
            ...(typeof item.visible === 'boolean' ? { visible: item.visible } : {}),
            ...(typeof item.openInNewTab === 'boolean'
              ? { openInNewTab: item.openInNewTab }
              : {}),
          }];
        })
      : [];
    return [{
      id: asText(record.id, `footer-column-${index}`),
      heading,
      links,
    }];
  });
}

function normalizeSiteConfig(cfg: SiteConfig): SiteConfig {
  const source = asRecord(cfg);
  const branding = asRecord(source.branding);
  const navigation = asRecord(source.navigation);
  const theme = asRecord(source.theme);
  const social = asRecord(source.social);
  const lightTheme = asRecord(theme.light);
  const darkTheme = asRecord(theme.dark);
  const typography = asRecord(theme.typography);
  const pageSections = asRecord(source.pageSections);
  const copy = asRecord(source.copy);
  const hasWebsitePageSections = [
    'landing',
    'catalog',
    'series',
    'bookDetail',
    'blog',
    'shelfProfile',
    'staticPages',
  ].every((key) => isRecord(pageSections[key]));
  const hasWebsiteCopy =
    isRecord(copy.hero) && isRecord(copy.sections) && isRecord(copy.pages);
  const youtube = social.youtube;
  const facebook = social.facebook;
  const legacyFooterColumns = [
    {
      id: 'col-explore',
      heading: localizedText(
        navigation.footerExploreHeading,
        DEFAULT_SITE_CONFIG.navigation.footerExploreHeading.en,
      ),
      links: normalizeFooterColumns([{
        id: 'col-explore',
        heading: navigation.footerExploreHeading,
        links: Array.isArray(navigation.footerExploreLinks) && navigation.footerExploreLinks.length > 0
          ? navigation.footerExploreLinks
          : DEFAULT_SITE_CONFIG.navigation.footerExploreLinks,
      }])[0]?.links ?? [],
    },
    {
      id: 'col-information',
      heading: localizedText(
        navigation.footerInfoHeading,
        DEFAULT_SITE_CONFIG.navigation.footerInfoHeading.en,
      ),
      links: normalizeFooterColumns([{
        id: 'col-information',
        heading: navigation.footerInfoHeading,
        links: Array.isArray(navigation.footerInfoLinks) && navigation.footerInfoLinks.length > 0
          ? navigation.footerInfoLinks
          : DEFAULT_SITE_CONFIG.navigation.footerInfoLinks,
      }])[0]?.links ?? [],
    },
  ];

  const normalizedFooterColumns = [
    {
      id: 'col-explore',
      heading: localizedText(
        navigation.footerExploreHeading,
        DEFAULT_SITE_CONFIG.navigation.footerExploreHeading.en,
      ),
      links: legacyFooterColumns[0]?.links ?? [],
    },
    {
      id: 'col-information',
      heading: localizedText(
        navigation.footerInfoHeading,
        DEFAULT_SITE_CONFIG.navigation.footerInfoHeading.en,
      ),
      links: legacyFooterColumns[1]?.links ?? [],
    },
  ];

  const normalizedHeaderLinks = Array.isArray(navigation.headerLinks)
    ? navigation.headerLinks.flatMap((link) => {
        const item = asRecord(link);
        if (typeof item.href !== 'string') return [];
        return [{
          id: asText(item.id, item.href),
          href: normalizeNavHref(item.href),
          label: localizedText(item.label),
          ...(typeof item.iconKey === 'string'
            ? { iconKey: item.iconKey as SiteConfig['navigation']['headerLinks'][number]['iconKey'] }
            : {}),
          ...(typeof item.visible === 'boolean' ? { visible: item.visible } : {}),
          ...(typeof item.openInNewTab === 'boolean' ? { openInNewTab: item.openInNewTab } : {}),
        }];
      })
    : [...DEFAULT_SITE_CONFIG.navigation.headerLinks];
  if (!normalizedHeaderLinks.some((link) => link.href === '/activity-sheets')) {
    const activitySheetsLink = DEFAULT_SITE_CONFIG.navigation.headerLinks.find(
      (link) => link.href === '/activity-sheets',
    );
    if (activitySheetsLink) normalizedHeaderLinks.push(activitySheetsLink);
  }

  return {
    ...DEFAULT_SITE_CONFIG,
    ...cfg,
    branding: {
      ...DEFAULT_SITE_CONFIG.branding,
      ...branding,
      siteName: localizedText(branding.siteName, DEFAULT_SITE_CONFIG.branding.siteName.en),
      browserTitle: localizedText(
        branding.browserTitle,
        DEFAULT_SITE_CONFIG.branding.browserTitle?.en,
      ),
      faviconUrl: asText(branding.faviconUrl, DEFAULT_SITE_CONFIG.branding.faviconUrl),
      authAltText: localizedText(
        branding.authAltText,
        DEFAULT_SITE_CONFIG.branding.authAltText.en,
      ),
    },
    navigation: {
      ...DEFAULT_SITE_CONFIG.navigation,
      ...navigation,
      headerLinks: normalizedHeaderLinks,
      footerExploreHeading: localizedText(
        navigation.footerExploreHeading,
        DEFAULT_SITE_CONFIG.navigation.footerExploreHeading.en,
      ),
      footerExploreLinks: Array.isArray(navigation.footerExploreLinks)
        ? navigation.footerExploreLinks as SiteConfig['navigation']['footerExploreLinks']
        : DEFAULT_SITE_CONFIG.navigation.footerExploreLinks,
      footerInfoHeading: localizedText(
        navigation.footerInfoHeading,
        DEFAULT_SITE_CONFIG.navigation.footerInfoHeading.en,
      ),
      footerInfoLinks: Array.isArray(navigation.footerInfoLinks)
        ? navigation.footerInfoLinks as SiteConfig['navigation']['footerInfoLinks']
        : DEFAULT_SITE_CONFIG.navigation.footerInfoLinks,
      footerColumns: normalizedFooterColumns,
    },
    social: {
      ...DEFAULT_SITE_CONFIG.social,
      ...social,
      youtube: typeof youtube === 'string'
        ? { ...DEFAULT_SITE_CONFIG.social.youtube, url: youtube }
        : { ...DEFAULT_SITE_CONFIG.social.youtube, ...asRecord(youtube) },
      facebook: typeof facebook === 'string'
        ? { ...DEFAULT_SITE_CONFIG.social.facebook, url: facebook }
        : { ...DEFAULT_SITE_CONFIG.social.facebook, ...asRecord(facebook) },
      extraLinks: Array.isArray(social.extraLinks)
        ? social.extraLinks as SiteConfig['social']['extraLinks']
        : DEFAULT_SITE_CONFIG.social.extraLinks,
    },
    theme: {
      ...DEFAULT_SITE_CONFIG.theme,
      ...theme,
      light: { ...DEFAULT_SITE_CONFIG.theme.light, ...lightTheme },
      dark: { ...DEFAULT_SITE_CONFIG.theme.dark, ...darkTheme },
      typography: {
        ...DEFAULT_SITE_CONFIG.theme.typography,
        ...typography,
        enDisplayFont:
          typography.enDisplayFont === 'Fredoka'
            ? 'Quicksand'
            : (typography.enDisplayFont as SiteConfig['theme']['typography']['enDisplayFont'] | undefined)
              || DEFAULT_SITE_CONFIG.theme.typography.enDisplayFont,
        enBodyFont:
          typography.enBodyFont === 'Inter'
            ? 'Nunito'
            : (typography.enBodyFont as SiteConfig['theme']['typography']['enBodyFont'] | undefined)
              || DEFAULT_SITE_CONFIG.theme.typography.enBodyFont,
        bodyWeight:
          typography.bodyWeight === '500'
            ? '400'
            : (typography.bodyWeight as SiteConfig['theme']['typography']['bodyWeight'] | undefined)
              || DEFAULT_SITE_CONFIG.theme.typography.bodyWeight,
      },
    },
    copy: hasWebsiteCopy
      ? { ...DEFAULT_SITE_CONFIG.copy, ...copy } as SiteConfig['copy']
      : DEFAULT_SITE_CONFIG.copy,
    pageSections: hasWebsitePageSections
      ? pageSections as unknown as SiteConfig['pageSections']
      : DEFAULT_SITE_CONFIG.pageSections,
    dynamicPages: {
      ...DEFAULT_SITE_CONFIG.dynamicPages,
      ...normalizeDynamicPages(source.dynamicPages),
    },
    heroSlides: Array.isArray(source.heroSlides)
      ? source.heroSlides.map((slide) => {
          const item = asRecord(slide);
          const subtitle = localizedText(item.paragraph ?? item.subtitle);
          return {
            id: asText(item.id),
            visible: typeof item.visible === 'boolean' ? item.visible : true,
            imageUrl: asText(item.imageUrl),
            alt: localizedText(item.alt ?? item.title),
            heading: localizedText(item.heading ?? item.title),
            paragraph: subtitle,
            subtitle,
            primaryCtaText: localizedText(item.primaryCtaText ?? item.ctaLabel),
            primaryCtaHref: asText(item.primaryCtaHref, asText(item.ctaHref, '/catalog')),
            secondaryCtaText: localizedText(item.secondaryCtaText),
            secondaryCtaHref: asText(item.secondaryCtaHref),
          };
        })
      : DEFAULT_SITE_CONFIG.heroSlides,
  };
}

function getInitialSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONFIG;
  const injected = window.__ZIPPY_INITIAL_CMS__?.siteConfig;
  if (injected && typeof injected === 'object' && injected.navigation && injected.theme) {
    return normalizeSiteConfig(injected);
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

function normalizeStoryPages(value: unknown): StoryPage[] {
  if (!Array.isArray(value)) return [];
  return value.map((page, index) => {
    const record = asRecord(page);
    return {
      pageNumber: typeof record.pageNumber === 'number' ? record.pageNumber : index + 1,
      illustration: asText(record.illustration, asText(record.image)),
      text: localizedText(record.text),
      soundCue: localizedText(record.soundCue),
    };
  });
}

function normalizePublishedBook(value: unknown): Book | null {
  const record = asRecord(value);
  if (typeof record.id !== 'string' || typeof record.slug !== 'string') return null;
  const covers = asRecord(record.covers);
  const coverUrl = asText(record.coverUrl);
  const pdfUrls = asRecord(record.pdfUrls);
  const pdfUrl = asText(record.pdfUrl);
  const audioUrls = asRecord(record.audioUrls);
  const pdfPageCounts = asRecord(record.pdfPageCounts);
  const audioDuration = record.audioDuration;
  const status = ['draft', 'pending_review', 'changes_requested', 'delete_requested', 'published']
    .includes(asText(record.status))
    ? record.status as Book['status']
    : 'draft';

  return {
    id: record.id,
    slug: record.slug,
    title: localizedText(record.title),
    subtitle: localizedText(record.subtitle),
    description: localizedText(record.description),
    author: localizedText(record.author),
    illustrator: localizedText(record.illustrator),
    seriesId: asText(record.seriesId),
    topics: Array.isArray(record.topics)
      ? record.topics.filter((topic): topic is string => typeof topic === 'string')
      : [],
    ageGroup: asText(record.ageGroup),
    pageCount: typeof record.pageCount === 'number' ? record.pageCount : 0,
    hasAudio: typeof record.hasAudio === 'boolean'
      ? record.hasAudio
      : Boolean(record.audioUrl || audioUrls.en || audioUrls.bn),
    ...(typeof record.audioUrl === 'string' ? { audioUrl: record.audioUrl } : {}),
    ...(typeof audioUrls.en === 'string' || typeof audioUrls.bn === 'string'
      ? { audioUrls: { en: asText(audioUrls.en), bn: asText(audioUrls.bn) } }
      : {}),
    ...(audioDuration ? { audioDuration: localizedText(audioDuration) } : {}),
    ...(typeof pdfUrls.en === 'string' || typeof pdfUrls.bn === 'string' || pdfUrl
      ? { pdfUrls: { en: asText(pdfUrls.en, pdfUrl), bn: asText(pdfUrls.bn, pdfUrl) } }
      : {}),
    ...(typeof pdfPageCounts.en === 'number' || typeof pdfPageCounts.bn === 'number'
      ? {
          pdfPageCounts: {
            en: typeof pdfPageCounts.en === 'number' ? pdfPageCounts.en : undefined,
            bn: typeof pdfPageCounts.bn === 'number' ? pdfPageCounts.bn : undefined,
          },
        }
      : {}),
    publishedAt: asText(record.publishedAt, asText(record.updatedAt)),
    covers: {
      en: asText(covers.en, coverUrl),
      bn: asText(covers.bn, coverUrl),
    },
    pages: normalizeStoryPages(record.pages),
    ...(typeof record.isNew === 'boolean' ? { isNew: record.isNew } : {}),
    ...(typeof record.accessType === 'string' ? { accessType: record.accessType as Book['accessType'] } : {}),
    ...(typeof record.productFormat === 'string' ? { productFormat: record.productFormat as Book['productFormat'] } : {}),
    ...(typeof record.isPurchasable === 'boolean' ? { isPurchasable: record.isPurchasable } : {}),
    ...(typeof record.priceBDT === 'number' ? { priceBDT: record.priceBDT } : {}),
    ...(typeof record.discountPriceBDT === 'number' || record.discountPriceBDT === null
      ? { discountPriceBDT: record.discountPriceBDT }
      : {}),
    ...(typeof record.sku === 'string' || record.sku === null ? { sku: record.sku } : {}),
    ...(typeof record.isFree === 'boolean' ? { isFree: record.isFree } : {}),
  };
}

function normalizePublishedSeries(value: unknown): Series | null {
  const record = asRecord(value);
  if (typeof record.id !== 'string' || typeof record.slug !== 'string') return null;
  const status = ['draft', 'pending_review', 'changes_requested', 'delete_requested', 'published']
    .includes(asText(record.status))
    ? record.status as Series['status']
    : 'draft';
  return {
    id: record.id,
    slug: record.slug,
    name: localizedText(record.name ?? record.title),
    description: localizedText(record.description),
    ageRange: asText(record.ageRange, asText(record.ageGroup)),
    accentColor: asText(record.accentColor, '#FF5D1E'),
    coverPreview: asText(record.coverPreview, asText(record.coverUrl)),
    ...(Array.isArray(record.bookOrder)
      ? { bookOrder: record.bookOrder.filter((id): id is string => typeof id === 'string') }
      : {}),
    status,
  };
}

function normalizePublishedArticle(value: unknown): BlogPost | null {
  const record = asRecord(value);
  if (typeof record.id !== 'string' || typeof record.slug !== 'string') return null;
  const categoryText = localizedText(record.category);
  const categorySlug = categoryText.en.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const publishedDate = asText(record.publishedAt, asText(record.updatedAt));
  const readMinutes = typeof record.readMinutes === 'number' ? record.readMinutes : 3;
  const status = ['draft', 'pending_review', 'changes_requested', 'delete_requested', 'published']
    .includes(asText(record.status))
    ? record.status as BlogPost['status']
    : 'draft';
  return {
    id: record.id,
    slug: record.slug,
    title: localizedText(record.title),
    excerpt: localizedText(record.excerpt),
    content: localizedText(record.content),
    categoryId: asText(record.categoryId, categorySlug),
    category: categoryText,
    publishedDate: localizedText(record.publishedDate, publishedDate),
    readTime: localizedText(record.readTime, `${readMinutes} min read`),
    image: asText(record.image, asText(record.coverUrl)),
    author: localizedText(record.author),
    ...(typeof record.reviewNote === 'string' || record.reviewNote === null
      ? { reviewNote: record.reviewNote }
      : {}),
    ...(Array.isArray(record.recommendedBookSlugs)
      ? { recommendedBookSlugs: record.recommendedBookSlugs.filter((slug): slug is string => typeof slug === 'string') }
      : {}),
    status,
  };
}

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
  }, []);

  const refreshPublishedCms = useCallback(async () => {
    const fetchPayload = async (path: string): Promise<unknown | null> => {
      try {
        const res = await fetch(apiUrl(path), { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`CMS API ${path} failed with status ${res.status}.`);
        }
        return await res.json();
      } catch (error) {
        console.error('Unable to load published CMS data.', error);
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
        : (booksPayload as { books?: unknown[] } | null)?.books;
      const series = Array.isArray(seriesPayload)
        ? seriesPayload
        : (seriesPayload as { series?: unknown[] } | null)?.series;
      const articles = Array.isArray(articlesPayload)
        ? articlesPayload
        : (articlesPayload as { articles?: unknown[] } | null)?.articles;
      const normalizedBooks = Array.isArray(books)
        ? books.map(normalizePublishedBook).filter((book): book is Book => book !== null)
        : [];
      const normalizedSeries = Array.isArray(series)
        ? series.map(normalizePublishedSeries).filter((item): item is Series => item !== null)
        : [];
      const normalizedArticles = Array.isArray(articles)
        ? articles.map(normalizePublishedArticle).filter((article): article is BlogPost => article !== null)
        : [];
      setPublishedBooks(normalizedBooks);
      setPublishedSeries(normalizedSeries);
      setPublishedArticles(normalizedArticles);
      const articleCategoryPayload = articlesPayload as
        | { articleCategories?: unknown[]; categories?: unknown[] }
        | null;
      const categories = articleCategoryPayload?.articleCategories ?? articleCategoryPayload?.categories;
      const normalizedCategories = Array.isArray(categories)
        ? categories.flatMap((category) => {
            const record = asRecord(category);
            if (typeof record.id !== 'string' || typeof record.slug !== 'string') return [];
            return [{
              id: record.id,
              slug: record.slug,
              name: localizedText(record.name),
            }];
          })
        : [];
      setArticleCategories(normalizedCategories.length > 0
        ? normalizedCategories
        : [...new Map(normalizedArticles.map((article) => [
            article.categoryId,
            {
              id: article.categoryId,
              slug: article.categoryId,
              name: article.category,
            },
          ])).values()]);

      const config =
        configPayload && typeof configPayload === 'object' && 'siteConfig' in configPayload
          ? (configPayload as { siteConfig?: SiteConfig }).siteConfig
          : (configPayload as SiteConfig | null);
      if (config && typeof config === 'object' && 'navigation' in config && 'theme' in config) {
        const normalized = normalizeSiteConfig(config);
        setSiteConfig(normalized);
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
