import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const STORE_DIR = path.resolve(process.cwd(), '.zippy-admin-store');
const MEDIA_DIR = path.join(STORE_DIR, 'media');
const CMS_CONFIG_FILE = path.join(STORE_DIR, 'cms-config.json');
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface ServerSiteConfig {
  id: string;
  status: 'draft' | 'published';
  updatedAt: string;
  branding: {
    siteName: LocalizedText;
    logoUrl: string;
    footerLogoUrl: string;
    heroBannerUrl: string;
    footerBannerUrl: string;
    authLoginImage: string;
    authSignupImage: string;
    authAltText: LocalizedText;
    faviconUrl: string;
    browserTitle: LocalizedText;
  };
  [key: string]: unknown;
}

interface PersistedCmsBundle {
  draftConfig: ServerSiteConfig;
  publishedConfig: ServerSiteConfig;
}

export class CmsStoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const DEFAULT_CMS_SITE_CONFIG: ServerSiteConfig = {
  id: 'site-config-primary',
  status: 'published',
  updatedAt: '',
  branding: {
    siteName: { en: 'Zippy', bn: 'জিপি' },
    logoUrl: '/assets/aistudio/ZIPPY_Logo_247225f6.png',
    footerLogoUrl: '/assets/aistudio/ZIPPY_Logo_247225f6.png',
    heroBannerUrl: '',
    footerBannerUrl: '',
    authLoginImage: '',
    authSignupImage: '',
    authAltText: {
      en: 'Storybook reading illustration',
      bn: 'গল্পের বই পড়ার ইলাস্ট্রেশন',
    },
    faviconUrl: '',
    browserTitle: {
      en: 'Zippy — Admin Dashboard & Site Manager',
      bn: 'জিপি — অ্যাডমিন ড্যাশবোর্ড ও সাইট ম্যানেজার',
    },
  },
  navigation: {
    footerExploreHeading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
    footerInfoHeading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
    footerExploreLinks: [
      { id: 'f-exp-home', label: { en: 'Home', bn: 'হোম' }, href: '/', visible: true },
      { id: 'f-exp-books', label: { en: 'Storybooks', bn: 'গল্পের বই' }, href: '/books', visible: true },
      { id: 'f-exp-series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' }, href: '/series', visible: true },
      { id: 'f-exp-blog', label: { en: 'Articles', bn: 'পড়ার কথা' }, href: '/blog', visible: true },
    ],
    footerInfoLinks: [
      { id: 'f-info-about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
      { id: 'f-info-privacy', label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' }, href: '/privacy', visible: true },
      { id: 'f-info-terms', label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' }, href: '/terms', visible: true },
      { id: 'f-info-contact', label: { en: 'Contact', bn: 'যোগাযোগ' }, href: '/contact', visible: true },
    ],
    footerColumns: [
      {
        id: 'col-explore',
        heading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
        links: [
          { id: 'f-exp-home', label: { en: 'Home', bn: 'হোম' }, href: '/', visible: true },
          { id: 'f-exp-books', label: { en: 'Storybooks', bn: 'গল্পের বই' }, href: '/books', visible: true },
          { id: 'f-exp-series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' }, href: '/series', visible: true },
          { id: 'f-exp-blog', label: { en: 'Articles', bn: 'পড়ার কথা' }, href: '/blog', visible: true },
        ],
      },
      {
        id: 'col-information',
        heading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
        links: [
          { id: 'f-info-about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
          { id: 'f-info-privacy', label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' }, href: '/privacy', visible: true },
          { id: 'f-info-terms', label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' }, href: '/terms', visible: true },
          { id: 'f-info-contact', label: { en: 'Contact', bn: 'যোগাযোগ' }, href: '/contact', visible: true },
        ],
      },
    ],
  },
  social: {
    communityHeading: { en: 'Watch & Follow', bn: 'দেখুন ও অনুসরণ করুন' },
    youtube: {
      label: { en: 'YouTube Channel', bn: 'ইউটিউব চ্যানেল' },
      url: 'https://www.youtube.com/@zippystorybooks',
      enabled: true,
    },
    facebook: {
      label: { en: 'Facebook Page', bn: 'ফেসবুক পেজ' },
      url: 'https://www.facebook.com/zippystorybooks',
      enabled: true,
    },
  },
  copy: {
    footer: {
      tagline: {
        en: 'Picture storybooks for children in Bangla and English. Read together, explore the illustrations, or listen to stories in a human voice.',
        bn: 'বাংলা ও ইংরেজিতে শিশুদের জন্য ছবির গল্পের বই। একসাথে পড়ুন, ছবি দেখুন, বা মানুষের কণ্ঠে গল্প শুনুন।',
      },
      ctaStorybooks: { en: 'Explore Storybooks', bn: 'গল্পের বই দেখুন' },
      ctaArticles: { en: 'Read Articles', bn: 'পড়ার কথা পড়ুন' },
      copyright: { en: '© 2026 Zippy. All rights reserved.', bn: '© ২০২৬ জিপি। সর্বস্বত্ব সংরক্ষিত।' },
    },
  },
};

const ALLOWED_IMAGE_MIME: Record<string, { ext: string; mime: string }> = {
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
};

const SAFE_MEDIA_FILENAME_RE = /^media_[a-f0-9-]+\.(png|jpg|webp)$/;

function isSafeImageRef(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) {
    return '';
  }
  if (lower.startsWith('data:')) {
    if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function normalizeLocalizedText(
  value: unknown,
  fallback: LocalizedText,
): LocalizedText {
  if (!value || typeof value !== 'object') {
    return { ...fallback };
  }
  const obj = value as Record<string, unknown>;
  return {
    en: typeof obj.en === 'string' ? obj.en : fallback.en,
    bn: typeof obj.bn === 'string' ? obj.bn : fallback.bn,
  };
}

function normalizeFooterNavigation(
  rawNavigation: Record<string, unknown>,
): Record<string, unknown> {
  const exploreLinks = rawNavigation.footerExploreLinks;
  const infoLinks = rawNavigation.footerInfoLinks;
  const configuredColumns = rawNavigation.footerColumns;
  const columns = Array.isArray(configuredColumns)
    ? configuredColumns.filter(
        (column): column is Record<string, unknown> =>
          Boolean(column && typeof column === 'object')
      )
    : [];
  const firstColumn =
    columns[0] && typeof columns[0] === 'object'
      ? columns[0] as Record<string, unknown>
      : null;
  const secondColumn =
    columns[1] && typeof columns[1] === 'object'
      ? columns[1] as Record<string, unknown>
      : null;
  const normalizedExploreLinks =
    firstColumn && Array.isArray(firstColumn.links)
      ? firstColumn.links
      : Array.isArray(exploreLinks)
        ? exploreLinks
        : [];
  const normalizedInfoLinks =
    secondColumn && Array.isArray(secondColumn.links)
      ? secondColumn.links
      : Array.isArray(infoLinks)
        ? infoLinks
        : [];
  const footerExploreHeading = normalizeLocalizedText(
    firstColumn?.heading ?? rawNavigation.footerExploreHeading,
    { en: 'Explore', bn: 'অন্বেষণ করুন' },
  );
  const footerInfoHeading = normalizeLocalizedText(
    secondColumn?.heading ?? rawNavigation.footerInfoHeading,
    { en: 'Information', bn: 'তথ্য ও নীতিমালা' },
  );
  const normalizedColumns =
    columns.length > 0
      ? columns
      : [
          {
            id: 'col-explore',
            heading: footerExploreHeading,
            links: normalizedExploreLinks,
          },
          {
            id: 'col-information',
            heading: footerInfoHeading,
            links: normalizedInfoLinks,
          },
        ];
  return {
    ...rawNavigation,
    footerExploreHeading,
    footerInfoHeading,
    footerExploreLinks: normalizedExploreLinks,
    footerInfoLinks: normalizedInfoLinks,
    footerColumns: normalizedColumns,
  };
}

function normalizeServerSiteConfig(
  raw: unknown,
  status: 'draft' | 'published',
  fallback: ServerSiteConfig = DEFAULT_CMS_SITE_CONFIG,
): ServerSiteConfig {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawBranding =
    input.branding && typeof input.branding === 'object'
      ? (input.branding as Record<string, unknown>)
      : {};
  const rawNavigation =
    input.navigation && typeof input.navigation === 'object'
      ? (input.navigation as Record<string, unknown>)
      : fallback.navigation && typeof fallback.navigation === 'object'
        ? (fallback.navigation as Record<string, unknown>)
        : {};

  return {
    ...fallback,
    ...input,
    id: typeof input.id === 'string' && input.id ? input.id : fallback.id,
    status,
    updatedAt:
      typeof input.updatedAt === 'string' ? input.updatedAt : fallback.updatedAt,
    branding: {
      siteName: normalizeLocalizedText(rawBranding.siteName, fallback.branding.siteName),
      logoUrl:
        rawBranding.logoUrl !== undefined
          ? isSafeImageRef(rawBranding.logoUrl)
          : fallback.branding.logoUrl,
      footerLogoUrl:
        rawBranding.footerLogoUrl !== undefined
          ? isSafeImageRef(rawBranding.footerLogoUrl)
          : fallback.branding.footerLogoUrl,
      heroBannerUrl:
        rawBranding.heroBannerUrl !== undefined
          ? isSafeImageRef(rawBranding.heroBannerUrl)
          : fallback.branding.heroBannerUrl,
      footerBannerUrl:
        rawBranding.footerBannerUrl !== undefined
          ? isSafeImageRef(rawBranding.footerBannerUrl)
          : fallback.branding.footerBannerUrl,
      authLoginImage:
        rawBranding.authLoginImage !== undefined
          ? isSafeImageRef(rawBranding.authLoginImage)
          : fallback.branding.authLoginImage,
      authSignupImage:
        rawBranding.authSignupImage !== undefined
          ? isSafeImageRef(rawBranding.authSignupImage)
          : fallback.branding.authSignupImage,
      authAltText: normalizeLocalizedText(
        rawBranding.authAltText,
        fallback.branding.authAltText,
      ),
      faviconUrl:
        rawBranding.faviconUrl !== undefined
          ? isSafeImageRef(rawBranding.faviconUrl)
          : fallback.branding.faviconUrl,
      browserTitle: normalizeLocalizedText(
        rawBranding.browserTitle,
        fallback.branding.browserTitle,
      ),
    },
    navigation: normalizeFooterNavigation(rawNavigation),
  };
}

function readBundleFromDisk(): PersistedCmsBundle {
  try {
    if (!fs.existsSync(CMS_CONFIG_FILE)) {
      return {
        draftConfig: structuredClone(DEFAULT_CMS_SITE_CONFIG),
        publishedConfig: structuredClone(DEFAULT_CMS_SITE_CONFIG),
      };
    }
    const raw = JSON.parse(fs.readFileSync(CMS_CONFIG_FILE, 'utf8')) as Partial<PersistedCmsBundle>;
    const publishedConfig = normalizeServerSiteConfig(raw.publishedConfig, 'published');
    const draftConfig = normalizeServerSiteConfig(raw.draftConfig ?? publishedConfig, 'draft', publishedConfig);
    return { draftConfig, publishedConfig };
  } catch {
    return {
      draftConfig: structuredClone(DEFAULT_CMS_SITE_CONFIG),
      publishedConfig: structuredClone(DEFAULT_CMS_SITE_CONFIG),
    };
  }
}

function writeBundleToDisk(bundle: PersistedCmsBundle): void {
  fs.mkdirSync(STORE_DIR, { recursive: true, mode: 0o700 });
  const tempFile = path.join(STORE_DIR, `cms-config.${process.pid}.tmp.json`);
  fs.writeFileSync(tempFile, JSON.stringify(bundle, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tempFile, CMS_CONFIG_FILE);
}

let cachedCmsBundle: PersistedCmsBundle = readBundleFromDisk();

export function getPublishedCmsConfig(): ServerSiteConfig {
  return cachedCmsBundle.publishedConfig;
}

export function getAdminCmsBundle(): PersistedCmsBundle {
  return cachedCmsBundle;
}

export function saveOrPublishCmsConfig(input: {
  action: 'save_draft' | 'publish';
  siteConfig: unknown;
}): PersistedCmsBundle {
  if (input.action !== 'save_draft' && input.action !== 'publish') {
    throw new CmsStoreError(400, 'INVALID_ACTION', 'Action must be save_draft or publish.');
  }
  if (!input.siteConfig || typeof input.siteConfig !== 'object') {
    throw new CmsStoreError(400, 'INVALID_CONFIG', 'A valid siteConfig object is required.');
  }

  const now = new Date().toISOString();

  if (input.action === 'publish') {
    const publishedConfig = normalizeServerSiteConfig(
      input.siteConfig,
      'published',
      cachedCmsBundle.publishedConfig,
    );
    publishedConfig.updatedAt = now;
    const draftConfig: ServerSiteConfig = structuredClone(publishedConfig);
    cachedCmsBundle = { draftConfig, publishedConfig };
    writeBundleToDisk(cachedCmsBundle);
    return cachedCmsBundle;
  }

  const draftConfig = normalizeServerSiteConfig(
    input.siteConfig,
    'draft',
    cachedCmsBundle.draftConfig,
  );
  draftConfig.updatedAt = now;
  cachedCmsBundle = {
    draftConfig,
    publishedConfig: cachedCmsBundle.publishedConfig,
  };
  writeBundleToDisk(cachedCmsBundle);
  return cachedCmsBundle;
}

export function saveUploadedMediaImage(dataUrl: string): { url: string } {
  if (typeof dataUrl !== 'string') {
    throw new CmsStoreError(400, 'INVALID_MEDIA', 'Image dataUrl is required.');
  }

  const match = dataUrl
    .trim()
    .match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new CmsStoreError(
      400,
      'UNSUPPORTED_IMAGE_FORMAT',
      'Only PNG, JPEG, or WebP base64 image uploads are supported.',
    );
  }

  const mimeKey = match[1].toLowerCase();
  const mimeMeta = ALLOWED_IMAGE_MIME[mimeKey];
  if (!mimeMeta) {
    throw new CmsStoreError(
      400,
      'UNSUPPORTED_IMAGE_FORMAT',
      'Only PNG, JPEG, or WebP images are supported.',
    );
  }

  const cleanBase64 = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0) {
    throw new CmsStoreError(400, 'EMPTY_IMAGE', 'Uploaded image data is empty.');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new CmsStoreError(
      413,
      'IMAGE_TOO_LARGE',
      'Uploaded image exceeds the maximum 50 MB limit.',
    );
  }

  fs.mkdirSync(MEDIA_DIR, { recursive: true, mode: 0o700 });
  const filename = `media_${crypto.randomUUID()}.${mimeMeta.ext}`;
  const targetPath = path.resolve(MEDIA_DIR, filename);
  if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
    throw new CmsStoreError(400, 'INVALID_PATH', 'Invalid storage target path.');
  }

  fs.writeFileSync(targetPath, buffer, { mode: 0o600 });
  return { url: `/api/media/${filename}` };
}

export function resolveMediaFilePath(
  filename: string,
): { filePath: string; mimeType: string } | null {
  if (!SAFE_MEDIA_FILENAME_RE.test(filename)) {
    return null;
  }
  const resolved = path.resolve(MEDIA_DIR, filename);
  if (!resolved.startsWith(MEDIA_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  const ext = path.extname(filename).toLowerCase();
  const mimeType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return { filePath: resolved, mimeType };
}
