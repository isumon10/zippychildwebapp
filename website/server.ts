import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { ARTICLE_CATEGORIES, BLOG_POSTS, BOOKS, SERIES_LIST } from './src/data/mockData';
import type {
  ArticleCategory,
  BlogPost,
  Book,
  ContentWorkflowStatus,
  Series,
} from './src/types/book';
import {
  createDefaultSiteConfig,
  type CustomContentBlock,
  type DynamicCmsPage,
  type DynamicCmsSection,
  type FeatureCardBlock,
  type HeroBannerSlide,
  type OfflineStepBlock,
  type PolicySectionBlock,
  type SiteConfig,
  type SiteNavLink,
  type SitePageSectionsConfig,
  type SiteSocialLink,
  type SiteThemePalette,
  type SiteTypographyConfig,
} from './src/types/siteConfig';

interface BackendLocalizedText {
  en: string;
  bn: string;
}

interface BackendStoryTopic {
  id: string;
  slug: string;
  name: BackendLocalizedText | string;
  bookSlugs?: string[];
}

interface StoryTopicsPayload {
  allLabel: BackendLocalizedText | string;
  topics: BackendStoryTopic[];
}

interface BackendBenefitItem {
  id: string;
  order: string;
  title: BackendLocalizedText | string;
  description: BackendLocalizedText | string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  bgColor: string;
  darkBgColor: string;
}

interface IllustrationAssetSpec {
  recommendedWidth: number;
  recommendedHeight: number;
  aspectRatio: string;
  preferredFormats: string[];
}

interface ScreenTimeBenefitsPayload {
  headline: BackendLocalizedText | string;
  subtitle: BackendLocalizedText | string;
  assetSpec: IllustrationAssetSpec;
  benefits: BackendBenefitItem[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREEN_TIME_ASSET_SPEC: IllustrationAssetSpec = {
  recommendedWidth: 1200,
  recommendedHeight: 1000,
  aspectRatio: '6:5',
  preferredFormats: ['image/webp', 'image/png', 'image/jpeg'],
};

function sanitizeImageUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('..')) return null;

  if (trimmed.startsWith('/src/assets/')) {
    const srcCandidate = path.resolve(__dirname, trimmed.slice(1));
    const distCandidate = path.resolve(__dirname, 'dist', trimmed.slice(1));
    return fs.existsSync(srcCandidate) || fs.existsSync(distCandidate) ? trimmed : null;
  }
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/api/') ||
    trimmed === '/icon.svg' ||
    trimmed === '/apple-touch-icon.png' ||
    trimmed.startsWith('/pwa-')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    if (
      /^data:image\/(webp|png|jpeg|jpg|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
      trimmed.length <= 7_000_000
    ) {
      return trimmed;
    }
  }
  return null;
}

function resolveOptionalImageField(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && raw.trim() === '') {
    return '';
  }
  const sanitized = sanitizeImageUrl(raw);
  return sanitized !== null ? sanitized : fallback;
}

function sanitizeAudioUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('..')) return null;
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/api/media/audio/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizePdfUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('..')) return null;
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/api/media/pdf/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return null;
  }
  return null;
}

function validateIllustrationDimensions(widthInput: unknown, heightInput: unknown): {
  width: number;
  height: number;
  warning?: string;
} {
  const width =
    typeof widthInput === 'number' && Number.isFinite(widthInput) && widthInput > 0
      ? Math.round(widthInput)
      : SCREEN_TIME_ASSET_SPEC.recommendedWidth;
  const height =
    typeof heightInput === 'number' && Number.isFinite(heightInput) && heightInput > 0
      ? Math.round(heightInput)
      : SCREEN_TIME_ASSET_SPEC.recommendedHeight;

  const ratio = width / height;
  const isSixByFive = Math.abs(ratio - 1.2) <= 0.02;
  if (!isSixByFive || width !== 1200 || height !== 1000) {
    return {
      width,
      height,
      warning: `Recommended illustration dimensions are 1200x1000px (6:5 aspect ratio). Received ${width}x${height}px.`,
    };
  }
  return { width, height };
}

let storyTopicsStore: StoryTopicsPayload = {
  allLabel: {
    en: 'All Topics',
    bn: 'সব বিষয়',
  },
  topics: [
    { id: 'moral', slug: 'moral-stories', name: { en: 'Moral Stories', bn: 'নৈতিক গল্প' } },
    { id: 'islamic', slug: 'islamic-stories', name: { en: 'Islamic Stories', bn: 'ইসলামি গল্প' } },
    { id: 'animal', slug: 'animal-stories', name: { en: 'Animal Stories', bn: 'পশুপাখির গল্প' } },
    {
      id: 'adventure',
      slug: 'adventure-and-imagination',
      name: { en: 'Adventure & Imagination', bn: 'অভিযান ও কল্পনার গল্প' },
    },
    {
      id: 'everyday',
      slug: 'everyday-life-stories',
      name: { en: 'Everyday Life Stories', bn: 'দৈনন্দিন জীবনের গল্প' },
    },
  ],
};

let screenTimeBenefitsStore: ScreenTimeBenefitsPayload = {
  headline: {
    en: 'Make Screen Time Story Time',
    bn: 'স্ক্রিন টাইম হোক গল্পের সময়',
  },
  subtitle: {
    en: 'Turn time on a phone or tablet into moments of reading, exploring pictures, and talking together.',
    bn: 'মোবাইল বা ট্যাব হাতে থাকলেও, সময়টা কাটুক বাচ্চার সঙ্গে গল্প পড়ে, ছবি দেখে আর কথা বলে।',
  },
  assetSpec: SCREEN_TIME_ASSET_SPEC,
  benefits: [
    {
      id: 'read-together',
      order: '01',
      title: { en: 'Read Stories Together', bn: 'একসঙ্গে গল্প পড়ুন' },
      description: {
        en: 'Sit beside your child and explore the pictures. Talk about the characters, what is happening, and what your child notices in the story.',
        bn: 'বাচ্চার পাশে বসে ছবি দেখুন। গল্পের চরিত্র, ঘটনা বা ছবিতে কী দেখছে—এসব নিয়ে দুজন মিলে কথা বলুন।',
      },
      image: '/assets/screen-time/read-together.webp',
      imageWidth: 1200,
      imageHeight: 1000,
      bgColor: '#0D6E66',
      darkBgColor: '#0A554E',
    },
    {
      id: 'read-or-listen',
      order: '02',
      title: { en: 'Read or Listen Together', bn: 'গল্প পড়ুন, অথবা শুনুন' },
      description: {
        en: "Read the story aloud yourself, or turn on the book's audio and listen together.",
        bn: 'আপনি নিজে গল্প পড়ে শোনাতে পারেন। চাইলে বইয়ের অডিও চালু করে একসঙ্গে গল্প শুনতে পারেন।',
      },
      image: '/assets/screen-time/read-or-listen.webp',
      imageWidth: 1200,
      imageHeight: 1000,
      bgColor: '#B8360A',
      darkBgColor: '#962B07',
    },
    {
      id: 'talk-about-story',
      order: '03',
      title: { en: 'Talk About the Story', bn: 'বাচ্চার সঙ্গে গল্প নিয়ে কথা বলুন' },
      description: {
        en: 'Ask your child questions about the illustrations. Encourage them to understand, imagine, and tell the story in their own words.',
        bn: 'গল্পের ছবি দেখে বাচ্চাকে প্রশ্ন করুন। তার নিজের মতো করে গল্প বুঝতে, ভাবতে এবং বলতে উৎসাহ দিন।',
      },
      image: '/assets/screen-time/talk-about-story.webp',
      imageWidth: 1200,
      imageHeight: 1000,
      bgColor: '#1E40AF',
      darkBgColor: '#19358F',
    },
    {
      id: 'dark-mode',
      order: '04',
      title: { en: 'Use Dark Mode', bn: 'ডার্ক মোড ব্যবহার করুন' },
      description: {
        en: 'Turn on Dark Mode when reading at night. Switch the screen from a white background to a darker appearance.',
        bn: 'রাতে পড়ার সময় ডার্ক মোড চালু করুন। স্ক্রিনের সাদা ব্যাকগ্রাউন্ড বদলে গাঢ় রঙে পড়ুন।',
      },
      image: '/assets/screen-time/dark-mode.webp',
      imageWidth: 1200,
      imageHeight: 1000,
      bgColor: '#4C1D95',
      darkBgColor: '#3B1675',
    },
  ],
};

function sanitizeLabel(input: unknown): BackendLocalizedText | string | null {
  if (typeof input === 'string' && input.trim().length > 0) {
    return input.trim();
  }
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const en = typeof obj.en === 'string' ? obj.en.trim() : '';
    const bn = typeof obj.bn === 'string' ? obj.bn.trim() : '';
    if (en || bn) {
      return { en: en || bn, bn: bn || en };
    }
  }
  return null;
}

function sanitizeLocalizedPair(
  input: unknown,
  fallbackEn = '',
  fallbackBn = ''
): BackendLocalizedText {
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const en = typeof obj.en === 'string' ? obj.en.trim() : '';
    const bn = typeof obj.bn === 'string' ? obj.bn.trim() : '';
    return {
      en: en || bn || fallbackEn,
      bn: bn || en || fallbackBn,
    };
  }
  return { en: fallbackEn, bn: fallbackBn };
}

function sanitizeLocalizedPairAllowEmpty(
  input: unknown,
  fallbackEn = '',
  fallbackBn = ''
): BackendLocalizedText {
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const hasEn = typeof obj.en === 'string';
    const hasBn = typeof obj.bn === 'string';
    if (hasEn || hasBn) {
      return {
        en: hasEn ? (obj.en as string).trim() : '',
        bn: hasBn ? (obj.bn as string).trim() : '',
      };
    }
  }
  return { en: fallbackEn, bn: fallbackBn };
}

const DATA_DIR = path.resolve(__dirname, '.data');
const AUTH_UPLOADS_DIR = path.resolve(DATA_DIR, 'auth-uploads');
const BOOK_PAGES_UPLOADS_DIR = path.resolve(DATA_DIR, 'book-page-uploads');
const CMS_IMAGES_DIR = path.resolve(DATA_DIR, 'cms-images');
const CMS_AUDIO_DIR = path.resolve(DATA_DIR, 'cms-audio');
const CMS_PDFS_DIR = path.resolve(DATA_DIR, 'cms-pdfs');
const AUTH_CONFIG_FILE = path.resolve(DATA_DIR, 'auth-illustration.json');
const BOOK_PAGES_CONFIG_FILE = path.resolve(DATA_DIR, 'book-pages.json');
const ADMIN_TEAM_FILE = path.resolve(DATA_DIR, 'admin-team.json');
const CMS_STORE_FILE = path.resolve(DATA_DIR, 'cms-store.json');

const BOOK_PAGE_ASSET_SPEC = {
  recommendedWidth: 1500,
  recommendedHeight: 1014,
  aspectRatio: '1500:1014',
  maxSizeMb: 5,
  preferredFormats: ['image/webp', 'image/png', 'image/jpeg'],
};

interface BackendBookPageImage {
  pageNumber: number;
  image: string;
  updatedAt: string;
}

type BookPagesStoreMap = Record<string, { en: BackendBookPageImage[]; bn: BackendBookPageImage[] }>;

const DEFAULT_AUTH_ILLUSTRATION = '';
const AUTH_ASSET_SPEC = {
  recommendedWidth: 900,
  recommendedHeight: 1200,
  aspectRatio: '3:4',
  maxSizeMb: 5,
  preferredFormats: ['image/webp', 'image/png', 'image/jpeg'],
};

interface AuthIllustrationConfig {
  loginImage: string;
  signupImage: string;
  altText: BackendLocalizedText;
  updatedAt: string;
}

type BackendAdminRole =
  | 'super_admin'
  | 'book_manager'
  | 'series_manager'
  | 'article_manager'
  | 'site_manager'
  | 'order_manager'
  | 'inventory_manager';

type BackendAdminPermission =
  | 'overview:read'
  | 'review:manage'
  | 'books:read'
  | 'books:write'
  | 'books:publish'
  | 'media:write'
  | 'series:read'
  | 'series:write'
  | 'series:publish'
  | 'articles:read'
  | 'articles:write'
  | 'articles:publish'
  | 'site:read'
  | 'site:write'
  | 'site:publish'
  | 'commerce:configure'
  | 'rbac:manage';

const VALID_ADMIN_ROLES = new Set<BackendAdminRole>([
  'super_admin',
  'book_manager',
  'series_manager',
  'article_manager',
  'site_manager',
  'order_manager',
  'inventory_manager',
]);

const ROLE_PERMISSIONS_MAP: Record<BackendAdminRole, BackendAdminPermission[]> = {
  super_admin: [
    'overview:read',
    'review:manage',
    'books:read',
    'books:write',
    'books:publish',
    'media:write',
    'series:read',
    'series:write',
    'series:publish',
    'articles:read',
    'articles:write',
    'articles:publish',
    'site:read',
    'site:write',
    'site:publish',
    'commerce:configure',
    'rbac:manage',
  ],
  book_manager: ['books:read', 'books:write', 'media:write'],
  series_manager: ['series:read', 'series:write'],
  article_manager: ['articles:read', 'articles:write'],
  site_manager: ['site:read', 'site:write', 'media:write'],
  order_manager: ['books:read'],
  inventory_manager: ['books:read', 'commerce:configure'],
};

interface BackendAdminTeamMember {
  id: string;
  email: string;
  name: string;
  roles: BackendAdminRole[];
  isBootstrap?: boolean;
  addedAt: string;
  addedBy?: string;
}

interface CmsStoreState {
  books: Book[];
  series: Series[];
  articles: BlogPost[];
  articleCategories: ArticleCategory[];
  siteConfig: SiteConfig;
  siteConfigDraft: SiteConfig | null;
}

function sanitizeHexColor(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  return /^#[0-9a-f]{6}$/i.test(trimmed) || /^#[0-9a-f]{3}$/i.test(trimmed) ? trimmed : fallback;
}

function sanitizeNavHref(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('..')) return fallback;
  if (trimmed.startsWith('/')) return trimmed === '/catalog' ? '/books' : trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeExternalUrl(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  const candidate =
    !/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && /^[\w.-]+\.[a-z]{2,}/i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return candidate;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeSitePalette(
  raw: unknown,
  base: SiteThemePalette
): SiteThemePalette {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    primary: sanitizeHexColor(obj.primary, base.primary),
    primaryHover: sanitizeHexColor(obj.primaryHover, base.primaryHover),
    text: sanitizeHexColor(obj.text, base.text),
    pageBg: sanitizeHexColor(obj.pageBg, base.pageBg),
    sectionBg: sanitizeHexColor(obj.sectionBg, base.sectionBg),
    cardBg: sanitizeHexColor(obj.cardBg, base.cardBg),
    buttonBg: sanitizeHexColor(obj.buttonBg, base.buttonBg),
    buttonText: sanitizeHexColor(obj.buttonText, base.buttonText),
    secondaryButtonBg: sanitizeHexColor(obj.secondaryButtonBg, base.secondaryButtonBg),
    secondaryButtonText: sanitizeHexColor(obj.secondaryButtonText, base.secondaryButtonText),
    accentTeal: sanitizeHexColor(obj.accentTeal, base.accentTeal),
    footerBg: sanitizeHexColor(obj.footerBg, base.footerBg),
  };
}

const VALID_BN_FONTS = new Set([
  'Anek Bangla',
  'Hind Siliguri',
  'Noto Sans Bengali',
  'Baloo Da 2',
]);
const VALID_EN_DISPLAY_FONTS = new Set([
  'Quicksand',
  'Fredoka',
  'Nunito',
  'Poppins',
  'Inter',
]);
const VALID_EN_BODY_FONTS = new Set(['Nunito', 'Quicksand', 'Poppins', 'Inter']);

function clampScale(val: unknown, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1.35, Math.max(0.8, Math.round(num * 100) / 100));
}

