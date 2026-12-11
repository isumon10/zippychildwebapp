export type AdminRole =
  | 'super_admin'
  | 'site_theme_manager'
  | 'content_editor'
  | 'moderator'
  | 'analyst';

export type AdminTabKey =
  | 'overview'
  | 'analytics'
  | 'books'
  | 'activity_sheets'
  | 'series'
  | 'articles'
  | 'review_queue'
  | 'site_customizer'
  | 'hero_media'
  | 'all_pages_cms'
  | 'footer_pages'
  | 'users'
  | 'team';

export interface AdminTeamMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'invited' | 'revoked';
  addedAt: string;
}

export interface RoleMeta {
  id: AdminRole;
  label: { en: string; bn: string };
  description: { en: string; bn: string };
}

export const ALLOWED_ADMIN_ROLES: ReadonlySet<string> = new Set<AdminRole>([
  'super_admin',
  'site_theme_manager',
  'content_editor',
  'moderator',
  'analyst',
]);

export function isAuthorizedAdminRole(role?: string | null): role is AdminRole {
  return typeof role === 'string' && ALLOWED_ADMIN_ROLES.has(role);
}

export const ADMIN_TAB_ROUTES: Record<AdminTabKey, string> = {
  overview: '/overview',
  analytics: '/analytics',
  books: '/books',
  activity_sheets: '/activity-sheets',
  series: '/series',
  articles: '/articles',
  review_queue: '/review-queue',
  site_customizer: '/site-customizer',
  hero_media: '/hero-media',
  all_pages_cms: '/all-pages-cms',
  footer_pages: '/footer-pages',
  users: '/users',
  team: '/team',
};

export function getTabPath(tab: AdminTabKey): string {
  return ADMIN_TAB_ROUTES[tab] || '/overview';
}

export function getTabFromPathname(pathname: string): AdminTabKey {
  const cleaned = pathname.replace(/\/+$/, '').toLowerCase();
  if (!cleaned || cleaned === '' || cleaned === '/' || cleaned === '/admin') {
    return 'overview';
  }
  const normalized = cleaned.startsWith('/admin/') ? cleaned.slice(6) : cleaned;
  for (const [tab, route] of Object.entries(ADMIN_TAB_ROUTES) as Array<[AdminTabKey, string]>) {
    if (normalized === route || normalized === `/${tab}`) {
      return tab;
    }
  }
  return 'overview';
}

export const ADMIN_ROLES: RoleMeta[] = [
  {
    id: 'super_admin',
    label: { en: 'Super Admin', bn: 'সুপার অ্যাডমিন' },
    description: {
      en: 'Full access to Admin Users & Team RBAC, Site Manager, Publishing, Analytics, Content, Backups, and Users (with email reveal).',
      bn: 'অ্যাডমিন ইউজার ও টিম RBAC, সাইট ম্যানেজার, পাবলিশিং, অ্যানালিটিক্স, কন্টেন্ট, ব্যাকআপ এবং ইউজার (ইমেইল রিভিলসহ)-এ পূর্ণ অ্যাক্সেস।',
    },
  },
  {
    id: 'site_theme_manager',
    label: { en: 'Site & Theme Manager', bn: 'সাইট ও থিম ম্যানেজার' },
    description: {
      en: 'Manage Header, Hero, Footer, Legal Pages, Browser Head, and Theme settings.',
      bn: 'হেডার, হিরো, ফুটার, লিগ্যাল পেজ, ব্রাউজার হেড ও থিম সেটিংস পরিচালনা করুন।',
    },
  },
  {
    id: 'content_editor',
    label: { en: 'Content Editor', bn: 'কন্টেন্ট এডিটর' },
    description: {
      en: 'Create, edit, publish, and manage Books, Series, and Articles.',
      bn: 'বই, সিরিজ ও আর্টিকেল তৈরি, এডিট এবং প্রকাশ করুন।',
    },
  },
  {
    id: 'moderator',
    label: { en: 'Moderator', bn: 'মডারেটর' },
    description: {
      en: 'Review submissions in Review Queue and inspect masked reader accounts.',
      bn: 'রিভিউ কিউ অনুমোদন এবং মাস্কড ইউজার অ্যাকাউন্ট পর্যালোচনা করুন।',
    },
  },
  {
    id: 'analyst',
    label: { en: 'Analyst', bn: 'অ্যানালিস্ট' },
    description: {
      en: 'Read-only access to Overview and Analytics metrics.',
      bn: 'ওভারভিউ এবং অ্যানালিটিক্স মেট্রিকস দেখার রিড-অনলি অ্যাক্সেস।',
    },
  },
];

