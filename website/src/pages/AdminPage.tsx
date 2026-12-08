import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import {
  AdminAnalyticsTab,
  AdminArticlesTab,
  AdminBooksTab,
  AdminDashboardTab,
  AdminLivePreviewModal,
  AdminOverviewTab,
  AdminReviewQueueTab,
  AdminRole,
  AdminSeriesTab,
  AdminSiteCustomizerTab,
  AdminTeamMember,
  AdminTeamTab,
  AdminUsersTab,
  DEMO_SWITCHABLE_ROLES,
  PreviewTarget,
  adminFetch,
  getAdminRoleLabel,
  hasAnyAdminPermission,
} from '../modules/admin';
import { ArticleCategory, BlogPost, Book, Series } from '../types/book';
import { SiteConfig } from '../types/siteConfig';

export function AdminPage() {
  const {
    language,
    user,
    isAuthenticated,
    adminToken,
    adminRoles,
    adminMemberName,
    isAuthorizedAdmin,
    adminSessionLoading,
    refreshAdminSession,
    clearAdminSession,
    loginUser,
    logoutUser,
  } = useLanguage();
  const {
    publishedBooks,
    publishedSeries,
    publishedArticles,
    articleCategories,
    siteConfig: publishedSiteConfig,
  } = useContent();
  const { navigate } = useRouter();
  const isBn = language === 'bn';

  // Sign-in form state (strictly NO public sign-up on /admin)
  const [emailInput, setEmailInput] = useState('');
  const [signInBusy, setSignInBusy] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  // Super Admin Demo Role-Switcher
  const isRealSuperAdmin = adminRoles.includes('super_admin');
  const [previewRole, setPreviewRole] = useState<AdminRole | null>(null);

  const effectiveRoles: AdminRole[] = useMemo(() => {
    if (isRealSuperAdmin && previewRole) {
      return [previewRole];
    }
    return adminRoles;
  }, [isRealSuperAdmin, previewRole, adminRoles]);

  // Live Admin CMS data
  const [books, setBooks] = useState<Book[]>(publishedBooks);
  const [seriesList, setSeriesList] = useState<Series[]>(publishedSeries);
  const [articles, setArticles] = useState<BlogPost[]>(publishedArticles);
  const [categories, setCategories] = useState<ArticleCategory[]>(articleCategories);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(publishedSiteConfig);
  const [siteConfigDraft, setSiteConfigDraft] = useState<SiteConfig | null>(null);
  const [team, setTeam] = useState<AdminTeamMember[]>([]);
  const [cmsLoading, setCmsLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminDashboardTab>('overview');
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const showFeedback = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const activePreviewHeaderRole = isRealSuperAdmin ? previewRole : null;

  const pendingQueueCount = useMemo(
    () =>
      books.filter((b) => b.status === 'pending_review' || b.status === 'delete_requested')
        .length +
      seriesList.filter((s) => s.status === 'pending_review' || s.status === 'delete_requested')
        .length +
      articles.filter((a) => a.status === 'pending_review' || a.status === 'delete_requested')
        .length +
      (siteConfigDraft &&
      (siteConfigDraft.status === 'pending_review' || siteConfigDraft.status === 'delete_requested')
        ? 1
        : 0),
    [books, seriesList, articles, siteConfigDraft]
  );

  const allowedTabs = useMemo(() => {
    const items: {
      id: AdminDashboardTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }[] = [];

    if (hasAnyAdminPermission(effectiveRoles, 'overview:read')) {
      items.push({
        id: 'overview',
        label: isBn ? 'ওভারভিউ' : 'Overview',
        icon: LayoutDashboard,
      });
    }
    if (hasAnyAdminPermission(effectiveRoles, 'review:manage')) {
      items.push({
        id: 'review',
        label: isBn ? 'রিভিউ কিউ' : 'Review Queue',
        icon: ClipboardCheck,
        badge: pendingQueueCount > 0 ? pendingQueueCount : undefined,
      });
    }
    if (
      hasAnyAdminPermission(effectiveRoles, 'books:read') ||
      hasAnyAdminPermission(effectiveRoles, 'books:write')
    ) {
      items.push({
        id: 'books',
        label: isBn ? 'গল্পের বই' : 'Storybooks',
        icon: BookOpen,
      });
    }
    if (
      hasAnyAdminPermission(effectiveRoles, 'series:read') ||
      hasAnyAdminPermission(effectiveRoles, 'series:write')
    ) {
      items.push({
        id: 'series',
        label: isBn ? 'গল্পের সিরিজ' : 'Story Series',
        icon: Layers,
      });
    }
    if (
      hasAnyAdminPermission(effectiveRoles, 'articles:read') ||
      hasAnyAdminPermission(effectiveRoles, 'articles:write')
    ) {
      items.push({
        id: 'articles',
        label: isBn ? 'আর্টিকেল' : 'Articles',
        icon: FileText,
      });
    }
    if (
      hasAnyAdminPermission(effectiveRoles, 'site:read') ||
      hasAnyAdminPermission(effectiveRoles, 'site:write')
    ) {
      items.push({
        id: 'site',
        label: isBn ? 'সাইট ও থিম' : 'Site & Theme',
        icon: Palette,
      });
    }
    if (hasAnyAdminPermission(effectiveRoles, 'rbac:manage')) {
      items.push({
        id: 'team',
        label: isBn ? 'টিম ও রোল' : 'Team & Roles',
        icon: Users,
      });
    }
    if (hasAnyAdminPermission(effectiveRoles, 'analytics:read')) {
      items.push({
        id: 'analytics',
        label: isBn ? 'অ্যানালিটিক্স' : 'Analytics',
        icon: BarChart3,
      });
    }
    if (hasAnyAdminPermission(effectiveRoles, 'users:read')) {
      items.push({
        id: 'users',
        label: isBn ? 'ইউজার তালিকা' : 'Users',
        icon: UserCheck,
      });
    }
    return items;
  }, [effectiveRoles, isBn, pendingQueueCount]);

  // Keep activeTab always synced with the currently permitted workspace
  useEffect(() => {
    if (allowedTabs.length === 0) return;
    if (!allowedTabs.some((t) => t.id === activeTab)) {
      setActiveTab(allowedTabs[0].id);
    }
  }, [allowedTabs, activeTab]);

  const handleUnauthorized = useCallback(() => {
    clearAdminSession();
    showFeedback(
      'error',
      isBn
        ? 'অ্যাডমিন সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে আবার সাইন ইন করুন।'
        : 'Admin session expired. Please sign in again.'
    );
  }, [clearAdminSession, showFeedback, isBn]);

  // Load CMS & Team data whenever authorized admin token or role changes
  useEffect(() => {
    if (!isAuthorizedAdmin || !adminToken) return;
    let active = true;

    async function loadWorkspaceData() {
      setCmsLoading(true);
      try {
        const cmsRes = await adminFetch<{
          books: Book[];
          series: Series[];
          articles: BlogPost[];
          articleCategories: ArticleCategory[];
          siteConfig?: SiteConfig;
          siteConfigDraft?: SiteConfig | null;
        }>('/api/admin/cms', {
          token: adminToken!,
          previewRole: activePreviewHeaderRole,
          onUnauthorized: handleUnauthorized,
        });
        if (!active) return;
        setBooks(cmsRes.books);
        setSeriesList(cmsRes.series);
        setArticles(cmsRes.articles);
        if (Array.isArray(cmsRes.articleCategories) && cmsRes.articleCategories.length > 0) {
          setCategories(cmsRes.articleCategories);
        }
        if (cmsRes.siteConfig) {
          setSiteConfig(cmsRes.siteConfig);
        }
        setSiteConfigDraft(cmsRes.siteConfigDraft ?? null);

        if (hasAnyAdminPermission(effectiveRoles, 'rbac:manage')) {
          const teamRes = await adminFetch<{ team: AdminTeamMember[] }>('/api/admin/team', {
            token: adminToken!,
            previewRole: activePreviewHeaderRole,
            onUnauthorized: handleUnauthorized,
          });
          if (active) {
            setTeam(teamRes.team);
          }
        }
      } catch (err) {
        if (active) {
          showFeedback(
            'error',
            err instanceof Error ? err.message : 'Failed to load admin workspace.'
          );
        }
      } finally {
        if (active) {
          setCmsLoading(false);
        }
      }
    }

    void loadWorkspaceData();
    return () => {
      active = false;
    };
  }, [isAuthorizedAdmin, adminToken, activePreviewHeaderRole, effectiveRoles, handleUnauthorized, showFeedback]);

  const handleAdminSignIn = async (provider: 'email' | 'google') => {
    setSignInError(null);
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setSignInError(
        isBn
          ? 'অনুগ্রহ করে অনুমোদিত Email বা Gmail ঠিকানা লিখুন।'
          : 'Please enter your whitelisted Email or Gmail address.'
      );
      return;
    }

    setSignInBusy(true);
    try {
      const ok = await refreshAdminSession(cleanEmail);
      if (!ok) {
        setSignInError(
          isBn
            ? 'এই Email ঠিকানাটি অ্যাডমিন টিম হোয়াইটলিস্টে নেই। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।'
            : 'This email is not on the Admin team whitelist. Contact the Super Admin for access.'
        );
        return;
      }
      loginUser(cleanEmail, undefined, provider);
      setEmailInput('');
    } finally {
      setSignInBusy(false);
    }
  };

  const handleSignOutAll = () => {
    setPreviewRole(null);
    clearAdminSession();
    logoutUser();
  };

  // Gate 1: Checking session
  if (adminSessionLoading && !isAuthorizedAdmin) {
    return (
      <div data-admin="true" className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-10">
          <ShieldCheck
            className="mx-auto h-10 w-10 animate-pulse text-[#FF5D1E]"
            aria-hidden="true"
          />
          <p className="mt-4 text-sm font-semibold text-[#331103] dark:text-slate-200">
            {isBn ? 'অ্যাডমিন অনুমতি যাচাই করা হচ্ছে...' : 'Verifying admin permissions...'}
          </p>
        </div>
      </div>
    );
  }

  // Gate 2: Logged out OR logged in as a regular unauthorized reader (NO Public Sign-Up)
  if (!isAuthenticated || !isAuthorizedAdmin || !adminToken) {
    return (
      <div data-admin="true" className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-3xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/90 p-7 sm:p-9 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF5D1E]/15 text-[#FF5D1E]">
              {isAuthenticated ? (
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1
                className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
                  isBn ? 'font-bangla' : ''
                }`}
              >
                {isBn ? 'জিপি টিম অ্যাডমিন পোর্টাল' : 'Zippy Editorial Admin Portal'}
              </h1>
              <p className="text-xs font-medium text-[#331103]/65 dark:text-slate-400">
                {isBn
                  ? 'শুধুমাত্র হোয়াইটলিস্টেড ইমেইল/জিমেইল সদস্যদের জন্য'
                  : 'Authorized team emails only · No public sign-up'}
              </p>
            </div>
          </div>

          {isAuthenticated && user ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
                <p className="font-bold">
                  {isBn ? 'অ্যাক্সেস সীমাবদ্ধ' : 'Access Restricted'}
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {isBn
                    ? `আপনি বর্তমানে "${user.email}" দিয়ে লগইন আছেন, যা অনুমোদিত অ্যাডমিন তালিকায় নেই।`
                    : `You are currently signed in as "${user.email}", which is not authorized for the Admin Dashboard.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSignOutAll}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-5 py-2.5 text-xs font-bold text-white dark:text-[#331103]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'সাইন আউট করে অন্য অ্যাকাউন্ট দিন' : 'Sign Out & Switch Account'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#331103]/20 dark:border-slate-600 px-5 py-2.5 text-xs font-semibold text-[#331103] dark:text-slate-200"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'হোমে ফিরুন' : 'Back to Home'}</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAdminSignIn('email');
              }}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-email-input"
                  className="block text-xs font-semibold text-[#331103]/80 dark:text-slate-300"
                >
                  {isBn ? 'অনুমোদিত Email / Gmail' : 'Whitelisted Team Email / Gmail'}
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#331103]/45 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email-input"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="team@gmail.com"
                    className="w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/70 dark:bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:outline-none"
                  />
                </div>
              </div>

              {signInError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{signInError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={signInBusy}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF5D1E] px-5 py-2.5 text-sm font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'ইমেইলে সাইন ইন' : 'Sign In with Email'}</span>
                </button>
                <button
                  type="button"
                  disabled={signInBusy}
                  onClick={() => void handleAdminSignIn('google')}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-[#0D6E66]" aria-hidden="true" />
                  <span>{isBn ? 'Gmail দিয়ে সাইন ইন' : 'Continue with Google'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-admin="true" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Workspace Header + Demo Role Switcher */}
      <div className="rounded-3xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF5D1E]/15 text-[#FF5D1E]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
                    isBn ? 'font-bangla' : ''
                  }`}
                >
                  {isBn ? 'জিপি অ্যাডমিন স্টুডিও' : 'Zippy Admin Studio'}
                </h1>
                {effectiveRoles.map((role) => (
                  <span
                    key={role}
                    className="rounded-full bg-[#0D6E66]/12 dark:bg-teal-950/60 px-2.5 py-0.5 text-xs font-bold text-[#0D6E66] dark:text-teal-300"
                  >
                    {getAdminRoleLabel(role, language)}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[#331103]/65 dark:text-slate-400">
                {adminMemberName || user?.name} · {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOutAll}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-red-400 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'সাইন আউট' : 'Sign Out'}</span>
          </button>
        </div>

        {/* Super Admin Demo Role-Switcher Pill */}
        {isRealSuperAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#331103]/10 dark:border-slate-700 pt-4">
            <span className="text-xs font-semibold text-[#331103]/70 dark:text-slate-400">
              {isBn
                ? 'রোল ভিউ প্রিভিউ (সুপার অ্যাডমিন):'
                : 'Preview Workspace As Role:'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setPreviewRole(null)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  previewRole === null
                    ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                    : 'text-[#331103]/75 dark:text-slate-300 hover:text-[#FF5D1E]'
                }`}
              >
                {isBn ? 'পূর্ণ অ্যাক্সেস' : 'All Assigned'}
              </button>
              {DEMO_SWITCHABLE_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setPreviewRole(role)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    previewRole === role
                      ? 'bg-[#FF5D1E] text-[#331103]'
                      : 'text-[#331103]/75 dark:text-slate-300 hover:text-[#FF5D1E]'
                  }`}
                >
                  {getAdminRoleLabel(role, language)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-[#0D6E66]/30 bg-[#E3F5F3] text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-200'
              : 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Workspace Layout: Sidebar + Main Canvas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_1fr]">
        {/* Role-Filtered Navigation */}
        <aside className="flex flex-row gap-2 overflow-x-auto rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-3 lg:flex-col lg:h-fit">
          {allowedTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#FF5D1E] text-[#331103]'
                    : 'text-[#331103]/80 dark:text-slate-300 hover:bg-[#FAF7EE] dark:hover:bg-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-[#331103] text-white'
                        : 'bg-[#FF5D1E]/15 text-[#FF5D1E]'
                    }`}
                  >
                    {formatNum(tab.badge, language)}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Panel */}
        <section className="min-w-0 rounded-3xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/40 p-5 sm:p-6">
          {cmsLoading ? (
            <div className="py-12 text-center text-sm text-[#331103]/65 dark:text-slate-400">
              {isBn ? 'ওয়ার্কস্পেস লোড হচ্ছে...' : 'Loading CMS workspace...'}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverviewTab
                  language={language}
                  books={books}
                  series={seriesList}
                  articles={articles}
                  siteConfigDraft={siteConfigDraft}
                  teamCount={team.length || 1}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'review' && (
                <AdminReviewQueueTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  books={books}
                  series={seriesList}
                  articles={articles}
                  siteConfigDraft={siteConfigDraft}
                  onSyncCms={(data) => {
                    setBooks(data.books);
                    setSeriesList(data.series);
                    setArticles(data.articles);
                    if (data.siteConfig) setSiteConfig(data.siteConfig);
                    if ('siteConfigDraft' in data) {
                      setSiteConfigDraft(data.siteConfigDraft ?? null);
                    }
                  }}
                  onPreview={setPreviewTarget}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'books' && (
                <AdminBooksTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  effectiveRoles={effectiveRoles}
                  currentUserEmail={user?.email}
                  books={books}
                  seriesList={seriesList}
                  onBooksUpdated={setBooks}
                  onPreview={setPreviewTarget}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'series' && (
                <AdminSeriesTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  effectiveRoles={effectiveRoles}
                  currentUserEmail={user?.email}
                  seriesList={seriesList}
                  books={books}
                  onSyncSeriesAndBooks={(nextSeries, nextBooks) => {
                    setSeriesList(nextSeries);
                    if (nextBooks) setBooks(nextBooks);
                  }}
                  onPreview={setPreviewTarget}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'articles' && (
                <AdminArticlesTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  effectiveRoles={effectiveRoles}
                  currentUserEmail={user?.email}
                  articles={articles}
                  categories={categories}
                  books={books}
                  onArticlesUpdated={setArticles}
                  onPreview={setPreviewTarget}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'site' && (
                <AdminSiteCustomizerTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  effectiveRoles={effectiveRoles}
                  siteConfig={siteConfig}
                  siteConfigDraft={siteConfigDraft}
                  onSyncSiteConfig={(data) => {
                    setSiteConfig(data.siteConfig);
                    setSiteConfigDraft(data.siteConfigDraft);
                  }}
                  onPreview={setPreviewTarget}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'team' && (
                <AdminTeamTab
                  language={language}
                  token={adminToken}
                  previewRole={activePreviewHeaderRole}
                  currentUserEmail={user?.email}
                  team={team}
                  onTeamUpdated={setTeam}
                  onFeedback={showFeedback}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {activeTab === 'analytics' && (
                <AdminAnalyticsTab
                  language={language}
                  effectiveRoles={effectiveRoles}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'users' && (
                <AdminUsersTab language={language} effectiveRoles={effectiveRoles} />
              )}
            </>
          )}
        </section>
      </div>

      {/* Live Preview Modal */}
      <AdminLivePreviewModal
        target={previewTarget}
        allBooks={books}
        language={language}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