function sanitizeTypography(raw: unknown, base: SiteTypographyConfig): SiteTypographyConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawDisplayFont = String(obj.enDisplayFont || '');
  const rawBodyFont = String(obj.enBodyFont || '');
  return {
    bnFont: VALID_BN_FONTS.has(String(obj.bnFont))
      ? (String(obj.bnFont) as SiteTypographyConfig['bnFont'])
      : base.bnFont,
    enDisplayFont: rawDisplayFont === 'Fredoka'
      ? 'Quicksand'
      : VALID_EN_DISPLAY_FONTS.has(rawDisplayFont)
        ? (rawDisplayFont as SiteTypographyConfig['enDisplayFont'])
        : base.enDisplayFont,
    enBodyFont: rawBodyFont === 'Inter'
      ? 'Nunito'
      : VALID_EN_BODY_FONTS.has(rawBodyFont)
        ? (rawBodyFont as SiteTypographyConfig['enBodyFont'])
        : base.enBodyFont,
    headingWeight:
      obj.headingWeight === '600' || obj.headingWeight === '700' || obj.headingWeight === '800'
        ? obj.headingWeight
        : base.headingWeight,
    headingStyle: obj.headingStyle === 'italic' ? 'italic' : 'normal',
    headingTransform: obj.headingTransform === 'uppercase' ? 'uppercase' : 'none',
    headingScale: clampScale(obj.headingScale, base.headingScale),
    subtitleWeight:
      obj.subtitleWeight === '400' ||
      obj.subtitleWeight === '500' ||
      obj.subtitleWeight === '600' ||
      obj.subtitleWeight === '700'
        ? obj.subtitleWeight
        : base.subtitleWeight,
    subtitleStyle: obj.subtitleStyle === 'italic' ? 'italic' : 'normal',
    subtitleScale: clampScale(obj.subtitleScale, base.subtitleScale),
    bodyWeight:
      obj.bodyWeight === '400' || obj.bodyWeight === '600'
        ? obj.bodyWeight
        : obj.bodyWeight === '500'
          ? '400'
          : base.bodyWeight,
    bodyStyle: obj.bodyStyle === 'italic' ? 'italic' : 'normal',
    bodyScale: clampScale(obj.bodyScale, base.bodyScale),
  };
}

function sanitizeNavLinkArray(raw: unknown, fallback: SiteNavLink[]): SiteNavLink[] {
  if (!Array.isArray(raw)) return fallback;
  const result: SiteNavLink[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const label = sanitizeLocalizedPair(obj.label);
    if (!label.en && !label.bn) return;
    const iconKey =
      obj.iconKey === 'home' ||
      obj.iconKey === 'books' ||
      obj.iconKey === 'series' ||
      obj.iconKey === 'blog' ||
      obj.iconKey === 'link'
        ? obj.iconKey
        : 'link';
    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `nav-${Date.now()}-${idx}`,
      href: sanitizeNavHref(obj.href, '/'),
      label,
      iconKey,
      ...(typeof obj.visible === 'boolean' ? { visible: obj.visible } : {}),
      ...(typeof obj.openInNewTab === 'boolean'
        ? { openInNewTab: obj.openInNewTab }
        : {}),
    });
  });
  return result;
}

function sanitizeFooterColumns(
  raw: unknown,
  fallback: SiteConfig['navigation']['footerColumns'],
): SiteConfig['navigation']['footerColumns'] {
  if (!Array.isArray(raw)) return fallback;
  const columns = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, index) => {
      const links = Array.isArray(item.links)
        ? item.links
            .filter((link): link is Record<string, unknown> => Boolean(link && typeof link === 'object'))
            .map((link, linkIndex) => ({
              id:
                typeof link.id === 'string' && link.id.trim()
                  ? link.id.trim()
                  : `footer-${index}-${linkIndex}`,
              href: sanitizeNavHref(link.href, '/'),
              label: sanitizeLocalizedPair(link.label),
              ...(typeof link.visible === 'boolean' ? { visible: link.visible } : {}),
              ...(typeof link.openInNewTab === 'boolean'
                ? { openInNewTab: link.openInNewTab }
                : {}),
            }))
            .filter((link) => Boolean(link.label.en || link.label.bn))
        : [];
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `footer-column-${index}`,
        heading: sanitizeLocalizedPair(item.heading),
        links,
      };
    })
    .filter((column) => Boolean(column.heading.en || column.heading.bn));
  return columns.length > 0 ? columns : fallback;
}

function sanitizeSiteConfig(raw: unknown, baseInput?: SiteConfig): SiteConfig {
  const defaults = createDefaultSiteConfig();
  const base = baseInput || defaults;
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const brandingRaw =
    obj.branding && typeof obj.branding === 'object'
      ? (obj.branding as Record<string, unknown>)
      : {};
  const navRaw =
    obj.navigation && typeof obj.navigation === 'object'
      ? (obj.navigation as Record<string, unknown>)
      : {};
  const socialRaw =
    obj.social && typeof obj.social === 'object'
      ? (obj.social as Record<string, unknown>)
      : {};
  const themeRaw =
    obj.theme && typeof obj.theme === 'object'
      ? (obj.theme as Record<string, unknown>)
      : {};
  const copyRaw =
    obj.copy && typeof obj.copy === 'object'
      ? (obj.copy as Record<string, unknown>)
      : {};
  const heroCopyRaw =
    copyRaw.hero && typeof copyRaw.hero === 'object'
      ? (copyRaw.hero as Record<string, unknown>)
      : {};
  const secCopyRaw =
    copyRaw.sections && typeof copyRaw.sections === 'object'
      ? (copyRaw.sections as Record<string, unknown>)
      : {};
  const footerCopyRaw =
    copyRaw.footer && typeof copyRaw.footer === 'object'
      ? (copyRaw.footer as Record<string, unknown>)
      : {};
  const pagesCopyRaw =
    copyRaw.pages && typeof copyRaw.pages === 'object'
      ? (copyRaw.pages as Record<string, unknown>)
      : {};

  const ytRaw =
    socialRaw.youtube && typeof socialRaw.youtube === 'object'
      ? (socialRaw.youtube as Record<string, unknown>)
      : {};
  const fbRaw =
    socialRaw.facebook && typeof socialRaw.facebook === 'object'
      ? (socialRaw.facebook as Record<string, unknown>)
      : {};

  const extraLinks: SiteSocialLink[] = Array.isArray(socialRaw.extraLinks)
    ? socialRaw.extraLinks
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `soc-${Date.now()}-${idx}`,
          label: sanitizeLocalizedPair(item.label, 'Social Link', 'সোশ্যাল লিংক'),
          url: sanitizeExternalUrl(item.url, 'https://'),
          enabled: item.enabled !== false,
        }))
        .filter((item) => Boolean(item.url))
    : base.social.extraLinks;

  const emailStr =
    typeof socialRaw.officialEmail === 'string' && socialRaw.officialEmail.includes('@')
      ? socialRaw.officialEmail.trim()
      : base.social.officialEmail;
  const footerExploreHeading = sanitizeLocalizedPair(
    navRaw.footerExploreHeading,
    base.navigation.footerExploreHeading.en,
    base.navigation.footerExploreHeading.bn,
  );
  const footerExploreLinks = sanitizeNavLinkArray(
    navRaw.footerExploreLinks,
    base.navigation.footerExploreLinks,
  );
  const footerInfoHeading = sanitizeLocalizedPair(
    navRaw.footerInfoHeading,
    base.navigation.footerInfoHeading.en,
    base.navigation.footerInfoHeading.bn,
  );
  const footerInfoLinks = sanitizeNavLinkArray(
    navRaw.footerInfoLinks,
    base.navigation.footerInfoLinks,
  );
  const legacyFooterColumns = [
    {
      id: 'col-explore',
      heading: footerExploreHeading,
      links: footerExploreLinks.length > 0
        ? footerExploreLinks
        : base.navigation.footerExploreLinks,
    },
    {
      id: 'col-information',
      heading: footerInfoHeading,
      links: footerInfoLinks.length > 0
        ? footerInfoLinks
        : base.navigation.footerInfoLinks,
    },
  ];
  const configuredFooterColumns = sanitizeFooterColumns(navRaw.footerColumns, []);
  const normalizedFooterColumns =
    configuredFooterColumns.length > 0
      ? configuredFooterColumns
      : [
          {
            id: 'col-explore',
            heading: footerExploreHeading,
            links: footerExploreLinks,
          },
          {
            id: 'col-information',
            heading: footerInfoHeading,
            links: footerInfoLinks,
          },
        ];
  const effectiveFooterExploreHeading =
    normalizedFooterColumns[0]?.heading ?? footerExploreHeading;
  const effectiveFooterInfoHeading =
    normalizedFooterColumns[1]?.heading ?? footerInfoHeading;
  const effectiveFooterExploreLinks =
    normalizedFooterColumns[0]?.links ?? footerExploreLinks;
  const effectiveFooterInfoLinks =
    normalizedFooterColumns[1]?.links ?? footerInfoLinks;

  return {
    id: 'site-config',
    status:
      obj.status === 'draft' ||
      obj.status === 'pending_review' ||
      obj.status === 'changes_requested' ||
      obj.status === 'published'
        ? obj.status
        : base.status || 'published',
    reviewNote: typeof obj.reviewNote === 'string' ? obj.reviewNote : base.reviewNote ?? null,
    createdByEmail:
      typeof obj.createdByEmail === 'string' ? obj.createdByEmail : base.createdByEmail,
    createdByName:
      typeof obj.createdByName === 'string' ? obj.createdByName : base.createdByName,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : base.updatedAt,
    branding: {
      siteName: sanitizeLocalizedPair(
        brandingRaw.siteName,
        base.branding.siteName.en,
        base.branding.siteName.bn
      ),
      browserTitle: sanitizeLocalizedPairAllowEmpty(
        brandingRaw.browserTitle,
        base.branding.browserTitle?.en || '',
        base.branding.browserTitle?.bn || ''
      ),
      faviconUrl: resolveOptionalImageField(
        brandingRaw.faviconUrl,
        base.branding.faviconUrl !== undefined ? base.branding.faviconUrl : '/icon.svg'
      ),
      logoUrl: resolveOptionalImageField(brandingRaw.logoUrl, base.branding.logoUrl),
      footerLogoUrl: resolveOptionalImageField(brandingRaw.footerLogoUrl, base.branding.footerLogoUrl),
      heroBannerUrl: resolveOptionalImageField(brandingRaw.heroBannerUrl, base.branding.heroBannerUrl),
      footerBannerUrl: resolveOptionalImageField(brandingRaw.footerBannerUrl, base.branding.footerBannerUrl),
      authLoginImage: resolveOptionalImageField(
        brandingRaw.authLoginImage,
        base.branding.authLoginImage !== undefined ? base.branding.authLoginImage : DEFAULT_AUTH_ILLUSTRATION
      ),
      authSignupImage: resolveOptionalImageField(
        brandingRaw.authSignupImage,
        base.branding.authSignupImage !== undefined ? base.branding.authSignupImage : DEFAULT_AUTH_ILLUSTRATION
      ),
      authAltText: sanitizeLocalizedPair(
        brandingRaw.authAltText,
        base.branding.authAltText?.en || 'Zippy holding an open picture book and welcoming you',
        base.branding.authAltText?.bn || 'হাতে গল্পের বই নিয়ে জিপ্পি আপনাকে স্বাগত জানাচ্ছে'
      ),
    },
    navigation: {
      headerLinks: sanitizeNavLinkArray(navRaw.headerLinks, base.navigation.headerLinks),
      footerExploreHeading: effectiveFooterExploreHeading,
      footerExploreLinks: effectiveFooterExploreLinks,
      footerInfoHeading: effectiveFooterInfoHeading,
      footerInfoLinks: effectiveFooterInfoLinks,
      footerColumns: normalizedFooterColumns,
    },
    social: {
      communityHeading: sanitizeLocalizedPair(
        socialRaw.communityHeading,
        base.social.communityHeading.en,
        base.social.communityHeading.bn
      ),
      officialEmail: emailStr,
      youtube: {
        label: sanitizeLocalizedPair(
          ytRaw.label,
          base.social.youtube.label.en,
          base.social.youtube.label.bn
        ),
        url: sanitizeExternalUrl(ytRaw.url, base.social.youtube.url),
        enabled: ytRaw.enabled !== false,
      },
      facebook: {
        label: sanitizeLocalizedPair(
          fbRaw.label,
          base.social.facebook.label.en,
          base.social.facebook.label.bn
        ),
        url: sanitizeExternalUrl(fbRaw.url, base.social.facebook.url),
        enabled: fbRaw.enabled !== false,
      },
      extraLinks,
    },
    theme: {
      light: sanitizeSitePalette(themeRaw.light, base.theme.light),
      dark: sanitizeSitePalette(themeRaw.dark, base.theme.dark),
      typography: sanitizeTypography(themeRaw.typography, base.theme.typography),
    },
    copy: {
      hero: {
        eyebrow: sanitizeLocalizedPair(heroCopyRaw.eyebrow, base.copy.hero.eyebrow.en, base.copy.hero.eyebrow.bn),
        title: sanitizeLocalizedPair(heroCopyRaw.title, base.copy.hero.title.en, base.copy.hero.title.bn),
        subtitle: sanitizeLocalizedPair(heroCopyRaw.subtitle, base.copy.hero.subtitle.en, base.copy.hero.subtitle.bn),
        primaryCta: sanitizeLocalizedPair(heroCopyRaw.primaryCta, base.copy.hero.primaryCta.en, base.copy.hero.primaryCta.bn),
        secondaryCta: sanitizeLocalizedPair(heroCopyRaw.secondaryCta, base.copy.hero.secondaryCta.en, base.copy.hero.secondaryCta.bn),
        badgeIllustrated: sanitizeLocalizedPair(heroCopyRaw.badgeIllustrated, base.copy.hero.badgeIllustrated.en, base.copy.hero.badgeIllustrated.bn),
        badgeSound: sanitizeLocalizedPair(heroCopyRaw.badgeSound, base.copy.hero.badgeSound.en, base.copy.hero.badgeSound.bn),
        badgeBedtime: sanitizeLocalizedPair(heroCopyRaw.badgeBedtime, base.copy.hero.badgeBedtime.en, base.copy.hero.badgeBedtime.bn),
      },
      sections: {
        featureTitle: sanitizeLocalizedPair(secCopyRaw.featureTitle, base.copy.sections.featureTitle.en, base.copy.sections.featureTitle.bn),
        featureSubtitle: sanitizeLocalizedPair(secCopyRaw.featureSubtitle, base.copy.sections.featureSubtitle.en, base.copy.sections.featureSubtitle.bn),
        offlineEyebrow: sanitizeLocalizedPair(secCopyRaw.offlineEyebrow, base.copy.sections.offlineEyebrow.en, base.copy.sections.offlineEyebrow.bn),
        offlineTitle: sanitizeLocalizedPair(secCopyRaw.offlineTitle, base.copy.sections.offlineTitle.en, base.copy.sections.offlineTitle.bn),
        offlineSubtitle: sanitizeLocalizedPair(secCopyRaw.offlineSubtitle, base.copy.sections.offlineSubtitle.en, base.copy.sections.offlineSubtitle.bn),
        latestTitle: sanitizeLocalizedPair(secCopyRaw.latestTitle, base.copy.sections.latestTitle.en, base.copy.sections.latestTitle.bn),
        latestSubtitle: sanitizeLocalizedPair(secCopyRaw.latestSubtitle, base.copy.sections.latestSubtitle.en, base.copy.sections.latestSubtitle.bn),
        seriesTitle: sanitizeLocalizedPair(secCopyRaw.seriesTitle, base.copy.sections.seriesTitle.en, base.copy.sections.seriesTitle.bn),
        seriesSubtitle: sanitizeLocalizedPair(secCopyRaw.seriesSubtitle, base.copy.sections.seriesSubtitle.en, base.copy.sections.seriesSubtitle.bn),
        topicsTitle: sanitizeLocalizedPair(secCopyRaw.topicsTitle, base.copy.sections.topicsTitle.en, base.copy.sections.topicsTitle.bn),
        topicsSubtitle: sanitizeLocalizedPair(secCopyRaw.topicsSubtitle, base.copy.sections.topicsSubtitle.en, base.copy.sections.topicsSubtitle.bn),
        blogTitle: sanitizeLocalizedPair(secCopyRaw.blogTitle, base.copy.sections.blogTitle.en, base.copy.sections.blogTitle.bn),
        blogSubtitle: sanitizeLocalizedPair(secCopyRaw.blogSubtitle, base.copy.sections.blogSubtitle.en, base.copy.sections.blogSubtitle.bn),
      },
      footer: {
        tagline: sanitizeLocalizedPair(footerCopyRaw.tagline, base.copy.footer.tagline.en, base.copy.footer.tagline.bn),
        ctaStorybooks: sanitizeLocalizedPair(footerCopyRaw.ctaStorybooks, base.copy.footer.ctaStorybooks.en, base.copy.footer.ctaStorybooks.bn),
        ctaArticles: sanitizeLocalizedPair(footerCopyRaw.ctaArticles, base.copy.footer.ctaArticles.en, base.copy.footer.ctaArticles.bn),
        copyright: sanitizeLocalizedPair(footerCopyRaw.copyright, base.copy.footer.copyright.en, base.copy.footer.copyright.bn),
      },
      pages: {
        aboutEyebrow: sanitizeLocalizedPair(pagesCopyRaw.aboutEyebrow, base.copy.pages.aboutEyebrow.en, base.copy.pages.aboutEyebrow.bn),
        aboutTitle: sanitizeLocalizedPair(pagesCopyRaw.aboutTitle, base.copy.pages.aboutTitle.en, base.copy.pages.aboutTitle.bn),
        aboutP1: sanitizeLocalizedPair(pagesCopyRaw.aboutP1, base.copy.pages.aboutP1.en, base.copy.pages.aboutP1.bn),
        aboutP2: sanitizeLocalizedPair(pagesCopyRaw.aboutP2, base.copy.pages.aboutP2.en, base.copy.pages.aboutP2.bn),
        contactTitle: sanitizeLocalizedPair(pagesCopyRaw.contactTitle, base.copy.pages.contactTitle.en, base.copy.pages.contactTitle.bn),
        contactSubtitle: sanitizeLocalizedPair(pagesCopyRaw.contactSubtitle, base.copy.pages.contactSubtitle.en, base.copy.pages.contactSubtitle.bn),
        privacyTitle: sanitizeLocalizedPair(pagesCopyRaw.privacyTitle, base.copy.pages.privacyTitle.en, base.copy.pages.privacyTitle.bn),
        termsTitle: sanitizeLocalizedPair(pagesCopyRaw.termsTitle, base.copy.pages.termsTitle.en, base.copy.pages.termsTitle.bn),
      },
    },
    heroSlides: sanitizeHeroSlides(obj.heroSlides, base),
    pageSections: sanitizePageSections(obj.pageSections, base),
    dynamicPages: sanitizeDynamicPages(obj.dynamicPages, base.dynamicPages),
  };
}

