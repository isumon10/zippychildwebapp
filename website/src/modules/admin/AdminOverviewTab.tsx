import React from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  Layers,
  Users,
} from 'lucide-react';
import { formatNum } from '../../data/translations';
import { BlogPost, Book, Language, Series } from '../../types/book';
import { SiteConfig } from '../../types/siteConfig';

export type AdminDashboardTab =
  | 'overview'
  | 'review'
  | 'books'
  | 'series'
  | 'articles'
  | 'site'
  | 'team'
  | 'analytics'
  | 'users';

interface AdminOverviewTabProps {
  language: Language;
  books: Book[];
  series: Series[];
  articles: BlogPost[];
  siteConfigDraft?: SiteConfig | null;
  teamCount: number;
  onNavigateTab: (tab: AdminDashboardTab) => void;
}

export function AdminOverviewTab({
  language,
  books,
  series,
  articles,
  siteConfigDraft,
  teamCount,
  onNavigateTab,
}: AdminOverviewTabProps) {
  const isBn = language === 'bn';

  const publishedBooksCount = books.filter((b) => (b.status || 'published') === 'published').length;
  const publishedSeriesCount = series.filter((s) => (s.status || 'published') === 'published').length;
  const publishedArticlesCount = articles.filter(
    (a) => (a.status || 'published') === 'published'
  ).length;

  const pendingQueueCount =
    books.filter((b) => b.status === 'pending_review' || b.status === 'delete_requested').length +
    series.filter((s) => s.status === 'pending_review' || s.status === 'delete_requested').length +
    articles.filter((a) => a.status === 'pending_review' || a.status === 'delete_requested').length +
    (siteConfigDraft &&
    (siteConfigDraft.status === 'pending_review' || siteConfigDraft.status === 'delete_requested')
      ? 1
      : 0);

  const stats = [
    {
      key: 'books' as AdminDashboardTab,
      label: isBn ? 'গল্পের বই' : 'Storybooks',
      value: books.length,
      sub: isBn
        ? `${formatNum(publishedBooksCount, 'bn')}টি প্রকাশিত`
        : `${publishedBooksCount} published`,
      icon: BookOpen,
      accent: 'text-[#FF5D1E] bg-[#FF5D1E]/12',
    },
    {
      key: 'series' as AdminDashboardTab,
      label: isBn ? 'গল্পের সিরিজ' : 'Story Series',
      value: series.length,
      sub: isBn
        ? `${formatNum(publishedSeriesCount, 'bn')}টি প্রকাশিত`
        : `${publishedSeriesCount} published`,
      icon: Layers,
      accent: 'text-[#0D6E66] bg-[#0D6E66]/12 dark:text-teal-300',
    },
    {
      key: 'articles' as AdminDashboardTab,
      label: isBn ? 'আর্টিকেল' : 'Articles',
      value: articles.length,
      sub: isBn
        ? `${formatNum(publishedArticlesCount, 'bn')}টি প্রকাশিত`
        : `${publishedArticlesCount} published`,
      icon: FileText,
      accent: 'text-[#7C3AED] bg-[#7C3AED]/12 dark:text-violet-300',
    },
    {
      key: 'review' as AdminDashboardTab,
      label: isBn ? 'পর্যালোচনা কিউ' : 'Review Queue',
      value: pendingQueueCount,
      sub:
        pendingQueueCount > 0
          ? isBn
            ? 'অনুমোদনের অপেক্ষায়'
            : 'Awaiting Super Admin review'
          : isBn
            ? 'সব কন্টেন্ট হালনাগাদ'
            : 'All caught up',
      icon: ClipboardCheck,
      accent:
        pendingQueueCount > 0
          ? 'text-[#D97706] bg-[#FFF2BF] dark:text-amber-300 dark:bg-amber-950/50'
          : 'text-[#0D6E66] bg-[#0D6E66]/12 dark:text-teal-300',
    },
  ];

  const recentChangesRequested = [
    ...books
      .filter((b) => b.status === 'changes_requested')
      .map((b) => ({
        id: b.id,
        title: b.title[language] || b.title.en,
        kind: isBn ? 'বই' : 'Book',
        note: b.reviewNote,
        tab: 'books' as AdminDashboardTab,
      })),
    ...series
      .filter((s) => s.status === 'changes_requested')
      .map((s) => ({
        id: s.id,
        title: s.name[language] || s.name.en,
        kind: isBn ? 'সিরিজ' : 'Series',
        note: s.reviewNote,
        tab: 'series' as AdminDashboardTab,
      })),
    ...articles
      .filter((a) => a.status === 'changes_requested')
      .map((a) => ({
        id: a.id,
        title: a.title[language] || a.title.en,
        kind: isBn ? 'আর্টিকেল' : 'Article',
        note: a.reviewNote,
        tab: 'articles' as AdminDashboardTab,
      })),
    ...(siteConfigDraft && siteConfigDraft.status === 'changes_requested'
      ? [
          {
            id: siteConfigDraft.id || 'site-config',
            title: isBn ? 'সাইট ও থিম কাস্টমাইজার' : 'Site & Theme Customizer',
            kind: isBn ? 'সাইট ও থিম' : 'Site & Theme',
            note: siteConfigDraft.reviewNote,
            tab: 'site' as AdminDashboardTab,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2
          className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
            isBn ? 'font-bangla' : ''
          }`}
        >
          {isBn ? 'কন্টেন্ট ওয়ার্কস্পেস ওভারভিউ' : 'CMS Workspace Overview'}
        </h2>
        <p className="mt-1 text-sm text-[#331103]/70 dark:text-slate-400">
          {isBn
            ? 'গল্পের বই, সিরিজ, আর্টিকেল এবং টিম অনুমতি এক জায়গা থেকে পরিচালনা করুন।'
            : 'Manage bilingual storybooks, ordered series, parenting articles, and editorial approvals.'}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.key}
              type="button"
              onClick={() => onNavigateTab(stat.key)}
              className="group cursor-pointer rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 text-left transition-colors hover:border-[#FF5D1E]"
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="h-4 w-4 text-[#331103]/35 dark:text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF5D1E]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-4 text-3xl font-bold text-[#331103] dark:text-slate-100 tabular-nums">
                {formatNum(stat.value, language)}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#331103] dark:text-slate-200">
                {stat.label}
              </p>
              <p className="mt-0.5 text-xs text-[#331103]/65 dark:text-slate-400 tabular-nums">
                {stat.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quick Editorial Shortcuts + Team Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'টিম ও ভূমিকা ব্যবস্থাপনা' : 'Editorial Team & Roles'}
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#331103]/8 dark:bg-slate-700 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-200 tabular-nums">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {formatNum(teamCount, language)} {isBn ? 'সদস্য' : 'members'}
            </span>
          </div>
          <p className="text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'Email বা Gmail ঠিকানা ব্যবহার করে Book Manager, Series Manager ও Article Manager যুক্ত করুন।'
              : 'Assign whitelisted Email or Gmail addresses to Book Manager, Series Manager, or Article Manager roles.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('team')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-4 py-2 text-xs font-semibold text-white dark:text-[#331103] hover:opacity-90"
            >
              <span>{isBn ? 'টিম ও রোল পরিচালনা করুন' : 'Open Team & Roles'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('site')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#331103]/20 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
            >
              <span>{isBn ? 'সাইট ও থিম কাস্টমাইজার' : 'Site & Theme Customizer'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-3">
          <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
            {isBn ? 'সংশোধনের জন্য ফেরত পাঠানো কন্টেন্ট' : 'Returned for Changes'}
          </h3>
          {recentChangesRequested.length === 0 ? (
            <p className="text-sm text-[#331103]/65 dark:text-slate-400">
              {isBn
                ? 'এই মুহূর্তে সংশোধনের অপেক্ষায় কোনো কন্টেন্ট নেই।'
                : 'No items are currently flagged for editorial revisions.'}
            </p>
          ) : (
            <div className="space-y-2">
              {recentChangesRequested.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900/60 p-3 text-left hover:border-[#FF5D1E]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#331103] dark:text-slate-100">
                      {item.title}
                    </p>
                    {item.note && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#B45309] dark:text-amber-300">
                        {item.note}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFF2BF] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                    {item.kind}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
