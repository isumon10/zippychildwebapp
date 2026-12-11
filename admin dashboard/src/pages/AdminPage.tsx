import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  BarChart3,
  BookOpen,
  ClipboardList,
  Layers,
  FileText,
  ClipboardCheck,
  Sliders,
  Image as ImageIcon,
  LayoutGrid,
  PanelBottom,
  Users,
  Shield,
  Eye,
  Save,
  Send,
  Sun,
  Moon,
  Languages,
  Download,
  Upload,
  RotateCcw,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { AccessDeniedView } from '../components/AccessDeniedView';
import {
  AdminOverviewTab,
  AdminAnalyticsTab,
  AdminBooksTab,
  AdminActivitySheetsTab,
  AdminSeriesTab,
  AdminArticlesTab,
  AdminReviewQueueTab,
  AdminSiteCustomizerTab,
  AdminHeroMediaSubTab,
  AdminAllPagesCmsSubTab,
  AdminFooterPagesTab,
  AdminUsersTab,
  AdminTeamTab,
  AdminLivePreviewModal,
  AdminTabKey,
  ADMIN_ROLES,
  canAccessTab,
  getRolePermissions,
  getTabFromPathname,
  getTabPath,
} from '../modules/admin';

interface SidebarItem {
  key: AdminTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function AdminPage() {
  const {
    draftConfig,
    hasUnpublishedChanges,
    cmsSyncError,
    saveDraftChanges,
    publishSiteConfig,
    discardDraftChanges,
    currentRole,
    exportWorkspaceBundle,
    importWorkspaceBundle,
  } = useContent();
  const { user: authUser, logout } = useAuth();
  const { lang, toggleLang, isDarkMode, toggleDarkMode, t } = useLanguage();

  const [activeTab, setActiveTabState] = useState<AdminTabKey>(() =>
    getTabFromPathname(window.location.pathname),
  );
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const navigateTab = useCallback((tab: AdminTabKey) => {
    setActiveTabState(tab);
    const nextPath = getTabPath(tab);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTabState(getTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const roleMeta = ADMIN_ROLES.find((r) => r.id === currentRole);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await logout();
    } finally {
      setIsSigningOut(false);
    }
  };

  const perms = getRolePermissions(currentRole);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSaveDraft = async () => {
    if (await saveDraftChanges()) {
      showToast(lang === 'bn' ? 'ড্রাফট সংরক্ষিত হয়েছে' : 'Draft saved');
    }
  };

  const handlePublish = async () => {
    if (await publishSiteConfig()) {
      showToast(lang === 'bn' ? 'সাইট কনফিগ পাবলিশ হয়েছে!' : 'Site config published!');
    }
  };

  const navGroups: Array<{ title: string; items: SidebarItem[] }> = useMemo(
    () => [
      {
        title: t.sidebar.groupDashboard,
        items: [
          { key: 'overview', label: t.sidebar.overview, icon: LayoutDashboard },
          { key: 'analytics', label: t.sidebar.analytics, icon: BarChart3 },
        ],
      },
      {
        title: t.sidebar.groupContent,
        items: [
          { key: 'books', label: t.sidebar.books, icon: BookOpen },
          { key: 'activity_sheets', label: t.sidebar.activitySheets, icon: ClipboardList },
          { key: 'series', label: t.sidebar.series, icon: Layers },
          { key: 'articles', label: t.sidebar.articles, icon: FileText },
          { key: 'review_queue', label: t.sidebar.reviewQueue, icon: ClipboardCheck },
        ],
      },
      {
        title: t.sidebar.groupSiteManager,
        items: [
          { key: 'site_customizer', label: t.sidebar.siteCustomizer, icon: Sliders },
          { key: 'hero_media', label: t.sidebar.heroMedia, icon: ImageIcon },
          { key: 'all_pages_cms', label: t.sidebar.allPagesCms, icon: LayoutGrid },
          { key: 'footer_pages', label: t.sidebar.footerPages, icon: PanelBottom },
        ],
      },
      {
        title: t.sidebar.groupAccess,
        items: [
          { key: 'users', label: t.sidebar.users, icon: Users },
          { key: 'team', label: t.sidebar.team, icon: Shield },
        ],
      },
    ],
    [t],
  );

  const isAuthorizedForActiveTab = canAccessTab(currentRole, activeTab);
  const safeActiveTab = isAuthorizedForActiveTab ? activeTab : 'overview';

  const activeTabLabel =
    navGroups.flatMap((g) => g.items).find((item) => item.key === activeTab)?.label ||
    t.sidebar.overview;

  const requiredRoleForTab = useMemo(() => {
    if (activeTab === 'team') return lang === 'bn' ? 'সুপার অ্যাডমিন' : 'Super Admin';
    if (activeTab === 'users')
      return lang === 'bn' ? 'সুপার অ্যাডমিন বা মডারেটর' : 'Super Admin or Moderator';
    if (
      activeTab === 'site_customizer' ||
      activeTab === 'hero_media' ||
      activeTab === 'all_pages_cms' ||
      activeTab === 'footer_pages'
    ) {
      return lang === 'bn'
        ? 'সুপার অ্যাডমিন বা সাইট ও থিম ম্যানেজার'
        : 'Super Admin or Site & Theme Manager';
    }
    return lang === 'bn' ? 'অনুমোদিত অ্যাডমিন রোল' : 'Authorized Admin Role';
  }, [activeTab, lang]);

  const handleExportJson = () => {
    const bundle = exportWorkspaceBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zippy-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'bn' ? 'ব্যাকআপ ডাউনলোড হয়েছে' : 'Workspace backup exported');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (await importWorkspaceBundle(parsed)) {
        showToast(lang === 'bn' ? 'ব্যাকআপ ইমপোর্ট সফল' : 'Workspace backup imported');
      }
    } catch {
      showToast(lang === 'bn' ? 'অবৈধ JSON ফাইল' : 'Invalid backup JSON file');
    }
    e.target.value = '';
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-[var(--zippy-border)] flex items-center justify-between gap-2">
        <div className="min-w-0 flex flex-col gap-1">
          <img
            src={draftConfig.branding.logoUrl || '/assets/aistudio/ZIPPY_Logo_247225f6.png'}
            alt={draftConfig.branding.siteName[lang] || 'Zippy'}
            referrerPolicy="no-referrer"
            className="h-7 w-auto max-w-[116px] object-contain object-left shrink-0"
          />
          <div className="text-[11px] text-[var(--zippy-text-muted)] truncate">
            {t.appTitle}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[var(--zippy-text-muted)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) => canAccessTab(currentRole, item.key));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[11px] font-semibold text-[var(--zippy-text-muted)]">
                {group.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive = safeActiveTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      navigateTab(item.key);
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      isAuthorizedForActiveTab && safeActiveTab === item.key
                        ? 'bg-[#FF5D1E] text-white'
                        : 'text-[var(--zippy-text)] hover:bg-[var(--zippy-surface-bg)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Authenticated Session Card, Backup Utilities & Sign Out */}
      <div className="p-4 border-t border-[var(--zippy-border)] space-y-3">
        {authUser && (
          <div className="p-3 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] space-y-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--zippy-text)] truncate">
                {authUser.name}
              </div>
              <div className="text-[11px] text-[var(--zippy-text-muted)] font-mono truncate">
                {authUser.email}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--zippy-border)]/70">
              <span className="text-[11px] font-semibold text-[#FF5D1E] truncate">
                {roleMeta?.label[lang] || currentRole}
              </span>
              <button
                type="button"
                disabled={isSigningOut}
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>{t.actions.signOut}</span>
              </button>
            </div>
          </div>
        )}

        {perms.canManageBackups && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)]"
            >
              <Download className="w-3 h-3" />
              <span>{lang === 'bn' ? 'ব্যাকআপ' : 'Export'}</span>
            </button>
            <label className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer">
              <Upload className="w-3 h-3" />
              <span>{lang === 'bn' ? 'ইমপোর্ট' : 'Import'}</span>
              <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-[var(--zippy-card-bg)] border-r border-[var(--zippy-border)]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 py-3.5 border-b border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]/95 backdrop-blur-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--zippy-border)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-[var(--zippy-text-muted)] truncate">
                {t.adminWorkspace} / {activeTabLabel}
              </div>
              <h1 className="text-base sm:text-lg font-bold text-[var(--zippy-text)] truncate">
                {activeTabLabel}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switch */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
              <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
            </button>

            {/* Light / Bedtime Mode Switch */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] whitespace-nowrap"
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
              )}
              <span className="hidden sm:inline">
                {isDarkMode ? t.actions.lightMode : t.actions.bedtimeMode}
              </span>
            </button>

            {/* Live Preview */}
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.actions.livePreview}</span>
            </button>

            {/* Site Manager Draft & Publish Controls */}
            {perms.canEditSiteManager && (
              <>
                {hasUnpublishedChanges && (
                  <button
                    type="button"
                    onClick={() => void discardDraftChanges()}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{t.actions.discardDraft}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.actions.saveDraft}</span>
                </button>
              </>
            )}

            {perms.canPublishSite && (
              <button
                type="button"
                onClick={() => void handlePublish()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5D1E] text-white hover:bg-[#E64D10] transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.actions.publish}</span>
              </button>
            )}

            {/* Header Sign Out */}
            <button
              type="button"
              disabled={isSigningOut}
              onClick={handleSignOut}
              title={authUser ? `${authUser.name} (${authUser.email})` : t.actions.signOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-red-600 dark:text-red-400 hover:border-red-400 transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t.actions.signOut}</span>
            </button>
          </div>
        </header>

        {cmsSyncError && (
          <div role="alert" className="mx-4 mt-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {cmsSyncError}
          </div>
        )}

        {/* Status Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#331103] text-[#FAF7EE] text-xs font-semibold shadow-lg">
            {toast}
          </div>
        )}

        {/* Tab Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {!isAuthorizedForActiveTab ? (
            <AccessDeniedView
              variant="tab"
              email={authUser?.email}
              currentRoleLabel={roleMeta?.label[lang] || currentRole}
              requiredRoleLabel={requiredRoleForTab}
              onBackToOverview={() => navigateTab('overview')}
              onSignOut={handleSignOut}
            />
          ) : (
            <>
              {safeActiveTab === 'overview' && <AdminOverviewTab onNavigateTab={navigateTab} />}
              {safeActiveTab === 'analytics' && <AdminAnalyticsTab />}
              {safeActiveTab === 'books' && <AdminBooksTab />}
              {safeActiveTab === 'activity_sheets' && <AdminActivitySheetsTab />}
              {safeActiveTab === 'series' && <AdminSeriesTab />}
              {safeActiveTab === 'articles' && <AdminArticlesTab />}
              {safeActiveTab === 'review_queue' && <AdminReviewQueueTab />}
              {safeActiveTab === 'site_customizer' && <AdminSiteCustomizerTab />}
              {safeActiveTab === 'hero_media' && <AdminHeroMediaSubTab />}
              {safeActiveTab === 'all_pages_cms' && <AdminAllPagesCmsSubTab />}
              {safeActiveTab === 'footer_pages' && <AdminFooterPagesTab />}
              {safeActiveTab === 'users' && <AdminUsersTab />}
              {safeActiveTab === 'team' && <AdminTeamTab />}
            </>
          )}
        </main>
      </div>

      <AdminLivePreviewModal open={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} />
    </div>
  );
}