function sanitizeDynamicPages(
  raw: unknown,
  fallback: Record<string, DynamicCmsPage> = {}
): Record<string, DynamicCmsPage> {
  if (!raw || typeof raw !== 'object') return fallback;
  const rawMap = raw as Record<string, unknown>;
  const result: Record<string, DynamicCmsPage> = {};

  Object.entries(rawMap).forEach(([key, val]) => {
    if (!val || typeof val !== 'object') return;
    const item = val as Record<string, unknown>;
    const rawSlug = typeof item.slug === 'string' && item.slug.trim() ? item.slug.trim() : key;
    const cleanSlug = rawSlug.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleanSlug) return;
    const basePage = fallback?.[cleanSlug];

    const sections: DynamicCmsSection[] = Array.isArray(item.sections)
      ? item.sections
          .filter((sec): sec is Record<string, unknown> => Boolean(sec && typeof sec === 'object'))
          .map((sec, idx) => {
            const type: DynamicCmsSection['type'] =
              sec.type === 'paragraph' ||
              sec.type === 'bullet_list' ||
              sec.type === 'faq_qa' ||
              sec.type === 'callout' ||
              sec.type === 'heading'
                ? sec.type
                : 'paragraph';
            return {
              id: typeof sec.id === 'string' && sec.id.trim() ? sec.id.trim() : `sec-${Date.now()}-${idx}`,
              type,
              ...(sec.heading ? { heading: sanitizeLocalizedPairAllowEmpty(sec.heading) } : {}),
              ...(sec.body ? { body: sanitizeLocalizedPairAllowEmpty(sec.body) } : {}),
              ...(Array.isArray(sec.items)
                ? { items: sec.items.map((it) => sanitizeLocalizedPairAllowEmpty(it)) }
                : {}),
            };
          })
      : basePage?.sections || [];

    result[cleanSlug] = {
      slug: cleanSlug,
      title: sanitizeLocalizedPair(item.title, basePage?.title.en || cleanSlug, basePage?.title.bn || cleanSlug),
      subtitle: sanitizeLocalizedPairAllowEmpty(
        item.subtitle,
        basePage?.subtitle?.en || '',
        basePage?.subtitle?.bn || ''
      ),
      fullContent: sanitizeLocalizedPairAllowEmpty(
        item.fullContent,
        basePage?.fullContent?.en || '',
        basePage?.fullContent?.bn || ''
      ),
      lastUpdated:
        typeof item.lastUpdated === 'string'
          ? item.lastUpdated.trim()
          : basePage?.lastUpdated || '',
      sections,
      ...(item.isCustom === true ? { isCustom: true } : {}),
    };
  });

  return result;
}

function asObj(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
}

function sanitizeCustomBlocks(raw: unknown, fallback: CustomContentBlock[]): CustomContentBlock[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `blk-${Date.now()}-${idx}`,
      heading: sanitizeLocalizedPair(item.heading, 'Section Heading', 'সেকশন শিরোনাম'),
      body: sanitizeLocalizedPair(item.body, '', ''),
      badge: item.badge ? sanitizeLocalizedPair(item.badge, '', '') : undefined,
      ctaLabel: item.ctaLabel ? sanitizeLocalizedPair(item.ctaLabel, '', '') : undefined,
      ctaHref: typeof item.ctaHref === 'string' && item.ctaHref.trim()
        ? sanitizeNavHref(item.ctaHref, '/books')
        : undefined,
    }));
}

function sanitizeFeatureCards(raw: unknown, fallback: FeatureCardBlock[]): FeatureCardBlock[] {
  if (!Array.isArray(raw)) return fallback;
  const parsed = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const action: FeatureCardBlock['action'] =
        item.action === 'books' ||
        item.action === 'reader' ||
        item.action === 'bedtime' ||
        item.action === 'link'
          ? item.action
          : 'link';
      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `feat-${Date.now()}-${idx}`,
        title: sanitizeLocalizedPair(item.title, 'Feature Title', 'বৈশিষ্ট্য শিরোনাম'),
        description: sanitizeLocalizedPair(item.description, '', ''),
        buttonLabel: sanitizeLocalizedPair(item.buttonLabel, 'Explore', 'দেখুন'),
        action,
        href: sanitizeNavHref(item.href, '/books'),
      };
    });
  return parsed;
}

function sanitizeOfflineSteps(raw: unknown, fallback: OfflineStepBlock[]): OfflineStepBlock[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `step-${Date.now()}-${idx}`,
      title: sanitizeLocalizedPair(item.title, 'Step', 'ধাপ'),
      description: sanitizeLocalizedPair(item.description, '', ''),
    }));
}

function sanitizePolicySections(raw: unknown, fallback: PolicySectionBlock[]): PolicySectionBlock[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `pol-${Date.now()}-${idx}`,
      heading: sanitizeLocalizedPair(item.heading, 'Section Heading', 'শিরোনাম'),
      paragraphs: Array.isArray(item.paragraphs)
        ? item.paragraphs.map((p) => sanitizeLocalizedPair(p, '', ''))
        : [],
    }));
}

function sanitizeHeroSlides(raw: unknown, base: SiteConfig): HeroBannerSlide[] {
  const defaultSlide: HeroBannerSlide = base.heroSlides?.[0] || {
    id: 'hero-slide-1',
    visible: true,
    imageUrl: base.branding.heroBannerUrl,
    alt: {
      en: 'Zippy reading a storybook outdoors in a sunny meadow',
      bn: 'রোদঝলমল মাঠে বসে গল্পের বই পড়ছে জিপি',
    },
    subtitle: base.copy.hero.eyebrow,
    heading: base.copy.hero.title,
    paragraph: base.copy.hero.subtitle,
    primaryCtaText: base.copy.hero.primaryCta,
    primaryCtaHref: '/books',
    secondaryCtaText: base.copy.hero.secondaryCta,
    secondaryCtaHref: '/blog',
  };
  if (!Array.isArray(raw) || raw.length === 0) {
    return [defaultSlide];
  }
  const result = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `hero-slide-${Date.now()}-${idx}`,
      visible: item.visible !== false,
      imageUrl: resolveOptionalImageField(item.imageUrl, defaultSlide.imageUrl),
      alt: sanitizeLocalizedPair(item.alt, defaultSlide.alt.en, defaultSlide.alt.bn),
      subtitle: sanitizeLocalizedPair(item.subtitle, defaultSlide.subtitle.en, defaultSlide.subtitle.bn),
      heading: sanitizeLocalizedPair(item.heading, defaultSlide.heading.en, defaultSlide.heading.bn),
      paragraph: sanitizeLocalizedPair(item.paragraph, defaultSlide.paragraph.en, defaultSlide.paragraph.bn),
      primaryCtaText: sanitizeLocalizedPair(
        item.primaryCtaText,
        defaultSlide.primaryCtaText.en,
        defaultSlide.primaryCtaText.bn
      ),
      primaryCtaHref: sanitizeNavHref(item.primaryCtaHref, '/books'),
      secondaryCtaText: sanitizeLocalizedPair(
        item.secondaryCtaText,
        defaultSlide.secondaryCtaText.en,
        defaultSlide.secondaryCtaText.bn
      ),
      secondaryCtaHref: sanitizeNavHref(item.secondaryCtaHref, '/blog'),
    }));
  return result.length > 0 ? result : [defaultSlide];
}

