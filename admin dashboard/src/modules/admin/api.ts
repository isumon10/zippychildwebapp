import { Book, Series, Article, UserRecord, ReviewItem } from '../../types/book';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../../types/siteConfig';
import { AdminTeamMember } from './rbac';

export const STORAGE_KEYS = {
  PUBLISHED_CONFIG: 'zippy_cms_published_config_v1',
  DRAFT_CONFIG: 'zippy_cms_draft_config_v1',
  USERS: 'zippy_cms_users_v1',
  REVIEW_QUEUE: 'zippy_cms_review_queue_v1',
  TEAM: 'zippy_cms_team_v1',
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function mergeSiteConfig(partial?: Partial<SiteConfig> | null): SiteConfig {
  if (!partial) return structuredClone(DEFAULT_SITE_CONFIG);
  const savedTypography = partial.theme?.typography;
  const typography = {
    ...DEFAULT_SITE_CONFIG.theme.typography,
    ...savedTypography,
    enDisplayFont:
      String(savedTypography?.enDisplayFont) === 'Fredoka'
        ? 'Quicksand'
        : savedTypography?.enDisplayFont ?? DEFAULT_SITE_CONFIG.theme.typography.enDisplayFont,
    enBodyFont:
      String(savedTypography?.enBodyFont) === 'Inter'
        ? 'Nunito'
        : savedTypography?.enBodyFont ?? DEFAULT_SITE_CONFIG.theme.typography.enBodyFont,
    bodyWeight:
      String(savedTypography?.bodyWeight) === '500'
        ? 400
        : savedTypography?.bodyWeight ?? DEFAULT_SITE_CONFIG.theme.typography.bodyWeight,
  };
  const configuredColumns = partial.navigation?.footerColumns?.filter(
    (column) => column.links.length > 0
  );
  const footerExploreLinks =
    configuredColumns?.[0]?.links
    ?? partial.navigation?.footerExploreLinks
    ?? DEFAULT_SITE_CONFIG.navigation.footerExploreLinks;
  const footerInfoLinks =
    configuredColumns?.[1]?.links
    ?? partial.navigation?.footerInfoLinks
    ?? DEFAULT_SITE_CONFIG.navigation.footerInfoLinks;
  const footerColumns =
    configuredColumns?.length
      ? configuredColumns
      : [
          {
            ...DEFAULT_SITE_CONFIG.navigation.footerColumns[0],
            links: footerExploreLinks,
            heading:
              configuredColumns?.[0]?.heading
              ?? partial.navigation?.footerExploreHeading
              ?? DEFAULT_SITE_CONFIG.navigation.footerExploreHeading,
          },
          {
            ...DEFAULT_SITE_CONFIG.navigation.footerColumns[1],
            links: footerInfoLinks,
            heading:
              configuredColumns?.[1]?.heading
              ?? partial.navigation?.footerInfoHeading
              ?? DEFAULT_SITE_CONFIG.navigation.footerInfoHeading,
          },
        ];
  const headerLinks = partial.navigation?.headerLinks ?? DEFAULT_SITE_CONFIG.navigation.headerLinks;
  const activitySheetsLink = DEFAULT_SITE_CONFIG.navigation.headerLinks.find(
    (link) => link.href === '/activity-sheets',
  );
  const migratedHeaderLinks = headerLinks.some((link) => link.href === '/activity-sheets')
    ? headerLinks
    : activitySheetsLink
        ? [...headerLinks, activitySheetsLink]
        : headerLinks;
  return {
    ...structuredClone(DEFAULT_SITE_CONFIG),
    ...partial,
    branding: {
      ...DEFAULT_SITE_CONFIG.branding,
      ...(partial.branding || {}),
      siteName: {
        ...DEFAULT_SITE_CONFIG.branding.siteName,
        ...(partial.branding?.siteName || {}),
      },
      authAltText: {
        ...DEFAULT_SITE_CONFIG.branding.authAltText,
        ...(partial.branding?.authAltText || {}),
      },
      browserTitle: {
        ...DEFAULT_SITE_CONFIG.branding.browserTitle,
        ...(partial.branding?.browserTitle || {}),
      },
    },
    navigation: {
      ...DEFAULT_SITE_CONFIG.navigation,
      ...(partial.navigation || {}),
      headerLinks: migratedHeaderLinks,
      footerExploreHeading:
        footerColumns[0]?.heading
        ?? partial.navigation?.footerExploreHeading
        ?? DEFAULT_SITE_CONFIG.navigation.footerExploreHeading,
      footerInfoHeading:
        footerColumns[1]?.heading
        ?? partial.navigation?.footerInfoHeading
        ?? DEFAULT_SITE_CONFIG.navigation.footerInfoHeading,
      footerExploreLinks,
      footerInfoLinks,
      footerColumns,
    },
    theme: {
      light: {
        ...DEFAULT_SITE_CONFIG.theme.light,
        ...(partial.theme?.light || {}),
      },
      dark: {
        ...DEFAULT_SITE_CONFIG.theme.dark,
        ...(partial.theme?.dark || {}),
      },
      typography: {
        ...typography,
      },
    },
    social: {
      ...DEFAULT_SITE_CONFIG.social,
      ...(partial.social || {}),
    },
    heroSlides: Array.isArray(partial.heroSlides) ? partial.heroSlides : [],
    pageSections:
      Array.isArray(partial.pageSections) && partial.pageSections.length > 0
        ? partial.pageSections
        : structuredClone(DEFAULT_SITE_CONFIG.pageSections),
    dynamicPages: {
      ...structuredClone(DEFAULT_SITE_CONFIG.dynamicPages),
      ...(partial.dynamicPages || {}),
    },
  };
}

export function loadPublishedSiteConfig(): SiteConfig {
  const saved = safeReadJson<Partial<SiteConfig> | null>(STORAGE_KEYS.PUBLISHED_CONFIG, null);
  return mergeSiteConfig(saved);
}

export function savePublishedSiteConfig(config: SiteConfig): void {
  safeWriteJson(STORAGE_KEYS.PUBLISHED_CONFIG, config);
}

export function loadDraftSiteConfig(): SiteConfig {
  const savedDraft = safeReadJson<Partial<SiteConfig> | null>(STORAGE_KEYS.DRAFT_CONFIG, null);
  if (savedDraft) return mergeSiteConfig(savedDraft);
  return loadPublishedSiteConfig();
}

export function saveDraftSiteConfig(config: SiteConfig): void {
  safeWriteJson(STORAGE_KEYS.DRAFT_CONFIG, config);
}

export function loadUsers(): UserRecord[] {
  const items = safeReadJson<UserRecord[]>(STORAGE_KEYS.USERS, []);
  return Array.isArray(items) ? items : [];
}

export function saveUsers(users: UserRecord[]): void {
  safeWriteJson(STORAGE_KEYS.USERS, users);
}

export function loadReviewQueue(): ReviewItem[] {
  const items = safeReadJson<ReviewItem[]>(STORAGE_KEYS.REVIEW_QUEUE, []);
  return Array.isArray(items) ? items : [];
}

export function saveReviewQueue(items: ReviewItem[]): void {
  safeWriteJson(STORAGE_KEYS.REVIEW_QUEUE, items);
}

export function loadTeamMembers(): AdminTeamMember[] {
  const items = safeReadJson<AdminTeamMember[]>(STORAGE_KEYS.TEAM, []);
  return Array.isArray(items) ? items : [];
}

export function saveTeamMembers(members: AdminTeamMember[]): void {
  safeWriteJson(STORAGE_KEYS.TEAM, members);
}

export interface FullAdminExportBundle {
  exportedAt: string;
  publishedConfig: SiteConfig;
  draftConfig: SiteConfig;
  books: Book[];
  series: Series[];
  articles: Article[];
  users: UserRecord[];
  reviewQueue: ReviewItem[];
  teamMembers: AdminTeamMember[];
}
