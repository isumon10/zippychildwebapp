import React from 'react';
import {
  BookOpen,
  Layers,
  FileText,
  Users,
  Eye,
  CheckCircle2,
  Sliders,
  ArrowRight,
  Clock,
  ClipboardList,
} from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { AdminTabKey, canAccessTab } from './rbac';

interface AdminOverviewTabProps {
  onNavigateTab: (tab: AdminTabKey) => void;
}

export function AdminOverviewTab({ onNavigateTab }: AdminOverviewTabProps) {
  const {
    books,
    series,
    articles,
    activitySheets,
    users,
    reviewQueue,
    analyticsSummary,
    hasUnpublishedChanges,
    draftConfig,
    currentRole,
  } = useContent();
  const { lang } = useLanguage();

  const pendingReviews = reviewQueue.filter((r) => r.status === 'pending').length;

  const kpis = [
    {
      label: lang === 'bn' ? 'মোট বই' : 'Total Books',
      value: books.length,
      sub:
        lang === 'bn'
          ? `${analyticsSummary.publishedBooks}টি পাবলিশড`
          : `${analyticsSummary.publishedBooks} published`,
      icon: BookOpen,
      target: 'books' as AdminTabKey,
    },
    {
      label: lang === 'bn' ? 'মোট সিরিজ' : 'Total Series',
      value: series.length,
      sub:
        lang === 'bn'
          ? `${series.filter((s) => s.status === 'published').length}টি পাবলিশড`
          : `${series.filter((s) => s.status === 'published').length} published`,
      icon: Layers,
      target: 'series' as AdminTabKey,
    },
    {
      label: lang === 'bn' ? 'মোট আর্টিকেল' : 'Total Articles',
      value: articles.length,
      sub:
        lang === 'bn'
          ? `${articles.filter((a) => a.status === 'published').length}টি পাবলিশড`
          : `${articles.filter((a) => a.status === 'published').length} published`,
      icon: FileText,
      target: 'articles' as AdminTabKey,
    },
    {
      label: lang === 'bn' ? 'মোট Activity Sheet' : 'Total Activity Sheets',
      value: activitySheets.length,
      sub:
        lang === 'bn'
          ? `${activitySheets.filter((sheet) => sheet.status === 'published').length}টি প্রকাশিত`
          : `${activitySheets.filter((sheet) => sheet.status === 'published').length} published`,
      icon: ClipboardList,
      target: 'activity_sheets' as AdminTabKey,
    },
    {
      label: lang === 'bn' ? 'নিবন্ধিত ইউজার' : 'Registered Users',
      value: users.length,
      sub:
        lang === 'bn'
          ? `${analyticsSummary.activeUsers} জন সক্রিয়`
          : `${analyticsSummary.activeUsers} active`,
      icon: Users,
      target: 'users' as AdminTabKey,
    },
  ];

  const hasAnyContent =
    books.length > 0 || series.length > 0 || articles.length > 0 || activitySheets.length > 0 || users.length > 0;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const canOpen = canAccessTab(currentRole, kpi.target);
          if (!canOpen) {
            return (
              <div
                key={kpi.label}
                className="text-left p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-[var(--zippy-text-muted)]">
                    {kpi.label}
                  </span>
                  <Icon className="w-4 h-4 text-[var(--zippy-primary)]" />
                </div>
                <div className="text-3xl font-bold tabular-nums text-[var(--zippy-text)]">
                  {kpi.value}
                </div>
                <div className="mt-2 text-xs text-[var(--zippy-text-muted)] tabular-nums">
                  {kpi.sub}
                </div>
              </div>
            );
          }
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigateTab(kpi.target)}
              className="text-left p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)] transition-colors group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-[var(--zippy-text-muted)]">
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4 text-[var(--zippy-primary)]" />
              </div>
              <div className="text-3xl font-bold tabular-nums text-[var(--zippy-text)]">
                {kpi.value}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[var(--zippy-text-muted)]">
                <span className="tabular-nums">{kpi.sub}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--zippy-primary)]" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Real-State Engagement & CMS Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--zippy-border)]">
            <div>
              <h2 className="text-lg font-bold text-[var(--zippy-text)]">
                {lang === 'bn' ? 'সাইট ও রিডিং সারসংক্ষেপ' : 'Site & Reading Summary'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
                {lang === 'bn'
                  ? 'সরাসরি রিয়েল-টাইম স্টেট থেকে গণনা করা হয়েছে'
                  : 'Computed directly from live workspace state'}
              </p>
            </div>
            {canAccessTab(currentRole, 'analytics') && (
              <button
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] text-[var(--zippy-text)] transition-colors whitespace-nowrap shrink-0"
              >
                {lang === 'bn' ? 'অ্যানালিটিক্স দেখুন' : 'Open Analytics'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 py-5 border-b border-[var(--zippy-border)]">
            <div>
              <div className="text-xs text-[var(--zippy-text-muted)] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'পেজ ভিউ' : 'Page Views'}</span>
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {analyticsSummary.totalPageViews}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--zippy-text-muted)] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'বই খোলা হয়েছে' : 'Book Opens'}</span>
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {analyticsSummary.totalBookOpens}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--zippy-text-muted)] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'সমাপ্তির হার' : 'Completion Rate'}</span>
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {analyticsSummary.completionRatePercent}%
              </div>
            </div>
          </div>

          {!hasAnyContent ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'আপনার ড্যাশবোর্ড সম্পূর্ণ পরিচ্ছন্ন অবস্থায় শুরু হয়েছে'
                  : 'Your dashboard starts with zero pre-filled demo data'}
              </p>
              <p className="text-xs text-[var(--zippy-text-muted)] mt-1 max-w-md mx-auto">
                {lang === 'bn'
                  ? 'বই, সিরিজ, আর্টিকেল যোগ করুন অথবা সাইট ম্যানেজার থেকে হেডার, হিরো ও ফুটার কাস্টমাইজ করুন।'
                  : 'Add your first book, series, or article, or configure your header, hero banner, and legal pages in Site Manager.'}
              </p>
              {(canAccessTab(currentRole, 'books') || canAccessTab(currentRole, 'site_customizer')) && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {canAccessTab(currentRole, 'books') && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('books')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] hover:opacity-95 transition-opacity"
                    >
                      {lang === 'bn' ? 'প্রথম বই যোগ করুন' : 'Add First Book'}
                    </button>
                  )}
                  {canAccessTab(currentRole, 'site_customizer') && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('site_customizer')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] transition-colors"
                    >
                      {lang === 'bn' ? 'সাইট ম্যানেজার খুলুন' : 'Open Site Manager'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="pt-4 space-y-3">
              <div className="text-xs font-semibold text-[var(--zippy-text-muted)]">
                {lang === 'bn' ? 'সাম্প্রতিক কন্টেন্ট' : 'Recent Content'}
              </div>
              <div className="divide-y divide-[var(--zippy-border)]">
                {books.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--zippy-text)] truncate">
                        {b.title[lang] || b.title.en || b.slug}
                      </div>
                      <div className="text-xs text-[var(--zippy-text-muted)]">
                        {b.category} · {b.ageGroup} ·{' '}
                        {b.status === 'published'
                          ? lang === 'bn'
                            ? 'পাবলিশড'
                            : 'Published'
                          : lang === 'bn'
                            ? 'ড্রাফট'
                            : 'Draft'}
                      </div>
                    </div>
                    <div className="text-xs tabular-nums text-[var(--zippy-text-muted)] whitespace-nowrap shrink-0">
                      {b.readCount} {lang === 'bn' ? 'বার পড়া' : 'reads'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Site Manager Quick Summary */}
        <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[var(--zippy-border)]">
              <h2 className="text-lg font-bold text-[var(--zippy-text)]">
                {lang === 'bn' ? 'সাইট ম্যানেজার অবস্থা' : 'Site Manager Status'}
              </h2>
              <Sliders className="w-4 h-4 text-[var(--zippy-primary)]" />
            </div>

            <div className="py-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">
                  {lang === 'bn' ? 'সাইটের নাম' : 'Site Name'}
                </span>
                <span className="font-semibold text-[var(--zippy-text)]">
                  {draftConfig.branding.siteName[lang] || draftConfig.branding.siteName.en || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">
                  {lang === 'bn' ? 'পাবলিশ অবস্থা' : 'Config Status'}
                </span>
                <span className="font-semibold text-[var(--zippy-text)]">
                  {hasUnpublishedChanges
                    ? lang === 'bn'
                      ? 'ড্রাফট পরিবর্তন আছে'
                      : 'Draft Pending'
                    : lang === 'bn'
                      ? 'পাবলিশড'
                      : 'Published'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">
                  {lang === 'bn' ? 'হেডার মেনু লিংক' : 'Header Links'}
                </span>
                <span className="font-semibold tabular-nums">
                  {draftConfig.navigation.headerLinks.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">
                  {lang === 'bn' ? 'ফুটার ও লিগ্যাল পেজ' : 'CMS & Legal Pages'}
                </span>
                <span className="font-semibold tabular-nums">
                  {Object.keys(draftConfig.dynamicPages).length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'অপেক্ষমাণ রিভিউ' : 'Pending Reviews'}</span>
                </span>
                <span className="font-semibold tabular-nums">{pendingReviews}</span>
              </div>
            </div>
          </div>

          {canAccessTab(currentRole, 'site_customizer') && (
            <div className="pt-4 border-t border-[var(--zippy-border)] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('site_customizer')}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-surface-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] border border-transparent transition-colors"
              >
                {lang === 'bn' ? 'হেডার ও হেড' : 'Header & Head'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('footer_pages')}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-surface-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] border border-transparent transition-colors"
              >
                {lang === 'bn' ? 'ফুটার ও পেজ' : 'Footer & Pages'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