function sanitizePageSections(raw: unknown, base: SiteConfig): SitePageSectionsConfig {
  const defaults = createDefaultSiteConfig().pageSections;
  const b = base.pageSections || defaults;
  const o = asObj(raw);

  const lRaw = asObj(o.landing);
  const lHero = asObj(lRaw.hero);
  const lCont = asObj(lRaw.continueReading);
  const lPromo = asObj(lRaw.myShelfPromo);
  const lFeat = asObj(lRaw.features);
  const lOff = asObj(lRaw.offline);
  const lLat = asObj(lRaw.latestBooks);
  const lSer = asObj(lRaw.seriesShowcase);
  const lTop = asObj(lRaw.storyTopics);
  const lScr = asObj(lRaw.screenTime);
  const lBlg = asObj(lRaw.blogTeaser);
  const lFoot = asObj(lRaw.footer);

  const catRaw = asObj(o.catalog);
  const catHdr = asObj(catRaw.header);
  const catGrd = asObj(catRaw.grid);

  const serRaw = asObj(o.series);
  const serHdr = asObj(serRaw.header);
  const serLst = asObj(serRaw.list);

  const bdRaw = asObj(o.bookDetail);
  const bdHdr = asObj(bdRaw.header);
  const bdAct = asObj(bdRaw.actions);
  const bdRel = asObj(bdRaw.related);

  const blgRaw = asObj(o.blog);
  const blgHdr = asObj(blgRaw.header);
  const blgDet = asObj(blgRaw.detail);

  const spRaw = asObj(o.shelfProfile);
  const spShelf = asObj(spRaw.myShelf);
  const spProf = asObj(spRaw.profile);

  const stRaw = asObj(o.staticPages);
  const stAbout = asObj(stRaw.about);
  const stCont = asObj(stRaw.contact);
  const stPriv = asObj(stRaw.privacy);
  const stTerm = asObj(stRaw.terms);

  return {
    landing: {
      hero: {
        visible: lHero.visible !== false,
        badgeIllustrated: sanitizeLocalizedPair(lHero.badgeIllustrated, b.landing.hero.badgeIllustrated.en, b.landing.hero.badgeIllustrated.bn),
        badgeSound: sanitizeLocalizedPair(lHero.badgeSound, b.landing.hero.badgeSound.en, b.landing.hero.badgeSound.bn),
        badgeBedtime: sanitizeLocalizedPair(lHero.badgeBedtime, b.landing.hero.badgeBedtime.en, b.landing.hero.badgeBedtime.bn),
      },
      continueReading: {
        visible: lCont.visible !== false,
        cheerfulGreeting: sanitizeLocalizedPair(lCont.cheerfulGreeting, b.landing.continueReading.cheerfulGreeting.en, b.landing.continueReading.cheerfulGreeting.bn),
        title: sanitizeLocalizedPair(lCont.title, b.landing.continueReading.title.en, b.landing.continueReading.title.bn),
        subtitle: sanitizeLocalizedPair(lCont.subtitle, b.landing.continueReading.subtitle.en, b.landing.continueReading.subtitle.bn),
        resumeBtn: sanitizeLocalizedPair(lCont.resumeBtn, b.landing.continueReading.resumeBtn.en, b.landing.continueReading.resumeBtn.bn),
      },
      myShelfPromo: {
        visible: lPromo.visible === true,
        eyebrow: sanitizeLocalizedPair(lPromo.eyebrow, b.landing.myShelfPromo.eyebrow.en, b.landing.myShelfPromo.eyebrow.bn),
        title: sanitizeLocalizedPair(lPromo.title, b.landing.myShelfPromo.title.en, b.landing.myShelfPromo.title.bn),
        subtitle: sanitizeLocalizedPair(lPromo.subtitle, b.landing.myShelfPromo.subtitle.en, b.landing.myShelfPromo.subtitle.bn),
        primaryCta: sanitizeLocalizedPair(lPromo.primaryCta, b.landing.myShelfPromo.primaryCta.en, b.landing.myShelfPromo.primaryCta.bn),
        secondaryCta: sanitizeLocalizedPair(lPromo.secondaryCta, b.landing.myShelfPromo.secondaryCta.en, b.landing.myShelfPromo.secondaryCta.bn),
      },
      features: {
        visible: lFeat.visible !== false,
        title: sanitizeLocalizedPair(lFeat.title, b.landing.features.title.en, b.landing.features.title.bn),
        subtitle: sanitizeLocalizedPair(lFeat.subtitle, b.landing.features.subtitle.en, b.landing.features.subtitle.bn),
        viewAllBtn: sanitizeLocalizedPair(lFeat.viewAllBtn, b.landing.features.viewAllBtn.en, b.landing.features.viewAllBtn.bn),
        cards: sanitizeFeatureCards(lFeat.cards, b.landing.features.cards),
      },
      offline: {
        visible: lOff.visible !== false,
        eyebrow: sanitizeLocalizedPair(lOff.eyebrow, b.landing.offline.eyebrow.en, b.landing.offline.eyebrow.bn),
        title: sanitizeLocalizedPair(lOff.title, b.landing.offline.title.en, b.landing.offline.title.bn),
        subtitle: sanitizeLocalizedPair(lOff.subtitle, b.landing.offline.subtitle.en, b.landing.offline.subtitle.bn),
        steps: sanitizeOfflineSteps(lOff.steps, b.landing.offline.steps),
      },
      latestBooks: {
        visible: lLat.visible !== false,
        title: sanitizeLocalizedPair(lLat.title, b.landing.latestBooks.title.en, b.landing.latestBooks.title.bn),
        subtitle: sanitizeLocalizedPair(lLat.subtitle, b.landing.latestBooks.subtitle.en, b.landing.latestBooks.subtitle.bn),
        viewAllBtn: sanitizeLocalizedPair(lLat.viewAllBtn, b.landing.latestBooks.viewAllBtn.en, b.landing.latestBooks.viewAllBtn.bn),
        newBadge: sanitizeLocalizedPair(lLat.newBadge, b.landing.latestBooks.newBadge.en, b.landing.latestBooks.newBadge.bn),
        readStoryBtn: sanitizeLocalizedPair(lLat.readStoryBtn, b.landing.latestBooks.readStoryBtn.en, b.landing.latestBooks.readStoryBtn.bn),
      },
      seriesShowcase: {
        visible: lSer.visible !== false,
        title: sanitizeLocalizedPair(lSer.title, b.landing.seriesShowcase.title.en, b.landing.seriesShowcase.title.bn),
        subtitle: sanitizeLocalizedPair(lSer.subtitle, b.landing.seriesShowcase.subtitle.en, b.landing.seriesShowcase.subtitle.bn),
        exploreSeriesBtn: sanitizeLocalizedPair(lSer.exploreSeriesBtn, b.landing.seriesShowcase.exploreSeriesBtn.en, b.landing.seriesShowcase.exploreSeriesBtn.bn),
      },
      storyTopics: {
        visible: lTop.visible !== false,
        title: sanitizeLocalizedPair(lTop.title, b.landing.storyTopics.title.en, b.landing.storyTopics.title.bn),
        subtitle: sanitizeLocalizedPair(lTop.subtitle, b.landing.storyTopics.subtitle.en, b.landing.storyTopics.subtitle.bn),
        allTopicsBadge: sanitizeLocalizedPair(lTop.allTopicsBadge, b.landing.storyTopics.allTopicsBadge.en, b.landing.storyTopics.allTopicsBadge.bn),
        categoryCtaBtn: sanitizeLocalizedPair(lTop.categoryCtaBtn, b.landing.storyTopics.categoryCtaBtn.en, b.landing.storyTopics.categoryCtaBtn.bn),
      },
      screenTime: {
        visible: lScr.visible !== false,
        heading: sanitizeLocalizedPair(lScr.heading, b.landing.screenTime.heading.en, b.landing.screenTime.heading.bn),
        subtitle: sanitizeLocalizedPair(lScr.subtitle, b.landing.screenTime.subtitle.en, b.landing.screenTime.subtitle.bn),
        customBlocks: sanitizeCustomBlocks(lScr.customBlocks, b.landing.screenTime.customBlocks),
      },
      blogTeaser: {
        visible: lBlg.visible !== false,
        title: sanitizeLocalizedPair(lBlg.title, b.landing.blogTeaser.title.en, b.landing.blogTeaser.title.bn),
        subtitle: sanitizeLocalizedPair(lBlg.subtitle, b.landing.blogTeaser.subtitle.en, b.landing.blogTeaser.subtitle.bn),
        allArticlesBtn: sanitizeLocalizedPair(lBlg.allArticlesBtn, b.landing.blogTeaser.allArticlesBtn.en, b.landing.blogTeaser.allArticlesBtn.bn),
        allCategoriesBadge: sanitizeLocalizedPair(lBlg.allCategoriesBadge, b.landing.blogTeaser.allCategoriesBadge.en, b.landing.blogTeaser.allCategoriesBadge.bn),
        readArticleBtn: sanitizeLocalizedPair(lBlg.readArticleBtn, b.landing.blogTeaser.readArticleBtn.en, b.landing.blogTeaser.readArticleBtn.bn),
      },
      footer: {
        visible: lFoot.visible !== false,
      },
      customBlocks: sanitizeCustomBlocks(lRaw.customBlocks, b.landing.customBlocks),
    },
    catalog: {
      header: {
        visible: catHdr.visible !== false,
        title: sanitizeLocalizedPair(catHdr.title, b.catalog.header.title.en, b.catalog.header.title.bn),
        subtitle: sanitizeLocalizedPair(catHdr.subtitle, b.catalog.header.subtitle.en, b.catalog.header.subtitle.bn),
        searchPlaceholder: sanitizeLocalizedPair(catHdr.searchPlaceholder, b.catalog.header.searchPlaceholder.en, b.catalog.header.searchPlaceholder.bn),
        allTopicsBadge: sanitizeLocalizedPair(catHdr.allTopicsBadge, b.catalog.header.allTopicsBadge.en, b.catalog.header.allTopicsBadge.bn),
        mobileFilterBtn: sanitizeLocalizedPair(catHdr.mobileFilterBtn, b.catalog.header.mobileFilterBtn.en, b.catalog.header.mobileFilterBtn.bn),
      },
      grid: {
        visible: catGrd.visible !== false,
        emptyTitle: sanitizeLocalizedPair(catGrd.emptyTitle, b.catalog.grid.emptyTitle.en, b.catalog.grid.emptyTitle.bn),
        emptyBody: sanitizeLocalizedPair(catGrd.emptyBody, b.catalog.grid.emptyBody.en, b.catalog.grid.emptyBody.bn),
        resetFiltersBtn: sanitizeLocalizedPair(catGrd.resetFiltersBtn, b.catalog.grid.resetFiltersBtn.en, b.catalog.grid.resetFiltersBtn.bn),
      },
      customBlocks: sanitizeCustomBlocks(catRaw.customBlocks, b.catalog.customBlocks),
    },
    series: {
      header: {
        visible: serHdr.visible !== false,
        title: sanitizeLocalizedPair(serHdr.title, b.series.header.title.en, b.series.header.title.bn),
        subtitle: sanitizeLocalizedPair(serHdr.subtitle, b.series.header.subtitle.en, b.series.header.subtitle.bn),
        allSeriesTab: sanitizeLocalizedPair(serHdr.allSeriesTab, b.series.header.allSeriesTab.en, b.series.header.allSeriesTab.bn),
      },
      list: {
        visible: serLst.visible !== false,
        singleSeriesHeading: sanitizeLocalizedPair(serLst.singleSeriesHeading, b.series.list.singleSeriesHeading.en, b.series.list.singleSeriesHeading.bn),
        allSeriesHeading: sanitizeLocalizedPair(serLst.allSeriesHeading, b.series.list.allSeriesHeading.en, b.series.list.allSeriesHeading.bn),
        exploreSeriesBtn: sanitizeLocalizedPair(serLst.exploreSeriesBtn, b.series.list.exploreSeriesBtn.en, b.series.list.exploreSeriesBtn.bn),
        readStoryBtn: sanitizeLocalizedPair(serLst.readStoryBtn, b.series.list.readStoryBtn.en, b.series.list.readStoryBtn.bn),
      },
      customBlocks: sanitizeCustomBlocks(serRaw.customBlocks, b.series.customBlocks),
    },
    bookDetail: {
      header: {
        visible: bdHdr.visible !== false,
        backToBooksBtn: sanitizeLocalizedPair(bdHdr.backToBooksBtn, b.bookDetail.header.backToBooksBtn.en, b.bookDetail.header.backToBooksBtn.bn),
        audioIncludedBadge: sanitizeLocalizedPair(bdHdr.audioIncludedBadge, b.bookDetail.header.audioIncludedBadge.en, b.bookDetail.header.audioIncludedBadge.bn),
        illustratedStoryBadge: sanitizeLocalizedPair(bdHdr.illustratedStoryBadge, b.bookDetail.header.illustratedStoryBadge.en, b.bookDetail.header.illustratedStoryBadge.bn),
        minUnit: sanitizeLocalizedPair(bdHdr.minUnit, b.bookDetail.header.minUnit.en, b.bookDetail.header.minUnit.bn),
        pagesUnit: sanitizeLocalizedPair(bdHdr.pagesUnit, b.bookDetail.header.pagesUnit.en, b.bookDetail.header.pagesUnit.bn),
      },
      actions: {
        readStoryBtn: sanitizeLocalizedPair(bdAct.readStoryBtn, b.bookDetail.actions.readStoryBtn.en, b.bookDetail.actions.readStoryBtn.bn),
        addToShelfBtn: sanitizeLocalizedPair(bdAct.addToShelfBtn, b.bookDetail.actions.addToShelfBtn.en, b.bookDetail.actions.addToShelfBtn.bn),
        savedToShelfBtn: sanitizeLocalizedPair(bdAct.savedToShelfBtn, b.bookDetail.actions.savedToShelfBtn.en, b.bookDetail.actions.savedToShelfBtn.bn),
      },
      related: {
        visible: bdRel.visible !== false,
        sameSeriesTitle: sanitizeLocalizedPair(bdRel.sameSeriesTitle, b.bookDetail.related.sameSeriesTitle.en, b.bookDetail.related.sameSeriesTitle.bn),
        relatedStoriesTitle: sanitizeLocalizedPair(bdRel.relatedStoriesTitle, b.bookDetail.related.relatedStoriesTitle.en, b.bookDetail.related.relatedStoriesTitle.bn),
      },
      customBlocks: sanitizeCustomBlocks(bdRaw.customBlocks, b.bookDetail.customBlocks),
    },
    blog: {
      header: {
        visible: blgHdr.visible !== false,
        title: sanitizeLocalizedPair(blgHdr.title, b.blog.header.title.en, b.blog.header.title.bn),
        subtitle: sanitizeLocalizedPair(blgHdr.subtitle, b.blog.header.subtitle.en, b.blog.header.subtitle.bn),
        allCategoriesBadge: sanitizeLocalizedPair(blgHdr.allCategoriesBadge, b.blog.header.allCategoriesBadge.en, b.blog.header.allCategoriesBadge.bn),
        readArticleBtn: sanitizeLocalizedPair(blgHdr.readArticleBtn, b.blog.header.readArticleBtn.en, b.blog.header.readArticleBtn.bn),
      },
      detail: {
        visible: blgDet.visible !== false,
        backToBlogBtn: sanitizeLocalizedPair(blgDet.backToBlogBtn, b.blog.detail.backToBlogBtn.en, b.blog.detail.backToBlogBtn.bn),
        summaryHeading: sanitizeLocalizedPair(blgDet.summaryHeading, b.blog.detail.summaryHeading.en, b.blog.detail.summaryHeading.bn),
        recommendedBooksHeading: sanitizeLocalizedPair(blgDet.recommendedBooksHeading, b.blog.detail.recommendedBooksHeading.en, b.blog.detail.recommendedBooksHeading.bn),
        faqHeading: sanitizeLocalizedPair(blgDet.faqHeading, b.blog.detail.faqHeading.en, b.blog.detail.faqHeading.bn),
      },
      customBlocks: sanitizeCustomBlocks(blgRaw.customBlocks, b.blog.customBlocks),
    },
    shelfProfile: {
      myShelf: {
        visible: spShelf.visible !== false,
        title: sanitizeLocalizedPair(spShelf.title, b.shelfProfile.myShelf.title.en, b.shelfProfile.myShelf.title.bn),
        offlineGuideText: sanitizeLocalizedPair(spShelf.offlineGuideText, b.shelfProfile.myShelf.offlineGuideText.en, b.shelfProfile.myShelf.offlineGuideText.bn),
        exploreBooksBtn: sanitizeLocalizedPair(spShelf.exploreBooksBtn, b.shelfProfile.myShelf.exploreBooksBtn.en, b.shelfProfile.myShelf.exploreBooksBtn.bn),
        saveToDeviceBtn: sanitizeLocalizedPair(spShelf.saveToDeviceBtn, b.shelfProfile.myShelf.saveToDeviceBtn.en, b.shelfProfile.myShelf.saveToDeviceBtn.bn),
        readyOfflineBadge: sanitizeLocalizedPair(spShelf.readyOfflineBadge, b.shelfProfile.myShelf.readyOfflineBadge.en, b.shelfProfile.myShelf.readyOfflineBadge.bn),
        emptyTitle: sanitizeLocalizedPair(spShelf.emptyTitle, b.shelfProfile.myShelf.emptyTitle.en, b.shelfProfile.myShelf.emptyTitle.bn),
        emptyBody: sanitizeLocalizedPair(spShelf.emptyBody, b.shelfProfile.myShelf.emptyBody.en, b.shelfProfile.myShelf.emptyBody.bn),
        loggedOutTitle: sanitizeLocalizedPair(spShelf.loggedOutTitle, b.shelfProfile.myShelf.loggedOutTitle.en, b.shelfProfile.myShelf.loggedOutTitle.bn),
        loggedOutBody: sanitizeLocalizedPair(spShelf.loggedOutBody, b.shelfProfile.myShelf.loggedOutBody.en, b.shelfProfile.myShelf.loggedOutBody.bn),
      },
      profile: {
        visible: spProf.visible !== false,
        myProfileEyebrow: sanitizeLocalizedPair(spProf.myProfileEyebrow, b.shelfProfile.profile.myProfileEyebrow.en, b.shelfProfile.profile.myProfileEyebrow.bn),
        myReadingTitle: sanitizeLocalizedPair(spProf.myReadingTitle, b.shelfProfile.profile.myReadingTitle.en, b.shelfProfile.profile.myReadingTitle.bn),
        myReadingSubtitle: sanitizeLocalizedPair(spProf.myReadingSubtitle, b.shelfProfile.profile.myReadingSubtitle.en, b.shelfProfile.profile.myReadingSubtitle.bn),
        continueReadingBtn: sanitizeLocalizedPair(spProf.continueReadingBtn, b.shelfProfile.profile.continueReadingBtn.en, b.shelfProfile.profile.continueReadingBtn.bn),
        readAgainBtn: sanitizeLocalizedPair(spProf.readAgainBtn, b.shelfProfile.profile.readAgainBtn.en, b.shelfProfile.profile.readAgainBtn.bn),
        viewMyShelfBtn: sanitizeLocalizedPair(spProf.viewMyShelfBtn, b.shelfProfile.profile.viewMyShelfBtn.en, b.shelfProfile.profile.viewMyShelfBtn.bn),
        loggedOutTitle: sanitizeLocalizedPair(spProf.loggedOutTitle, b.shelfProfile.profile.loggedOutTitle.en, b.shelfProfile.profile.loggedOutTitle.bn),
        loggedOutBody: sanitizeLocalizedPair(spProf.loggedOutBody, b.shelfProfile.profile.loggedOutBody.en, b.shelfProfile.profile.loggedOutBody.bn),
      },
      customBlocks: sanitizeCustomBlocks(spRaw.customBlocks, b.shelfProfile.customBlocks),
    },
    staticPages: {
      about: {
        visible: stAbout.visible !== false,
        eyebrow: sanitizeLocalizedPair(stAbout.eyebrow, b.staticPages.about.eyebrow.en, b.staticPages.about.eyebrow.bn),
        title: sanitizeLocalizedPair(stAbout.title, b.staticPages.about.title.en, b.staticPages.about.title.bn),
        paragraphs: Array.isArray(stAbout.paragraphs)
          ? stAbout.paragraphs.map((p) => sanitizeLocalizedPair(p, '', ''))
          : b.staticPages.about.paragraphs,
        primaryCta: sanitizeLocalizedPair(stAbout.primaryCta, b.staticPages.about.primaryCta.en, b.staticPages.about.primaryCta.bn),
        secondaryCta: sanitizeLocalizedPair(stAbout.secondaryCta, b.staticPages.about.secondaryCta.en, b.staticPages.about.secondaryCta.bn),
        pillars: sanitizeFeatureCards(stAbout.pillars, b.staticPages.about.pillars),
      },
      contact: {
        visible: stCont.visible !== false,
        title: sanitizeLocalizedPair(stCont.title, b.staticPages.contact.title.en, b.staticPages.contact.title.bn),
        subtitle: sanitizeLocalizedPair(stCont.subtitle, b.staticPages.contact.subtitle.en, b.staticPages.contact.subtitle.bn),
        sendMessageBtn: sanitizeLocalizedPair(stCont.sendMessageBtn, b.staticPages.contact.sendMessageBtn.en, b.staticPages.contact.sendMessageBtn.bn),
        officialEmailHeading: sanitizeLocalizedPair(stCont.officialEmailHeading, b.staticPages.contact.officialEmailHeading.en, b.staticPages.contact.officialEmailHeading.bn),
        officialEmailDesc: sanitizeLocalizedPair(stCont.officialEmailDesc, b.staticPages.contact.officialEmailDesc.en, b.staticPages.contact.officialEmailDesc.bn),
        communityDesc: sanitizeLocalizedPair(stCont.communityDesc, b.staticPages.contact.communityDesc.en, b.staticPages.contact.communityDesc.bn),
      },
      privacy: {
        visible: stPriv.visible !== false,
        title: sanitizeLocalizedPair(stPriv.title, b.staticPages.privacy.title.en, b.staticPages.privacy.title.bn),
        lastUpdatedBadge: sanitizeLocalizedPair(stPriv.lastUpdatedBadge, b.staticPages.privacy.lastUpdatedBadge.en, b.staticPages.privacy.lastUpdatedBadge.bn),
        sections: sanitizePolicySections(stPriv.sections, b.staticPages.privacy.sections),
      },
      terms: {
        visible: stTerm.visible !== false,
        title: sanitizeLocalizedPair(stTerm.title, b.staticPages.terms.title.en, b.staticPages.terms.title.bn),
        lastUpdatedBadge: sanitizeLocalizedPair(stTerm.lastUpdatedBadge, b.staticPages.terms.lastUpdatedBadge.en, b.staticPages.terms.lastUpdatedBadge.bn),
        sections: sanitizePolicySections(stTerm.sections, b.staticPages.terms.sections),
      },
    },
  };
}

const BOOTSTRAP_SUPER_ADMIN_EMAIL = (
  process.env.SUPER_ADMIN_EMAIL?.trim() || 'isumon10@gmail.com'
).toLowerCase();

