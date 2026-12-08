import { ContentWorkflowStatus, Language, LocalizedText } from '../../types/book';

/**
 * Extensible Admin RBAC Role hierarchy.
 * Core editorial roles are active today; commerce roles (order_manager, inventory_manager)
 * are registered cleanly so future eCommerce operations require zero RBAC refactoring.
 */
export type AdminRole =
  | 'super_admin'
  | 'book_manager'
  | 'series_manager'
  | 'article_manager'
  | 'site_manager'
  | 'order_manager'
  | 'inventory_manager';

export type AdminPermission =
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
  | 'orders:read'
  | 'orders:write'
  | 'inventory:read'
  | 'inventory:write'
  | 'analytics:read'
  | 'users:read'
  | 'rbac:manage';

export interface AdminTeamMember {
  id: string;
  email: string;
  name: string;
  roles: AdminRole[];
  isBootstrap?: boolean;
  addedAt: string;
  addedBy?: string;
}

export const DEMO_SWITCHABLE_ROLES: AdminRole[] = [
  'super_admin',
  'book_manager',
  'series_manager',
  'article_manager',
  'site_manager',
];

export const FUTURE_COMMERCE_ROLES: AdminRole[] = ['order_manager', 'inventory_manager'];

export const ADMIN_ROLE_LABELS: Record<AdminRole, LocalizedText> = {
  super_admin: { en: 'Super Admin', bn: 'সুপার অ্যাডমিন' },
  book_manager: { en: 'Book Manager', bn: 'বই ম্যানেজার' },
  series_manager: { en: 'Series Manager', bn: 'সিরিজ ম্যানেজার' },
  article_manager: { en: 'Article Manager', bn: 'আর্টিকেল ম্যানেজার' },
  site_manager: { en: 'Site & Theme Manager', bn: 'সাইট ও থিম ম্যানেজার' },
  order_manager: { en: 'Order Manager', bn: 'অর্ডার ম্যানেজার' },
  inventory_manager: { en: 'Inventory Manager', bn: 'ইনভেন্টরি ম্যানেজার' },
};

export const WORKFLOW_STATUS_LABELS: Record<ContentWorkflowStatus, LocalizedText> = {
  draft: { en: 'Draft', bn: 'খসড়া' },
  pending_review: { en: 'Pending Review', bn: 'পর্যালোচনার অপেক্ষায়' },
  changes_requested: { en: 'Changes Requested', bn: 'সংশোধন প্রয়োজন' },
  delete_requested: { en: 'Delete Requested', bn: 'মুছে ফেলার অনুরোধ' },
  published: { en: 'Published', bn: 'প্রকাশিত' },
};

const ALL_PERMISSIONS: AdminPermission[] = [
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
  'orders:read',
  'orders:write',
  'inventory:read',
  'inventory:write',
  'analytics:read',
  'users:read',
  'rbac:manage',
];

export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: ALL_PERMISSIONS,
  book_manager: ['books:read', 'books:write', 'media:write', 'analytics:read', 'users:read'],
  series_manager: ['series:read', 'series:write', 'analytics:read', 'users:read'],
  article_manager: ['articles:read', 'articles:write', 'analytics:read', 'users:read'],
  site_manager: ['site:read', 'site:write', 'media:write', 'analytics:read', 'users:read'],
  order_manager: ['orders:read', 'orders:write', 'books:read', 'analytics:read', 'users:read'],
  inventory_manager: ['inventory:read', 'inventory:write', 'books:read', 'commerce:configure', 'analytics:read', 'users:read'],
};

export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  const allowed = ADMIN_ROLE_PERMISSIONS[role];
  return Array.isArray(allowed) ? allowed.includes(permission) : false;
}

export function hasAnyAdminPermission(
  roles: AdminRole[],
  permission: AdminPermission
): boolean {
  return roles.some((role) => hasAdminPermission(role, permission));
}

export function getRolePermissions(role: AdminRole): AdminPermission[] {
  return ADMIN_ROLE_PERMISSIONS[role] || [];
}

export function getAdminRoleLabel(role: AdminRole, language: Language): string {
  return ADMIN_ROLE_LABELS[role]?.[language] || role;
}

export function getWorkflowStatusLabel(
  status: ContentWorkflowStatus | undefined,
  language: Language
): string {
  const safeStatus: ContentWorkflowStatus = status || 'published';
  return WORKFLOW_STATUS_LABELS[safeStatus]?.[language] || safeStatus;
}