export interface RolePermissions {
  canViewOverview: boolean;
  canViewAnalytics: boolean;
  canResetAnalytics: boolean;
  canEditContent: boolean;
  canPublishContent: boolean;
  canDeleteContent: boolean;
  canModerateQueue: boolean;
  canEditSiteManager: boolean;
  canPublishSite: boolean;
  canViewUsers: boolean;
  canRevealUserEmail: boolean;
  canManageReaderUsers: boolean;
  canManageTeam: boolean;
  canManageBackups: boolean;
}

export function getRolePermissions(role: AdminRole): RolePermissions {
  switch (role) {
    case 'super_admin':
      return {
        canViewOverview: true,
        canViewAnalytics: true,
        canResetAnalytics: true,
        canEditContent: true,
        canPublishContent: true,
        canDeleteContent: true,
        canModerateQueue: true,
        canEditSiteManager: true,
        canPublishSite: true,
        canViewUsers: true,
        canRevealUserEmail: true,
        canManageReaderUsers: true,
        canManageTeam: true,
        canManageBackups: true,
      };
    case 'site_theme_manager':
      return {
        canViewOverview: true,
        canViewAnalytics: true,
        canResetAnalytics: false,
        canEditContent: true,
        canPublishContent: false,
        canDeleteContent: false,
        canModerateQueue: false,
        canEditSiteManager: true,
        canPublishSite: true,
        canViewUsers: false,
        canRevealUserEmail: false,
        canManageReaderUsers: false,
        canManageTeam: false,
        canManageBackups: false,
      };
    case 'content_editor':
      return {
        canViewOverview: true,
        canViewAnalytics: false,
        canResetAnalytics: false,
        canEditContent: true,
        canPublishContent: true,
        canDeleteContent: true,
        canModerateQueue: false,
        canEditSiteManager: false,
        canPublishSite: false,
        canViewUsers: false,
        canRevealUserEmail: false,
        canManageReaderUsers: false,
        canManageTeam: false,
        canManageBackups: false,
      };
    case 'moderator':
      return {
        canViewOverview: true,
        canViewAnalytics: false,
        canResetAnalytics: false,
        canEditContent: false,
        canPublishContent: false,
        canDeleteContent: false,
        canModerateQueue: true,
        canEditSiteManager: false,
        canPublishSite: false,
        canViewUsers: true,
        canRevealUserEmail: false,
        canManageReaderUsers: false,
        canManageTeam: false,
        canManageBackups: false,
      };
    case 'analyst':
      return {
        canViewOverview: true,
        canViewAnalytics: true,
        canResetAnalytics: false,
        canEditContent: false,
        canPublishContent: false,
        canDeleteContent: false,
        canModerateQueue: false,
        canEditSiteManager: false,
        canPublishSite: false,
        canViewUsers: false,
        canRevealUserEmail: false,
        canManageReaderUsers: false,
        canManageTeam: false,
        canManageBackups: false,
      };
    default:
      return {
        canViewOverview: false,
        canViewAnalytics: false,
        canResetAnalytics: false,
        canEditContent: false,
        canPublishContent: false,
        canDeleteContent: false,
        canModerateQueue: false,
        canEditSiteManager: false,
        canPublishSite: false,
        canViewUsers: false,
        canRevealUserEmail: false,
        canManageReaderUsers: false,
        canManageTeam: false,
        canManageBackups: false,
      };
  }
}

export function canAccessTab(role: AdminRole, tab: AdminTabKey): boolean {
  if (!isAuthorizedAdminRole(role)) return false;
  const perms = getRolePermissions(role);
  switch (tab) {
    case 'overview':
      return perms.canViewOverview;
    case 'analytics':
      return perms.canViewAnalytics;
    case 'books':
    case 'series':
    case 'articles':
      return perms.canEditContent;
    case 'activity_sheets':
      return role === 'super_admin' || role === 'content_editor';
    case 'review_queue':
      return perms.canModerateQueue || perms.canPublishContent;
    case 'site_customizer':
    case 'hero_media':
    case 'all_pages_cms':
    case 'footer_pages':
      return perms.canEditSiteManager;
    case 'users':
      return perms.canViewUsers;
    case 'team':
      return perms.canManageTeam;
  }
}

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '••••••';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const visibleLocal = local.slice(0, Math.min(2, local.length));
  const dotIdx = domain.lastIndexOf('.');
  const domainName = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const tld = dotIdx > 0 ? domain.slice(dotIdx) : '';
  const visibleDomain = domainName.slice(0, 1);
  return `${visibleLocal}${'•'.repeat(Math.max(3, local.length - visibleLocal.length))}@${visibleDomain}${'•'.repeat(Math.max(2, domainName.length - 1))}${tld}`;
}