const ADMIN_TOKEN_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function ensureDataDirs() {
  fs.mkdirSync(AUTH_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(BOOK_PAGES_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(CMS_IMAGES_DIR, { recursive: true });
  fs.mkdirSync(CMS_AUDIO_DIR, { recursive: true });
  fs.mkdirSync(CMS_PDFS_DIR, { recursive: true });
}

function normalizeEmail(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLowerCase() : '';
}

function loadAdminTeamStore(): BackendAdminTeamMember[] {
  ensureDataDirs();
  let members: BackendAdminTeamMember[] = [];
  try {
    if (fs.existsSync(ADMIN_TEAM_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ADMIN_TEAM_FILE, 'utf-8')) as BackendAdminTeamMember[];
      if (Array.isArray(raw)) {
        members = raw
          .filter((item) => item && typeof item.email === 'string')
          .map((item) => ({
            ...item,
            email: item.email.trim().toLowerCase(),
            roles: Array.isArray(item.roles)
              ? item.roles.filter((r): r is BackendAdminRole => VALID_ADMIN_ROLES.has(r))
              : [],
          }))
          .filter((item) => item.email && item.roles.length > 0);
      }
    }
  } catch {
    members = [];
  }

  const bootstrapIndex = members.findIndex((m) => m.email === BOOTSTRAP_SUPER_ADMIN_EMAIL);
  if (bootstrapIndex === -1) {
    members.unshift({
      id: 'admin-bootstrap',
      email: BOOTSTRAP_SUPER_ADMIN_EMAIL,
      name: 'Zippy Super Admin',
      roles: ['super_admin'],
      isBootstrap: true,
      addedAt: new Date().toISOString(),
      addedBy: 'system',
    });
    fs.writeFileSync(ADMIN_TEAM_FILE, JSON.stringify(members, null, 2), 'utf-8');
  } else if (!members[bootstrapIndex].roles.includes('super_admin')) {
    members[bootstrapIndex] = {
      ...members[bootstrapIndex],
      roles: Array.from(new Set<BackendAdminRole>(['super_admin', ...members[bootstrapIndex].roles])),
      isBootstrap: true,
    };
    fs.writeFileSync(ADMIN_TEAM_FILE, JSON.stringify(members, null, 2), 'utf-8');
  }

  return members;
}

function saveAdminTeamStore(members: BackendAdminTeamMember[]) {
  ensureDataDirs();
  fs.writeFileSync(ADMIN_TEAM_FILE, JSON.stringify(members, null, 2), 'utf-8');
}

let adminTeamStore: BackendAdminTeamMember[] = loadAdminTeamStore();

function loadCmsStore(): CmsStoreState {
  ensureDataDirs();
  try {
    if (fs.existsSync(CMS_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CMS_STORE_FILE, 'utf-8')) as Partial<CmsStoreState>;
      if (
        parsed &&
        Array.isArray(parsed.books) &&
        Array.isArray(parsed.series) &&
        Array.isArray(parsed.articles)
      ) {
        const defaultAuthFallback = loadAuthIllustrationConfig();
        const loadedSiteConfig = sanitizeSiteConfig(parsed.siteConfig);
        if (
          !parsed.siteConfig?.branding?.authLoginImage &&
          defaultAuthFallback.loginImage !== DEFAULT_AUTH_ILLUSTRATION
        ) {
          loadedSiteConfig.branding.authLoginImage = defaultAuthFallback.loginImage;
        }
        if (
          !parsed.siteConfig?.branding?.authSignupImage &&
          defaultAuthFallback.signupImage !== DEFAULT_AUTH_ILLUSTRATION
        ) {
          loadedSiteConfig.branding.authSignupImage = defaultAuthFallback.signupImage;
        }
        return {
          books: parsed.books,
          series: parsed.series,
          articles: parsed.articles,
          articleCategories: Array.isArray(parsed.articleCategories)
            ? parsed.articleCategories
            : ARTICLE_CATEGORIES,
          siteConfig: loadedSiteConfig,
          siteConfigDraft: parsed.siteConfigDraft
            ? sanitizeSiteConfig(parsed.siteConfigDraft)
            : null,
        };
      }
    }
  } catch {
    // Fall back to default seeded content
  }

  const seeded: CmsStoreState = {
    books: BOOKS.map((b) => ({
      ...b,
      status: b.status || 'published',
      createdByEmail: BOOTSTRAP_SUPER_ADMIN_EMAIL,
      createdByName: 'Zippy Super Admin',
      updatedAt: b.publishedAt,
    })),
    series: SERIES_LIST.map((s) => ({
      ...s,
      status: s.status || 'published',
      bookOrder:
        s.bookOrder ||
        BOOKS.filter((b) => b.seriesId === s.id).map((b) => b.id),
      createdByEmail: BOOTSTRAP_SUPER_ADMIN_EMAIL,
      createdByName: 'Zippy Super Admin',
      updatedAt: '2026-10-12',
    })),
    articles: BLOG_POSTS.map((a) => ({
      ...a,
      status: a.status || 'published',
      createdByEmail: BOOTSTRAP_SUPER_ADMIN_EMAIL,
      createdByName: 'Zippy Super Admin',
      updatedAt: '2026-11-10',
    })),
    articleCategories: ARTICLE_CATEGORIES,
    siteConfig: createDefaultSiteConfig(),
    siteConfigDraft: null,
  };
  fs.writeFileSync(CMS_STORE_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

function saveCmsStore(store: CmsStoreState) {
  ensureDataDirs();
  fs.writeFileSync(CMS_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

let cmsStore: CmsStoreState = loadCmsStore();

function loadBookPagesStore(): BookPagesStoreMap {
  ensureDataDirs();
  try {
    if (fs.existsSync(BOOK_PAGES_CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(BOOK_PAGES_CONFIG_FILE, 'utf-8')) as BookPagesStoreMap;
      if (raw && typeof raw === 'object') {
        return raw;
      }
    }
  } catch {
    // Fallback to empty overrides map
  }
  return {};
}

function saveBookPagesStore(store: BookPagesStoreMap) {
  ensureDataDirs();
  fs.writeFileSync(BOOK_PAGES_CONFIG_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function cleanupUnusedBookPageUploads(store: BookPagesStoreMap) {
  try {
    if (!fs.existsSync(BOOK_PAGES_UPLOADS_DIR)) return;
    const activeNames = new Set<string>();
    for (const bookEntry of Object.values(store)) {
      for (const langList of [bookEntry.en || [], bookEntry.bn || []]) {
        for (const item of langList) {
          if (item.image.startsWith('/api/media/book-pages/')) {
            activeNames.add(item.image.replace('/api/media/book-pages/', ''));
          }
        }
      }
    }
    for (const file of fs.readdirSync(BOOK_PAGES_UPLOADS_DIR)) {
      if (!activeNames.has(file)) {
        const resolved = path.resolve(BOOK_PAGES_UPLOADS_DIR, file);
        if (resolved.startsWith(BOOK_PAGES_UPLOADS_DIR + path.sep)) {
          fs.unlinkSync(resolved);
        }
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}

let bookPagesStore: BookPagesStoreMap = loadBookPagesStore();

function defaultAuthIllustrationConfig(): AuthIllustrationConfig {
  return {
    loginImage: DEFAULT_AUTH_ILLUSTRATION,
    signupImage: DEFAULT_AUTH_ILLUSTRATION,
    altText: {
      en: 'Zippy holding an open picture book and welcoming you',
      bn: 'হাতে গল্পের বই নিয়ে জিপ্পি আপনাকে স্বাগত জানাচ্ছে',
    },
    updatedAt: new Date().toISOString(),
  };
}

function loadAuthIllustrationConfig(): AuthIllustrationConfig {
  ensureDataDirs();
  try {
    if (fs.existsSync(AUTH_CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(AUTH_CONFIG_FILE, 'utf-8')) as Partial<AuthIllustrationConfig>;
      const fallback = defaultAuthIllustrationConfig();
      const loginImage = sanitizeImageUrl(raw.loginImage) || fallback.loginImage;
      const signupImage = sanitizeImageUrl(raw.signupImage) || fallback.signupImage;
      return {
        loginImage,
        signupImage,
        altText: {
          en:
            typeof raw.altText?.en === 'string' && raw.altText.en.trim()
              ? raw.altText.en.trim()
              : fallback.altText.en,
          bn:
            typeof raw.altText?.bn === 'string' && raw.altText.bn.trim()
              ? raw.altText.bn.trim()
              : fallback.altText.bn,
        },
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : fallback.updatedAt,
      };
    }
  } catch {
    // Fall back to default configuration on read error
  }
  return defaultAuthIllustrationConfig();
}

function saveAuthIllustrationConfig(config: AuthIllustrationConfig) {
  ensureDataDirs();
  fs.writeFileSync(AUTH_CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

function cleanupUnusedAuthUploads(config: AuthIllustrationConfig) {
  try {
    if (!fs.existsSync(AUTH_UPLOADS_DIR)) return;
    const activeNames = new Set(
      [config.loginImage, config.signupImage]
        .filter((url) => url.startsWith('/api/media/auth/'))
        .map((url) => url.replace('/api/media/auth/', ''))
    );
    for (const file of fs.readdirSync(AUTH_UPLOADS_DIR)) {
      if (!activeNames.has(file)) {
        const resolved = path.resolve(AUTH_UPLOADS_DIR, file);
        if (resolved.startsWith(AUTH_UPLOADS_DIR + path.sep)) {
          fs.unlinkSync(resolved);
        }
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}

let authIllustrationStore: AuthIllustrationConfig = loadAuthIllustrationConfig();

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

interface VerifiedAdminSession {
  email: string;
  name: string;
  roles: BackendAdminRole[];
}

interface AuthenticatedAdminRequest extends Request {
  adminSession?: VerifiedAdminSession;
  effectiveRoles?: BackendAdminRole[];
}

function signAdminSessionToken(member: BackendAdminTeamMember): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + ADMIN_TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      email: member.email,
      name: member.name,
      roles: member.roles,
      exp: expiresAt,
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', ADMIN_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${signature}`, expiresAt };
}

function verifyAdminSessionToken(token: string): VerifiedAdminSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualStrings(providedSig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email?: string;
      name?: string;
      roles?: BackendAdminRole[];
      exp?: number;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) {
      return null;
    }
    const email = normalizeEmail(decoded.email);
    const liveMember = adminTeamStore.find((m) => m.email === email);
    if (!liveMember || liveMember.roles.length === 0) {
      return null;
    }
    return {
      email: liveMember.email,
      name: liveMember.name,
      roles: liveMember.roles,
    };
  } catch {
    return null;
  }
}

function hasRolesPermission(roles: BackendAdminRole[], permission: BackendAdminPermission): boolean {
  return roles.some((role) => (ROLE_PERMISSIONS_MAP[role] || []).includes(permission));
}

function requireAdminAuth(req: AuthenticatedAdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authorized admin sign-in required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifyAdminSessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Admin access denied or session expired' });
    return;
  }

  req.adminSession = session;

  // Support Super Admin previewing a specific manager layer via demo role-switcher pill
  const previewHeader = req.headers['x-admin-preview-role'];
  const previewRole = typeof previewHeader === 'string' ? (previewHeader.trim() as BackendAdminRole) : null;
  if (
    previewRole &&
    VALID_ADMIN_ROLES.has(previewRole) &&
    session.roles.includes('super_admin')
  ) {
    req.effectiveRoles = [previewRole];
  } else {
    req.effectiveRoles = session.roles;
  }

  next();
}

function requirePermission(permission: BackendAdminPermission) {
  return (req: AuthenticatedAdminRequest, res: Response, next: NextFunction) => {
    const roles = req.effectiveRoles || req.adminSession?.roles || [];
    if (!hasRolesPermission(roles, permission)) {
      res.status(403).json({ error: `Permission denied (${permission})` });
      return;
    }
    next();
  };
}

function parseValidatedImageDataUri(
  dataUrl: unknown
): { buffer: Buffer; ext: 'png' | 'jpg' | 'webp' | 'ico' } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:image\/(webp|png|jpeg|jpg|x-icon|vnd\.microsoft\.icon);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;

  const subtype = match[1].toLowerCase();
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return null;
  }

  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isIco =
    buffer.length >= 4 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    buffer[2] === 0x01 &&
    buffer[3] === 0x00;

  if (subtype === 'png' && isPng) return { buffer, ext: 'png' };
  if ((subtype === 'jpeg' || subtype === 'jpg') && isJpg) return { buffer, ext: 'jpg' };
  if (subtype === 'webp' && isWebp) return { buffer, ext: 'webp' };
  if ((subtype === 'x-icon' || subtype === 'vnd.microsoft.icon') && isIco) {
    return { buffer, ext: 'ico' };
  }

  return null;
}

function parseValidatedAudioDataUri(
  dataUrl: unknown
): { buffer: Buffer; ext: 'mp3' | 'wav' | 'ogg' } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:audio\/(mpeg|mp3|wav|x-wav|ogg);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;

  const subtype = match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) {
    return null;
  }

  const isId3 =
    buffer.length >= 3 &&
    buffer[0] === 0x49 &&
    buffer[1] === 0x44 &&
    buffer[2] === 0x33;
  const isMp3Frame =
    buffer.length >= 2 &&
    buffer[0] === 0xff &&
    (buffer[1] & 0xe0) === 0xe0;
  const isWav =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE';
  const isOgg =
    buffer.length >= 4 &&
    buffer.subarray(0, 4).toString('ascii') === 'OggS';

  if ((subtype === 'mpeg' || subtype === 'mp3') && (isId3 || isMp3Frame)) {
    return { buffer, ext: 'mp3' };
  }
  if ((subtype === 'wav' || subtype === 'x-wav') && isWav) {
    return { buffer, ext: 'wav' };
  }
  if (subtype === 'ogg' && isOgg) {
    return { buffer, ext: 'ogg' };
  }
  return null;
}

function buildPublicPublishedPayload() {
  const publishedBooks = cmsStore.books
    .filter((b) => (b.status || 'published') === 'published')
    .map((book) => {
      const pageOverrides = bookPagesStore[book.slug];
      if (!pageOverrides) return book;
      const enMap = new Map((pageOverrides.en || []).map((item) => [item.pageNumber, item.image]));
      return {
        ...book,
        pages: book.pages.map((p) => ({
          ...p,
          illustration: enMap.get(p.pageNumber) || p.illustration,
        })),
      };
    });

  const publishedSeries = cmsStore.series.filter(
    (s) => (s.status || 'published') === 'published'
  );
  const publishedArticles = cmsStore.articles.filter(
    (a) => (a.status || 'published') === 'published'
  );

  return {
    books: publishedBooks,
    series: publishedSeries,
    articles: publishedArticles,
    articleCategories: cmsStore.articleCategories,
    siteConfig: cmsStore.siteConfig,
  };
}

function injectInitialCmsIntoHtml(html: string): string {
  const payload = {
    siteConfig: cmsStore.siteConfig,
  };
  const safeJson = JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const scriptTag = `<script id="zippy-initial-cms">window.__ZIPPY_INITIAL_CMS__=${safeJson};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `${scriptTag}\n  </head>`);
  }
  return `${scriptTag}${html}`;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public CMS Endpoint (Published items only)
  app.get('/api/cms', (_req, res) => {
    res.json(buildPublicPublishedPayload());
  });

  app.get('/api/story-topics', (_req, res) => {
    res.json(storyTopicsStore);
  });

  app.put('/api/story-topics', requireAdminAuth, (req, res) => {
    const body = req.body as Partial<StoryTopicsPayload> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid payload' });
      return;
    }

    const nextAllLabel = body.allLabel ? sanitizeLabel(body.allLabel) : null;
    if (nextAllLabel) {
      storyTopicsStore.allLabel = nextAllLabel;
    }

    if (Array.isArray(body.topics)) {
      const sanitizedTopics: BackendStoryTopic[] = [];
      for (const item of body.topics) {
        if (!item || typeof item !== 'object') continue;
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        const slug = typeof item.slug === 'string' ? item.slug.trim() : id;
        const name = sanitizeLabel(item.name);
        if (!id || !name) continue;
        const bookSlugs = Array.isArray(item.bookSlugs)
          ? item.bookSlugs.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : undefined;
        sanitizedTopics.push({ id, slug, name, bookSlugs });
      }
      storyTopicsStore.topics = sanitizedTopics;
    }

    res.json(storyTopicsStore);
  });

  app.get('/api/screen-time-benefits', (_req, res) => {
    res.json(screenTimeBenefitsStore);
  });

  app.put('/api/screen-time-benefits', requireAdminAuth, (req, res) => {
    const body = req.body as Partial<ScreenTimeBenefitsPayload> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid payload' });
      return;
    }

    const warnings: string[] = [];
    const nextHeadline = body.headline ? sanitizeLabel(body.headline) : null;
    if (nextHeadline) screenTimeBenefitsStore.headline = nextHeadline;

    const nextSubtitle = body.subtitle ? sanitizeLabel(body.subtitle) : null;
    if (nextSubtitle) screenTimeBenefitsStore.subtitle = nextSubtitle;

    if (Array.isArray(body.benefits)) {
      const sanitizedBenefits: BackendBenefitItem[] = [];
      const fallbackColors = ['#0D6E66', '#B8360A', '#1E40AF', '#4C1D95'];
      const fallbackDarkColors = ['#0A554E', '#962B07', '#19358F', '#3B1675'];

      body.benefits.forEach((item, index) => {
        if (!item || typeof item !== 'object') return;
        const id =
          typeof item.id === 'string' && /^[a-z0-9-]+$/i.test(item.id.trim())
            ? item.id.trim()
            : `benefit-${index + 1}`;
        const order =
          typeof item.order === 'string' && item.order.trim().length > 0
            ? item.order.trim()
            : String(index + 1).padStart(2, '0');
        const title = sanitizeLabel(item.title);
        const description = sanitizeLabel(item.description);
        const image = sanitizeImageUrl(item.image);
        if (!title || !description || !image) return;

        const dimCheck = validateIllustrationDimensions(item.imageWidth, item.imageHeight);
        if (dimCheck.warning) {
          warnings.push(`${id}: ${dimCheck.warning}`);
        }

        const bgColor =
          typeof item.bgColor === 'string' && item.bgColor.trim().length > 0
            ? item.bgColor.trim()
            : fallbackColors[index % fallbackColors.length];
        const darkBgColor =
          typeof item.darkBgColor === 'string' && item.darkBgColor.trim().length > 0
            ? item.darkBgColor.trim()
            : fallbackDarkColors[index % fallbackDarkColors.length];

        sanitizedBenefits.push({
          id,
          order,
          title,
          description,
          image,
          imageWidth: dimCheck.width,
          imageHeight: dimCheck.height,
          bgColor,
          darkBgColor,
        });
      });

      if (sanitizedBenefits.length > 0) {
        screenTimeBenefitsStore.benefits = sanitizedBenefits;
      }
    }

    res.json({
      ...screenTimeBenefitsStore,
      ...(warnings.length > 0 ? { warnings } : {}),
    });
  });

  app.put('/api/screen-time-benefits/:id/illustration', requireAdminAuth, (req, res) => {
    const benefitId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const target = screenTimeBenefitsStore.benefits.find((b) => b.id === benefitId);
    if (!target) {
      res.status(404).json({ error: 'Benefit not found' });
      return;
    }

    const body = req.body as { image?: unknown; imageWidth?: unknown; imageHeight?: unknown } | undefined;
    const safeUrl = sanitizeImageUrl(body?.image);
    if (!safeUrl) {
      res.status(400).json({
        error: 'Invalid illustration asset. Provide a valid asset path, https URL, or WebP/PNG/JPEG data URI.',
        assetSpec: SCREEN_TIME_ASSET_SPEC,
      });
      return;
    }

    const dimCheck = validateIllustrationDimensions(body?.imageWidth, body?.imageHeight);
    target.image = safeUrl;
    target.imageWidth = dimCheck.width;
    target.imageHeight = dimCheck.height;

    res.json({
      benefit: target,
      assetSpec: SCREEN_TIME_ASSET_SPEC,
      ...(dimCheck.warning ? { warning: dimCheck.warning } : {}),
    });
  });

  // Auth Modal (Login & Create Account) Zippy Illustration API
  app.get('/api/auth-illustration', (_req, res) => {
    const branding = cmsStore.siteConfig?.branding;
    res.json({
      ...authIllustrationStore,
      loginImage: branding?.authLoginImage || authIllustrationStore.loginImage,
      signupImage: branding?.authSignupImage || authIllustrationStore.signupImage,
      altText: branding?.authAltText || authIllustrationStore.altText,
      defaultImage: DEFAULT_AUTH_ILLUSTRATION,
      assetSpec: AUTH_ASSET_SPEC,
    });
  });

  app.get('/api/media/auth/:filename', (req, res) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
    if (!/^(login|signup|both)-[0-9a-f-]+\.(png|jpg|webp)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename' });
      return;
    }

    const resolvedPath = path.resolve(AUTH_UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(AUTH_UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolvedPath);
  });

  // Serve CMS Uploaded Images & Audio
  app.get('/api/media/cms/:filename', (req, res) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
    if (!/^cms-[0-9a-f-]+\.(png|jpg|webp|ico)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename' });
      return;
    }
    const resolvedPath = path.resolve(CMS_IMAGES_DIR, filename);
    if (!resolvedPath.startsWith(CMS_IMAGES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.ico'
            ? 'image/x-icon'
            : 'image/jpeg';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolvedPath);
  });

  app.get('/api/media/audio/:filename', (req, res) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
    if (!/^audio-[0-9a-f-]+\.(mp3|wav|ogg)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid audio filename' });
      return;
    }
    const resolvedPath = path.resolve(CMS_AUDIO_DIR, filename);
    if (!resolvedPath.startsWith(CMS_AUDIO_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Audio not found' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : 'audio/mpeg';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolvedPath);
  });

  app.get('/api/media/pdf/:filename', (req, res) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
    if (!/^story-[0-9a-f-]+\.pdf$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid PDF filename' });
      return;
    }
    const resolvedPath = path.resolve(CMS_PDFS_DIR, filename);
    if (!resolvedPath.startsWith(CMS_PDFS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'PDF not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolvedPath);
  });

  // Strict Email Whitelist Admin Auth Session (No public Admin Sign-Up)
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      authMode: 'email-whitelist',
      teamCount: adminTeamStore.length,
    });
  });

  app.post('/api/admin/session', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!email || !email.includes('@')) {
      res.json({ authorized: false, roles: [] });
      return;
    }
    const member = adminTeamStore.find((m) => m.email === email);
    if (!member) {
      res.json({ authorized: false, roles: [] });
      return;
    }
    const signed = signAdminSessionToken(member);
    res.json({
      authorized: true,
      token: signed.token,
      expiresAt: signed.expiresAt,
      member,
    });
  });

  // Team & Roles Management (Super Admin only)
  app.get('/api/admin/team', requireAdminAuth, requirePermission('rbac:manage'), (_req, res) => {
    res.json({ team: adminTeamStore, bootstrapEmail: BOOTSTRAP_SUPER_ADMIN_EMAIL });
  });

  app.post(
    '/api/admin/team',
    requireAdminAuth,
    requirePermission('rbac:manage'),
    (req: AuthenticatedAdminRequest, res) => {
      const email = normalizeEmail(req.body?.email);
      const nameInput = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const rawRoles: unknown[] = Array.isArray(req.body?.roles) ? req.body.roles : [];
      const roles: BackendAdminRole[] = Array.from(
        new Set<BackendAdminRole>(
          rawRoles.filter(
            (r: unknown): r is BackendAdminRole =>
              typeof r === 'string' && VALID_ADMIN_ROLES.has(r as BackendAdminRole)
          )
        )
      );

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid Email or Gmail address.' });
        return;
      }
      if (roles.length === 0) {
        res.status(400).json({ error: 'Select at least one role for this team member.' });
        return;
      }

      const existingIdx = adminTeamStore.findIndex((m) => m.email === email);
      if (existingIdx >= 0) {
        const existing = adminTeamStore[existingIdx];
        const nextRoles = existing.isBootstrap
          ? Array.from(new Set<BackendAdminRole>(['super_admin', ...roles]))
          : roles;
        adminTeamStore[existingIdx] = {
          ...existing,
          name: nameInput || existing.name,
          roles: nextRoles,
        };
      } else {
        adminTeamStore.push({
          id: `admin-${Date.now()}`,
          email,
          name: nameInput || email.split('@')[0],
          roles,
          isBootstrap: email === BOOTSTRAP_SUPER_ADMIN_EMAIL,
          addedAt: new Date().toISOString(),
          addedBy: req.adminSession?.email || BOOTSTRAP_SUPER_ADMIN_EMAIL,
        });
      }

      saveAdminTeamStore(adminTeamStore);
      res.json({ team: adminTeamStore });
    }
  );

  app.delete(
    '/api/admin/team/:email',
    requireAdminAuth,
    requirePermission('rbac:manage'),
    (req: AuthenticatedAdminRequest, res) => {
      const targetEmail = normalizeEmail(decodeURIComponent(req.params.email || ''));
      const existing = adminTeamStore.find((m) => m.email === targetEmail);
      if (!existing) {
        res.status(404).json({ error: 'Team member not found.' });
        return;
      }
      if (existing.isBootstrap || existing.email === BOOTSTRAP_SUPER_ADMIN_EMAIL) {
        res.status(403).json({ error: 'Bootstrap Super Admin cannot be removed.' });
        return;
      }
      if (req.adminSession?.email === existing.email) {
        res.status(403).json({ error: 'You cannot remove your own active Super Admin account.' });
        return;
      }

      adminTeamStore = adminTeamStore.filter((m) => m.email !== targetEmail);
      saveAdminTeamStore(adminTeamStore);
      res.json({ team: adminTeamStore });
    }
  );

  // Admin CMS Overview & Data
  app.get('/api/admin/cms', requireAdminAuth, (_req, res) => {
    res.json({
      books: cmsStore.books,
      series: cmsStore.series,
      articles: cmsStore.articles,
      articleCategories: cmsStore.articleCategories,
      siteConfig: cmsStore.siteConfig,
      siteConfigDraft: cmsStore.siteConfigDraft,
      teamCount: adminTeamStore.length,
    });
  });

  // Save / Submit / Publish SiteConfig (Branding, Navigation, Social, Colors, Typography, Copy)
  app.post(
    '/api/admin/cms/site-config',
    requireAdminAuth,
    requirePermission('site:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const body = req.body as {
        siteConfig?: unknown;
        intendedStatus?: ContentWorkflowStatus;
        workflowAction?: 'save_draft' | 'submit_review' | 'publish';
      };
      const roles = req.effectiveRoles || [];
      const canPublish = hasRolesPermission(roles, 'site:publish');

      const sanitized = sanitizeSiteConfig(
        body?.siteConfig ?? req.body,
        cmsStore.siteConfigDraft || cmsStore.siteConfig
      );

      const actionToStatus: Record<string, ContentWorkflowStatus> = {
        publish: 'published',
        submit_review: 'pending_review',
        save_draft: 'draft',
      };
      let nextStatus: ContentWorkflowStatus =
        body?.intendedStatus ||
        (typeof body?.workflowAction === 'string' && actionToStatus[body.workflowAction]) ||
        'draft';
      if (!canPublish && nextStatus === 'published') {
        nextStatus = 'pending_review';
      }

      const nowIso = new Date().toISOString();
      if (nextStatus === 'published' && canPublish) {
        cmsStore.siteConfig = {
          ...sanitized,
          status: 'published',
          reviewNote: null,
          createdByEmail: req.adminSession?.email || sanitized.createdByEmail,
          createdByName: req.adminSession?.name || sanitized.createdByName,
          updatedAt: nowIso,
        };
        cmsStore.siteConfigDraft = null;
        authIllustrationStore = {
          loginImage: cmsStore.siteConfig.branding.authLoginImage,
          signupImage: cmsStore.siteConfig.branding.authSignupImage,
          altText: cmsStore.siteConfig.branding.authAltText,
          updatedAt: nowIso,
        };
        saveAuthIllustrationConfig(authIllustrationStore);
      } else {
        cmsStore.siteConfigDraft = {
          ...sanitized,
          status: nextStatus,
          reviewNote:
            nextStatus === 'changes_requested'
              ? (sanitized.reviewNote ?? null)
              : null,
          createdByEmail: req.adminSession?.email || sanitized.createdByEmail,
          createdByName: req.adminSession?.name || sanitized.createdByName,
          updatedAt: nowIso,
        };
      }

      saveCmsStore(cmsStore);
      res.json({
        siteConfig: cmsStore.siteConfig,
        siteConfigDraft: cmsStore.siteConfigDraft,
      });
    }
  );

  // Upload CMS Image (Book cover, Series cover, Article cover)
  app.post('/api/admin/media/image', requireAdminAuth, (req, res) => {
    const parsed = parseValidatedImageDataUri(req.body?.dataUrl);
    if (!parsed) {
      res.status(400).json({
        error: 'Invalid image file. Upload a valid PNG, JPEG, or WebP image up to 5 MB.',
      });
      return;
    }
    ensureDataDirs();
    const filename = `cms-${crypto.randomUUID()}.${parsed.ext}`;
    const targetPath = path.resolve(CMS_IMAGES_DIR, filename);
    if (!targetPath.startsWith(CMS_IMAGES_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination' });
      return;
    }
    fs.writeFileSync(targetPath, parsed.buffer);
    res.json({ url: `/api/media/cms/${filename}` });
  });

  // Upload Optional Storybook MP3 Audio
  app.post(
    '/api/admin/media/audio',
    requireAdminAuth,
    requirePermission('books:write'),
    (req, res) => {
      const parsed = parseValidatedAudioDataUri(req.body?.dataUrl);
      if (!parsed) {
        res.status(400).json({
          error: 'Invalid audio file. Upload a valid MP3, WAV, or OGG file up to 12 MB.',
        });
        return;
      }
      ensureDataDirs();
      const filename = `audio-${crypto.randomUUID()}.${parsed.ext}`;
      const targetPath = path.resolve(CMS_AUDIO_DIR, filename);
      if (!targetPath.startsWith(CMS_AUDIO_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination' });
        return;
      }
      fs.writeFileSync(targetPath, parsed.buffer);
      res.json({ url: `/api/media/audio/${filename}` });
    }
  );

  // Upload Bangla or English Story PDF (up to 50 MB raw binary)
  app.post(
    '/api/admin/media/pdf',
    requireAdminAuth,
    requirePermission('books:write'),
    express.raw({ type: ['application/pdf', 'application/octet-stream'], limit: '50mb' }),
    (req, res) => {
      const buffer = req.body;
      if (!Buffer.isBuffer(buffer) || buffer.length < 8 || buffer.length > 50 * 1024 * 1024) {
        res.status(400).json({
          error: 'Invalid PDF file. Upload a valid PDF file up to 50 MB.',
        });
        return;
      }
      const headerSlice = buffer.subarray(0, 1024).toString('latin1');
      if (!headerSlice.includes('%PDF-')) {
        res.status(400).json({
          error: 'File does not appear to be a valid PDF document.',
        });
        return;
      }
      ensureDataDirs();
      const filename = `story-${crypto.randomUUID()}.pdf`;
      const targetPath = path.resolve(CMS_PDFS_DIR, filename);
      if (!targetPath.startsWith(CMS_PDFS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
      res.json({ url: `/api/media/pdf/${filename}` });
    }
  );

  // Admin Storybooks CRUD & Workflow
  app.post(
    '/api/admin/cms/books',
    requireAdminAuth,
    requirePermission('books:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const body = req.body as Partial<Book> & { intendedStatus?: ContentWorkflowStatus };
      const roles = req.effectiveRoles || [];
      const canPublish = hasRolesPermission(roles, 'books:publish');

      const title = sanitizeLocalizedPair(body.title);
      if (!title.en && !title.bn) {
        res.status(400).json({ error: 'Book title (English or Bangla) is required.' });
        return;
      }

      const rawSlug =
        typeof body.slug === 'string' && body.slug.trim()
          ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
          : title.en
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-') || `book-${Date.now()}`;

      const existingIdx = cmsStore.books.findIndex(
        (b) => b.id === body.id || b.slug === rawSlug
      );
      const existing = existingIdx >= 0 ? cmsStore.books[existingIdx] : null;

      let nextStatus: ContentWorkflowStatus = body.intendedStatus || body.status || 'draft';
      if (!canPublish && nextStatus === 'published') {
        nextStatus = 'pending_review';
      }

      const cleanAudioEn =
        body.audioUrls !== undefined
          ? sanitizeAudioUrl(body.audioUrls?.en)
          : existing?.audioUrls?.en
            ? sanitizeAudioUrl(existing.audioUrls.en)
            : null;
      const cleanAudioBn =
        body.audioUrls !== undefined
          ? sanitizeAudioUrl(body.audioUrls?.bn)
          : existing?.audioUrls?.bn
            ? sanitizeAudioUrl(existing.audioUrls.bn)
            : null;
      const cleanLegacyAudioUrl =
        body.audioUrl !== undefined
          ? sanitizeAudioUrl(body.audioUrl)
          : cleanAudioEn || cleanAudioBn || (existing?.audioUrl ? sanitizeAudioUrl(existing.audioUrl) : null);

      const hasAudioUrlsObj = Boolean(cleanAudioEn || cleanAudioBn);
      const hasAudio =
        Boolean(cleanLegacyAudioUrl) ||
        Boolean(cleanAudioEn) ||
        Boolean(cleanAudioBn) ||
        (existing?.hasAudio &&
          body.hasAudio === true &&
          body.audioUrl === undefined &&
          body.audioUrls === undefined);

      const cleanPdfEn =
        body.pdfUrls !== undefined
          ? sanitizePdfUrl(body.pdfUrls?.en)
          : existing?.pdfUrls?.en
            ? sanitizePdfUrl(existing.pdfUrls.en)
            : null;
      const cleanPdfBn =
        body.pdfUrls !== undefined
          ? sanitizePdfUrl(body.pdfUrls?.bn)
          : existing?.pdfUrls?.bn
            ? sanitizePdfUrl(existing.pdfUrls.bn)
            : null;

      const clampPageCount = (val: unknown): number | undefined => {
        if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
        const n = Math.round(val);
        return n >= 1 && n <= 500 ? n : undefined;
      };

      const rawPdfCountEn =
        body.pdfPageCounts !== undefined
          ? clampPageCount(body.pdfPageCounts?.en)
          : clampPageCount(existing?.pdfPageCounts?.en);
      const rawPdfCountBn =
        body.pdfPageCounts !== undefined
          ? clampPageCount(body.pdfPageCounts?.bn)
          : clampPageCount(existing?.pdfPageCounts?.bn);

      const coverEn =
        body.covers?.en !== undefined
          ? resolveOptionalImageField(body.covers.en, existing?.covers.en || '')
          : existing?.covers.en || '';
      const coverBn =
        body.covers?.bn !== undefined
          ? resolveOptionalImageField(body.covers.bn, existing?.covers.bn || coverEn)
          : existing?.covers.bn || coverEn;

      const rawPages = Array.isArray(body.pages) ? body.pages : existing?.pages || [];
      const sanitizedPages = rawPages
        .filter((p) => p && typeof p.pageNumber === 'number')
        .map((p, idx) => ({
          pageNumber: idx + 1,
          illustration: resolveOptionalImageField(p.illustration, coverEn),
          text: sanitizeLocalizedPair(p.text),
          soundCue: sanitizeLocalizedPair(p.soundCue),
        }));

      const resolvedPageCount =
        Math.max(rawPdfCountEn || 0, rawPdfCountBn || 0, sanitizedPages.length || 0) ||
        existing?.pageCount ||
        12;

      const nextBook: Book = {
        id: existing?.id || (typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `book-${Date.now()}`),
        slug: existing?.slug || rawSlug,
        title,
        subtitle: sanitizeLocalizedPair(body.subtitle, existing?.subtitle.en || '', existing?.subtitle.bn || ''),
        description: sanitizeLocalizedPair(
          body.description,
          existing?.description.en || '',
          existing?.description.bn || ''
        ),
        author: sanitizeLocalizedPair(body.author, 'Zippy Editorial Desk', 'জিপি সম্পাদকীয় দল'),
        illustrator: sanitizeLocalizedPair(body.illustrator, 'Zippy Studio', 'জিপি স্টুডিও'),
        seriesId: typeof body.seriesId === 'string' && body.seriesId.trim() ? body.seriesId.trim() : 'forest-banyan',
        topics: Array.isArray(body.topics) && body.topics.length > 0 ? body.topics : ['moral'],
        ageGroup: body.ageGroup === '5–8' ? '5–8' : '2–4',
        pageCount: resolvedPageCount,
        hasAudio: Boolean(hasAudio),
        ...(cleanLegacyAudioUrl ? { audioUrl: cleanLegacyAudioUrl } : {}),
        ...(hasAudioUrlsObj
          ? {
              audioUrls: {
                ...(cleanAudioEn ? { en: cleanAudioEn } : {}),
                ...(cleanAudioBn ? { bn: cleanAudioBn } : {}),
              },
            }
          : {}),
        audioDuration: hasAudio
          ? sanitizeLocalizedPair(body.audioDuration, '3 min read-aloud', '৩ মিনিটের অডিও গল্প')
          : undefined,
        ...(cleanPdfEn || cleanPdfBn
          ? {
              pdfUrls: {
                ...(cleanPdfEn ? { en: cleanPdfEn } : {}),
                ...(cleanPdfBn ? { bn: cleanPdfBn } : {}),
              },
              pdfPageCounts: {
                ...(cleanPdfEn && rawPdfCountEn ? { en: rawPdfCountEn } : {}),
                ...(cleanPdfBn && rawPdfCountBn ? { bn: rawPdfCountBn } : {}),
              },
            }
          : {}),
        publishedAt: existing?.publishedAt || new Date().toISOString().slice(0, 10),
        covers: { en: coverEn, bn: coverBn },
        pages: sanitizedPages,
        isNew: body.isNew ?? existing?.isNew ?? true,
        // Future commerce defaults preserved
        isFree: body.isFree ?? existing?.isFree ?? (body.priceBDT === 0 || body.accessType === 'free'),
        accessType: (body.isFree ?? (body.priceBDT === 0 || body.accessType === 'free')) ? 'free' : (body.accessType || existing?.accessType || 'paid'),
        productFormat: body.productFormat || existing?.productFormat || 'digital',
        isPurchasable: (body.isFree ?? (body.priceBDT === 0 || body.accessType === 'free')) ? false : (body.isPurchasable ?? existing?.isPurchasable ?? true),
        priceBDT: (body.isFree ?? (body.priceBDT === 0 || body.accessType === 'free')) ? 0 : (typeof body.priceBDT === 'number' ? body.priceBDT : (existing?.priceBDT ?? 0)),
        discountPriceBDT: body.discountPriceBDT ?? existing?.discountPriceBDT ?? null,
        sku: body.sku ?? existing?.sku ?? null,
        status: nextStatus,
        reviewNote: nextStatus === 'changes_requested' ? (body.reviewNote ?? existing?.reviewNote ?? null) : null,
        createdByEmail: existing?.createdByEmail || req.adminSession?.email,
        createdByName: existing?.createdByName || req.adminSession?.name,
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        cmsStore.books[existingIdx] = nextBook;
      } else {
        cmsStore.books.unshift(nextBook);
      }
      saveCmsStore(cmsStore);
      res.json({ book: nextBook, books: cmsStore.books });
    }
  );

  app.post(
    '/api/admin/cms/books/:id/request-delete',
    requireAdminAuth,
    requirePermission('books:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const idx = cmsStore.books.findIndex((b) => b.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Storybook not found' });
        return;
      }
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
      cmsStore.books[idx] = {
        ...cmsStore.books[idx],
        status: 'delete_requested',
        reviewNote: note || cmsStore.books[idx].reviewNote || null,
        updatedAt: new Date().toISOString(),
      };
      saveCmsStore(cmsStore);
      res.json({ book: cmsStore.books[idx], books: cmsStore.books });
    }
  );

  app.delete(
    '/api/admin/cms/books/:id',
    requireAdminAuth,
    requirePermission('books:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const target = cmsStore.books.find((b) => b.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Storybook not found' });
        return;
      }
      const canPublish = hasRolesPermission(req.effectiveRoles || [], 'books:publish');
      const targetStatus = target.status || 'published';
      const isDraftLike = targetStatus === 'draft' || targetStatus === 'changes_requested';
      const isOwner =
        !target.createdByEmail || target.createdByEmail === req.adminSession?.email;

      if (!canPublish && (!isDraftLike || !isOwner)) {
        res.status(403).json({
          error: 'Book Managers can only delete their own drafts. Request deletion for published books.',
        });
        return;
      }

      cmsStore.books = cmsStore.books.filter((b) => b.id !== req.params.id);
      saveCmsStore(cmsStore);
      res.json({ books: cmsStore.books });
    }
  );

  // Admin Story Series CRUD & Workflow
  app.post(
    '/api/admin/cms/series',
    requireAdminAuth,
    requirePermission('series:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const body = req.body as Partial<Series> & { intendedStatus?: ContentWorkflowStatus };
      const roles = req.effectiveRoles || [];
      const canPublish = hasRolesPermission(roles, 'series:publish');

      const name = sanitizeLocalizedPair(body.name);
      if (!name.en && !name.bn) {
        res.status(400).json({ error: 'Series title (English or Bangla) is required.' });
        return;
      }

      const rawSlug =
        typeof body.slug === 'string' && body.slug.trim()
          ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
          : name.en
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-') || `series-${Date.now()}`;

      const existingIdx = cmsStore.series.findIndex(
        (s) => s.id === body.id || s.slug === rawSlug
      );
      const existing = existingIdx >= 0 ? cmsStore.series[existingIdx] : null;

      let nextStatus: ContentWorkflowStatus = body.intendedStatus || body.status || 'draft';
      if (!canPublish && nextStatus === 'published') {
        nextStatus = 'pending_review';
      }

      const nextSeries: Series = {
        id: existing?.id || (typeof body.id === 'string' && body.id.trim() ? body.id.trim() : rawSlug),
        slug: existing?.slug || rawSlug,
        name,
        description: sanitizeLocalizedPair(
          body.description,
          existing?.description.en || '',
          existing?.description.bn || ''
        ),
        ageRange: typeof body.ageRange === 'string' && body.ageRange.trim() ? body.ageRange.trim() : '2–4',
        accentColor:
          typeof body.accentColor === 'string' && body.accentColor.trim()
            ? body.accentColor.trim()
            : '#0D6E66',
        coverPreview:
          body.coverPreview !== undefined
            ? resolveOptionalImageField(body.coverPreview, existing?.coverPreview || '')
            : existing?.coverPreview || '',
        bookOrder: Array.isArray(body.bookOrder)
          ? body.bookOrder.filter((id): id is string => typeof id === 'string')
          : existing?.bookOrder || [],
        status: nextStatus,
        reviewNote: nextStatus === 'changes_requested' ? (body.reviewNote ?? existing?.reviewNote ?? null) : null,
        createdByEmail: existing?.createdByEmail || req.adminSession?.email,
        createdByName: existing?.createdByName || req.adminSession?.name,
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        cmsStore.series[existingIdx] = nextSeries;
      } else {
        cmsStore.series.unshift(nextSeries);
      }

      // Sync book order metadata if books are assigned to this series
      if (Array.isArray(nextSeries.bookOrder) && nextSeries.bookOrder.length > 0) {
        const orderSet = new Set(nextSeries.bookOrder);
        cmsStore.books = cmsStore.books.map((book) =>
          orderSet.has(book.id) ? { ...book, seriesId: nextSeries.id } : book
        );
      }

      saveCmsStore(cmsStore);
      res.json({ seriesItem: nextSeries, series: cmsStore.series, books: cmsStore.books });
    }
  );

  app.post(
    '/api/admin/cms/series/:id/request-delete',
    requireAdminAuth,
    requirePermission('series:write'),
    (req, res) => {
      const idx = cmsStore.series.findIndex((s) => s.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Series not found' });
        return;
      }
      cmsStore.series[idx] = {
        ...cmsStore.series[idx],
        status: 'delete_requested',
        updatedAt: new Date().toISOString(),
      };
      saveCmsStore(cmsStore);
      res.json({ seriesItem: cmsStore.series[idx], series: cmsStore.series });
    }
  );

  app.delete(
    '/api/admin/cms/series/:id',
    requireAdminAuth,
    requirePermission('series:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const target = cmsStore.series.find((s) => s.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Series not found' });
        return;
      }
      const canPublish = hasRolesPermission(req.effectiveRoles || [], 'series:publish');
      const targetStatus = target.status || 'published';
      const isDraftLike = targetStatus === 'draft' || targetStatus === 'changes_requested';
      const isOwner =
        !target.createdByEmail || target.createdByEmail === req.adminSession?.email;

      if (!canPublish && (!isDraftLike || !isOwner)) {
        res.status(403).json({
          error: 'Series Managers can only delete their own drafts.',
        });
        return;
      }

      cmsStore.series = cmsStore.series.filter((s) => s.id !== req.params.id);
      saveCmsStore(cmsStore);
      res.json({ series: cmsStore.series });
    }
  );

  // Admin Articles CRUD & Workflow
  app.post(
    '/api/admin/cms/articles',
    requireAdminAuth,
    requirePermission('articles:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const body = req.body as Partial<BlogPost> & { intendedStatus?: ContentWorkflowStatus };
      const roles = req.effectiveRoles || [];
      const canPublish = hasRolesPermission(roles, 'articles:publish');

      const title = sanitizeLocalizedPair(body.title);
      if (!title.en && !title.bn) {
        res.status(400).json({ error: 'Article title (English or Bangla) is required.' });
        return;
      }

      const rawSlug =
        typeof body.slug === 'string' && body.slug.trim()
          ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
          : title.en
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-') || `article-${Date.now()}`;

      const existingIdx = cmsStore.articles.findIndex(
        (a) => a.id === body.id || a.slug === rawSlug
      );
      const existing = existingIdx >= 0 ? cmsStore.articles[existingIdx] : null;

      let nextStatus: ContentWorkflowStatus = body.intendedStatus || body.status || 'draft';
      if (!canPublish && nextStatus === 'published') {
        nextStatus = 'pending_review';
      }

      const catObj =
        cmsStore.articleCategories.find((c) => c.id === body.categoryId) ||
        cmsStore.articleCategories[0];

      const summaryEn = Array.isArray(body.summary90s?.en)
        ? body.summary90s!.en.map((s) => String(s).trim()).filter(Boolean)
        : existing?.summary90s?.en || [];
      const summaryBn = Array.isArray(body.summary90s?.bn)
        ? body.summary90s!.bn.map((s) => String(s).trim()).filter(Boolean)
        : existing?.summary90s?.bn || [];

      const sections = Array.isArray(body.sections)
        ? body.sections
            .filter((sec) => sec && (sec.heading?.en || sec.heading?.bn))
            .map((sec) => ({
              heading: sanitizeLocalizedPair(sec.heading),
              paragraphs: Array.isArray(sec.paragraphs)
                ? sec.paragraphs
                    .map((p) => sanitizeLocalizedPair(p))
                    .filter((p) => p.en || p.bn)
                : [],
            }))
        : existing?.sections || [];

      const faqs = Array.isArray(body.faqs)
        ? body.faqs
            .filter((faq) => faq && (faq.question?.en || faq.question?.bn))
            .map((faq) => ({
              question: sanitizeLocalizedPair(faq.question),
              answer: sanitizeLocalizedPair(faq.answer),
            }))
        : existing?.faqs || [];

      const nextArticle: BlogPost = {
        id: existing?.id || (typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `post-${Date.now()}`),
        slug: existing?.slug || rawSlug,
        title,
        excerpt: sanitizeLocalizedPair(body.excerpt, existing?.excerpt.en || '', existing?.excerpt.bn || ''),
        content: sanitizeLocalizedPair(body.content, existing?.content.en || '', existing?.content.bn || ''),
        categoryId: catObj.id,
        category: catObj.name,
        publishedDate: sanitizeLocalizedPair(
          body.publishedDate,
          existing?.publishedDate.en || 'Nov 2026',
          existing?.publishedDate.bn || 'নভেম্বর, ২০২৬'
        ),
        readTime: sanitizeLocalizedPair(
          body.readTime,
          existing?.readTime.en || '4 min read',
          existing?.readTime.bn || '৪ মিনিট পাঠ'
        ),
        image:
          body.image !== undefined
            ? resolveOptionalImageField(body.image, existing?.image || '')
            : existing?.image || '',
        author: sanitizeLocalizedPair(body.author, 'Zippy Editorial Desk', 'জিপি সম্পাদকীয় দল'),
        summary90s: { en: summaryEn, bn: summaryBn },
        sections,
        recommendedBookSlugs: Array.isArray(body.recommendedBookSlugs)
          ? body.recommendedBookSlugs.filter((s): s is string => typeof s === 'string')
          : existing?.recommendedBookSlugs || [],
        faqs,
        status: nextStatus,
        reviewNote: nextStatus === 'changes_requested' ? (body.reviewNote ?? existing?.reviewNote ?? null) : null,
        createdByEmail: existing?.createdByEmail || req.adminSession?.email,
        createdByName: existing?.createdByName || req.adminSession?.name,
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        cmsStore.articles[existingIdx] = nextArticle;
      } else {
        cmsStore.articles.unshift(nextArticle);
      }
      saveCmsStore(cmsStore);
      res.json({ article: nextArticle, articles: cmsStore.articles });
    }
  );

  app.post(
    '/api/admin/cms/articles/:id/request-delete',
    requireAdminAuth,
    requirePermission('articles:write'),
    (req, res) => {
      const idx = cmsStore.articles.findIndex((a) => a.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Article not found' });
        return;
      }
      cmsStore.articles[idx] = {
        ...cmsStore.articles[idx],
        status: 'delete_requested',
        updatedAt: new Date().toISOString(),
      };
      saveCmsStore(cmsStore);
      res.json({ article: cmsStore.articles[idx], articles: cmsStore.articles });
    }
  );

  app.delete(
    '/api/admin/cms/articles/:id',
    requireAdminAuth,
    requirePermission('articles:write'),
    (req: AuthenticatedAdminRequest, res) => {
      const target = cmsStore.articles.find((a) => a.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Article not found' });
        return;
      }
      const canPublish = hasRolesPermission(req.effectiveRoles || [], 'articles:publish');
      const targetStatus = target.status || 'published';
      const isDraftLike = targetStatus === 'draft' || targetStatus === 'changes_requested';
      const isOwner =
        !target.createdByEmail || target.createdByEmail === req.adminSession?.email;

      if (!canPublish && (!isDraftLike || !isOwner)) {
        res.status(403).json({
          error: 'Article Managers can only delete their own drafts.',
        });
        return;
      }

      cmsStore.articles = cmsStore.articles.filter((a) => a.id !== req.params.id);
      saveCmsStore(cmsStore);
      res.json({ articles: cmsStore.articles });
    }
  );

  // Super Admin Review Queue Actions (Approve & Publish, Request Changes with Note, Approve/Reject Delete)
  app.post(
    '/api/admin/review/:kind/:id',
    requireAdminAuth,
    requirePermission('review:manage'),
    (req, res) => {
      const kind = req.params.kind;
      const id = req.params.id;
      const action = typeof req.body?.action === 'string' ? req.body.action : '';
      const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : '';

      if (action === 'request_changes' && !reviewNote) {
        res.status(400).json({ error: 'Please include a review note explaining what changes are needed.' });
        return;
      }

      const applyAction = <T extends { id: string; status?: ContentWorkflowStatus; reviewNote?: string | null; updatedAt?: string }>(
        list: T[]
      ): { found: boolean; nextList: T[] } => {
        const idx = list.findIndex((item) => item.id === id);
        if (idx === -1) return { found: false, nextList: list };

        if (action === 'approve_delete') {
          return { found: true, nextList: list.filter((item) => item.id !== id) };
        }
        const nextList = [...list];
        if (action === 'approve_publish') {
          nextList[idx] = {
            ...nextList[idx],
            status: 'published',
            reviewNote: null,
            updatedAt: new Date().toISOString(),
          };
        } else if (action === 'request_changes') {
          nextList[idx] = {
            ...nextList[idx],
            status: 'changes_requested',
            reviewNote,
            updatedAt: new Date().toISOString(),
          };
        } else if (action === 'reject_delete') {
          nextList[idx] = {
            ...nextList[idx],
            status: 'published',
            reviewNote: reviewNote || null,
            updatedAt: new Date().toISOString(),
          };
        }
        return { found: true, nextList };
      };

      if (kind === 'book') {
        const result = applyAction(cmsStore.books);
        if (!result.found) {
          res.status(404).json({ error: 'Book not found in queue' });
          return;
        }
        cmsStore.books = result.nextList;
      } else if (kind === 'series') {
        const result = applyAction(cmsStore.series);
        if (!result.found) {
          res.status(404).json({ error: 'Series not found in queue' });
          return;
        }
        cmsStore.series = result.nextList;
      } else if (kind === 'article') {
        const result = applyAction(cmsStore.articles);
        if (!result.found) {
          res.status(404).json({ error: 'Article not found in queue' });
          return;
        }
        cmsStore.articles = result.nextList;
      } else if (kind === 'site') {
        if (!cmsStore.siteConfigDraft) {
          res.status(404).json({ error: 'No staged Site & Theme changes found in queue' });
          return;
        }
        if (action === 'approve_publish') {
          const approvedAt = new Date().toISOString();
          cmsStore.siteConfig = {
            ...cmsStore.siteConfigDraft,
            status: 'published',
            reviewNote: null,
            updatedAt: approvedAt,
          };
          cmsStore.siteConfigDraft = null;
          authIllustrationStore = {
            loginImage: cmsStore.siteConfig.branding.authLoginImage,
            signupImage: cmsStore.siteConfig.branding.authSignupImage,
            altText: cmsStore.siteConfig.branding.authAltText,
            updatedAt: approvedAt,
          };
          saveAuthIllustrationConfig(authIllustrationStore);
        } else if (action === 'request_changes') {
          cmsStore.siteConfigDraft = {
            ...cmsStore.siteConfigDraft,
            status: 'changes_requested',
            reviewNote,
            updatedAt: new Date().toISOString(),
          };
        } else if (action === 'approve_delete' || action === 'reject_delete') {
          cmsStore.siteConfigDraft = null;
        }
      } else {
        res.status(400).json({ error: 'Invalid review item type' });
        return;
      }

      saveCmsStore(cmsStore);
      res.json({
        books: cmsStore.books,
        series: cmsStore.series,
        articles: cmsStore.articles,
        siteConfig: cmsStore.siteConfig,
        siteConfigDraft: cmsStore.siteConfigDraft,
      });
    }
  );

  // Auth Popup Illustration Upload / URL / Reset
  app.post(
    '/api/admin/auth-illustration/upload',
    requireAdminAuth,
    requirePermission('media:write'),
    (req, res) => {
      const target =
        req.body?.target === 'login' || req.body?.target === 'signup' || req.body?.target === 'both'
          ? (req.body.target as 'login' | 'signup' | 'both')
          : 'both';

      const parsed = parseValidatedImageDataUri(req.body?.dataUrl);
      if (!parsed) {
        res.status(400).json({
          error: 'Invalid image file. Upload a valid PNG, JPEG, or WebP image up to 5 MB.',
        });
        return;
      }

      ensureDataDirs();
      const filename = `${target}-${crypto.randomUUID()}.${parsed.ext}`;
      const targetPath = path.resolve(AUTH_UPLOADS_DIR, filename);
      if (!targetPath.startsWith(AUTH_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination' });
        return;
      }

      fs.writeFileSync(targetPath, parsed.buffer);
      const mediaUrl = `/api/media/auth/${filename}`;

      authIllustrationStore = {
        ...authIllustrationStore,
        ...(target === 'login' || target === 'both' ? { loginImage: mediaUrl } : {}),
        ...(target === 'signup' || target === 'both' ? { signupImage: mediaUrl } : {}),
        updatedAt: new Date().toISOString(),
      };
      saveAuthIllustrationConfig(authIllustrationStore);
      cleanupUnusedAuthUploads(authIllustrationStore);

      res.json({
        ...authIllustrationStore,
        defaultImage: DEFAULT_AUTH_ILLUSTRATION,
        assetSpec: AUTH_ASSET_SPEC,
      });
    }
  );

  app.put(
    '/api/admin/auth-illustration',
    requireAdminAuth,
    requirePermission('media:write'),
    (req, res) => {
      const body = req.body as Partial<AuthIllustrationConfig> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid payload' });
        return;
      }

      const nextLoginImage =
        body.loginImage !== undefined
          ? resolveOptionalImageField(body.loginImage, '__INVALID__')
          : authIllustrationStore.loginImage;
      const nextSignupImage =
        body.signupImage !== undefined
          ? resolveOptionalImageField(body.signupImage, '__INVALID__')
          : authIllustrationStore.signupImage;

      if (nextLoginImage === '__INVALID__' || nextSignupImage === '__INVALID__') {
        res.status(400).json({
          error: 'Invalid image URL. Provide a valid https:// URL or /assets/ path.',
        });
        return;
      }

      const nextAltEn =
        typeof body.altText?.en === 'string' && body.altText.en.trim()
          ? body.altText.en.trim()
          : authIllustrationStore.altText.en;
      const nextAltBn =
        typeof body.altText?.bn === 'string' && body.altText.bn.trim()
          ? body.altText.bn.trim()
          : authIllustrationStore.altText.bn;

      authIllustrationStore = {
        loginImage: nextLoginImage,
        signupImage: nextSignupImage,
        altText: { en: nextAltEn, bn: nextAltBn },
        updatedAt: new Date().toISOString(),
      };
      saveAuthIllustrationConfig(authIllustrationStore);
      cleanupUnusedAuthUploads(authIllustrationStore);

      res.json({
        ...authIllustrationStore,
        defaultImage: DEFAULT_AUTH_ILLUSTRATION,
        assetSpec: AUTH_ASSET_SPEC,
      });
    }
  );

  app.post(
    '/api/admin/auth-illustration/reset',
    requireAdminAuth,
    requirePermission('media:write'),
    (_req, res) => {
      authIllustrationStore = defaultAuthIllustrationConfig();
      saveAuthIllustrationConfig(authIllustrationStore);
      cleanupUnusedAuthUploads(authIllustrationStore);

      res.json({
        ...authIllustrationStore,
        defaultImage: DEFAULT_AUTH_ILLUSTRATION,
        assetSpec: AUTH_ASSET_SPEC,
      });
    }
  );

  // Storybook 1500x1014 Page Images Backend API
  app.get('/api/books/:slug/pages', (req, res) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: 'Invalid book slug' });
      return;
    }

    const entry = bookPagesStore[slug] || { en: [], bn: [] };
    res.json({
      slug,
      assetSpec: BOOK_PAGE_ASSET_SPEC,
      en: entry.en || [],
      bn: entry.bn || [],
    });
  });

  app.get('/api/media/book-pages/:filename', (req, res) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename.trim() : '';
    if (!/^(en|bn)-p\d+-[0-9a-f-]+\.(png|jpg|webp)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename' });
      return;
    }

    const resolvedPath = path.resolve(BOOK_PAGES_UPLOADS_DIR, filename);
    if (
      !resolvedPath.startsWith(BOOK_PAGES_UPLOADS_DIR + path.sep) ||
      !fs.existsSync(resolvedPath)
    ) {
      res.status(404).json({ error: 'Page image not found' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolvedPath);
  });

  app.post(
    '/api/admin/books/:slug/pages/upload',
    requireAdminAuth,
    requirePermission('books:write'),
    (req, res) => {
      const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
      if (!/^[a-z0-9-]+$/i.test(slug)) {
        res.status(400).json({ error: 'Invalid book slug' });
        return;
      }

      const lang = req.body?.lang === 'bn' ? 'bn' : 'en';
      const rawPageNumber = Number(req.body?.pageNumber);
      if (!Number.isInteger(rawPageNumber) || rawPageNumber < 1 || rawPageNumber > 100) {
        res.status(400).json({ error: 'Page number must be an integer between 1 and 100.' });
        return;
      }

      const parsed = parseValidatedImageDataUri(req.body?.dataUrl);
      if (!parsed) {
        res.status(400).json({
          error: 'Invalid image file. Upload a valid PNG, JPEG, or WebP image up to 5 MB.',
        });
        return;
      }

      ensureDataDirs();
      const filename = `${lang}-p${rawPageNumber}-${crypto.randomUUID()}.${parsed.ext}`;
      const targetPath = path.resolve(BOOK_PAGES_UPLOADS_DIR, filename);
      if (!targetPath.startsWith(BOOK_PAGES_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination' });
        return;
      }

      fs.writeFileSync(targetPath, parsed.buffer);
      const mediaUrl = `/api/media/book-pages/${filename}`;

      if (!bookPagesStore[slug]) {
        bookPagesStore[slug] = { en: [], bn: [] };
      }
      const existingList = [...(bookPagesStore[slug][lang] || [])];
      const filtered = existingList.filter((item) => item.pageNumber !== rawPageNumber);
      filtered.push({
        pageNumber: rawPageNumber,
        image: mediaUrl,
        updatedAt: new Date().toISOString(),
      });
      filtered.sort((a, b) => a.pageNumber - b.pageNumber);
      bookPagesStore[slug][lang] = filtered;

      saveBookPagesStore(bookPagesStore);
      cleanupUnusedBookPageUploads(bookPagesStore);

      res.json({
        slug,
        assetSpec: BOOK_PAGE_ASSET_SPEC,
        en: bookPagesStore[slug].en,
        bn: bookPagesStore[slug].bn,
      });
    }
  );

  app.put(
    '/api/admin/books/:slug/pages',
    requireAdminAuth,
    requirePermission('books:write'),
    (req, res) => {
      const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
      if (!/^[a-z0-9-]+$/i.test(slug)) {
        res.status(400).json({ error: 'Invalid book slug' });
        return;
      }

      const lang = req.body?.lang === 'bn' ? 'bn' : 'en';
      const rawPageNumber = Number(req.body?.pageNumber);
      const safeUrl = sanitizeImageUrl(req.body?.image);
      if (!Number.isInteger(rawPageNumber) || rawPageNumber < 1 || rawPageNumber > 100 || !safeUrl) {
        res.status(400).json({
          error: 'Provide a valid page number (1-100) and image URL/path.',
        });
        return;
      }

      if (!bookPagesStore[slug]) {
        bookPagesStore[slug] = { en: [], bn: [] };
      }
      const existingList = [...(bookPagesStore[slug][lang] || [])];
      const filtered = existingList.filter((item) => item.pageNumber !== rawPageNumber);
      filtered.push({
        pageNumber: rawPageNumber,
        image: safeUrl,
        updatedAt: new Date().toISOString(),
      });
      filtered.sort((a, b) => a.pageNumber - b.pageNumber);
      bookPagesStore[slug][lang] = filtered;

      saveBookPagesStore(bookPagesStore);
      cleanupUnusedBookPageUploads(bookPagesStore);

      res.json({
        slug,
        assetSpec: BOOK_PAGE_ASSET_SPEC,
        en: bookPagesStore[slug].en,
        bn: bookPagesStore[slug].bn,
      });
    }
  );

  app.post(
    '/api/admin/books/:slug/pages/reset',
    requireAdminAuth,
    requirePermission('books:write'),
    (req, res) => {
      const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
      if (!/^[a-z0-9-]+$/i.test(slug)) {
        res.status(400).json({ error: 'Invalid book slug' });
        return;
      }

      const lang = req.body?.lang === 'bn' ? 'bn' : req.body?.lang === 'en' ? 'en' : null;
      const rawPageNumber =
        req.body?.pageNumber !== undefined ? Number(req.body.pageNumber) : undefined;

      if (bookPagesStore[slug]) {
        if (lang && rawPageNumber !== undefined && Number.isInteger(rawPageNumber)) {
          bookPagesStore[slug][lang] = (bookPagesStore[slug][lang] || []).filter(
            (item) => item.pageNumber !== rawPageNumber
          );
        } else if (lang) {
          bookPagesStore[slug][lang] = [];
        } else {
          delete bookPagesStore[slug];
        }
        saveBookPagesStore(bookPagesStore);
        cleanupUnusedBookPageUploads(bookPagesStore);
      }

      const entry = bookPagesStore[slug] || { en: [], bn: [] };
      res.json({
        slug,
        assetSpec: BOOK_PAGE_ASSET_SPEC,
        en: entry.en || [],
        bn: entry.bn || [],
      });
    }
  );

  const httpServer = http.createServer(app);

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      plugins: disableHmr
        ? [
            {
              name: 'disable-hmr-websocket-client',
              transform(code, id) {
                if (
                  id.includes('vite/dist/client/client.mjs') ||
                  id.includes('vite\\dist\\client\\client.mjs')
                ) {
                  return code.replace(
                    'const createWebSocketModuleRunnerTransport = (options) => {',
                    'const createWebSocketModuleRunnerTransport = (_options) => { return { async connect() {}, async disconnect() {}, send() {} };'
                  );
                }
                return undefined;
              },
            },
          ]
        : [],
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.originalUrl.startsWith('/api/')) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectInitialCmsIntoHtml(template);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          })
          .end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        const rawHtml = fs.readFileSync(indexHtml, 'utf-8');
        const html = injectInitialCmsIntoHtml(rawHtml);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(html);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
