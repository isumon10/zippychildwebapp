import React from 'react';
import { BarChart3, Eye, BookOpen, CheckCircle2, Trash2, PlusCircle } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { getRolePermissions } from './rbac';

export function AdminAnalyticsTab() {
  const { analyticsSummary, analyticsEvents, books, currentRole, trackEvent, resetAnalytics } = useContent();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const maxBarValue = Math.max(
    1,
    ...analyticsSummary.eventsByDay.map((d) => Math.max(d.views, d.reads)),
  );

  const handleRecordSampleRealEvent = (type: 'page_view' | 'book_open' | 'book_complete') => {
    trackEvent({
      type,
      path: type === 'page_view' ? '/' : '/reader',
      bookId: books[0]?.id,
      language: lang,
      device: 'desktop',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div>
          <h2 className="text-lg font-bold text-[var(--zippy-text)]">
            {lang === 'bn' ? 'সাইট ও রিডিং অ্যানালিটিক্স' : 'Site & Reading Analytics'}
          </h2>
          <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
            {lang === 'bn'
              ? 'কোনো ফেক সংখ্যা নেই — প্রতিটি মেট্রিক সরাসরি রিয়েল ইভেন্ট ও ডাটা থেকে গণনা হয়'
              : 'Zero fabricated metrics — every count is derived from recorded events and live content state'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleRecordSampleRealEvent('page_view')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
            <span>{lang === 'bn' ? 'পেজ ভিউ লগ করুন' : 'Log Page View'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleRecordSampleRealEvent('book_open')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
            <span>{lang === 'bn' ? 'রিড ইভেন্ট লগ' : 'Log Book Open'}</span>
          </button>
          {perms.canResetAnalytics && analyticsEvents.length > 0 && (
            <button
              type="button"
              onClick={resetAnalytics}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ইভেন্ট ক্লিয়ার' : 'Clear Events'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
          <div className="flex items-center justify-between text-xs text-[var(--zippy-text-muted)]">
            <span>{lang === 'bn' ? 'মোট পেজ ভিউ' : 'Total Page Views'}</span>
            <Eye className="w-4 h-4 text-[var(--zippy-primary)]" />
          </div>
          <div className="text-3xl font-bold tabular-nums mt-2">
            {analyticsSummary.totalPageViews}
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
          <div className="flex items-center justify-between text-xs text-[var(--zippy-text-muted)]">
            <span>{lang === 'bn' ? 'মোট বই ওপেন' : 'Total Book Opens'}</span>
            <BookOpen className="w-4 h-4 text-[var(--zippy-primary)]" />
          </div>
          <div className="text-3xl font-bold tabular-nums mt-2">
            {analyticsSummary.totalBookOpens}
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
          <div className="flex items-center justify-between text-xs text-[var(--zippy-text-muted)]">
            <span>{lang === 'bn' ? 'সম্পূর্ণ পড়া' : 'Completed Reads'}</span>
            <CheckCircle2 className="w-4 h-4 text-[var(--zippy-primary)]" />
          </div>
          <div className="text-3xl font-bold tabular-nums mt-2">
            {analyticsSummary.totalCompletions}
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
          <div className="flex items-center justify-between text-xs text-[var(--zippy-text-muted)]">
            <span>{lang === 'bn' ? 'সমাপ্তির হার' : 'Completion Rate'}</span>
            <BarChart3 className="w-4 h-4 text-[var(--zippy-primary)]" />
          </div>
          <div className="text-3xl font-bold tabular-nums mt-2">
            {analyticsSummary.completionRatePercent}%
          </div>
        </div>
      </div>

      {/* Daily Activity & Top Books */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6">
          <h3 className="text-base font-bold text-[var(--zippy-text)]">
            {lang === 'bn' ? 'দৈনিক ট্রাফিক ও পাঠ কার্যক্রম' : 'Daily Traffic & Reading Activity'}
          </h3>
          {analyticsSummary.eventsByDay.length === 0 ? (
            <div className="py-12 text-center">
              <BarChart3 className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-2" />
              <p className="text-sm font-medium text-[var(--zippy-text)]">
                {lang === 'bn' ? 'এখনো কোনো ট্রাফিক ডাটা রেকর্ড হয়নি' : 'No traffic events recorded yet'}
              </p>
              <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
                {lang === 'bn'
                  ? 'ভিজিটর ও রিডার ইভেন্ট যুক্ত হলে এখানে দৈনিক চার্ট দেখা যাবে।'
                  : 'Daily bar activity appears here as real page views and reads are logged.'}
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {analyticsSummary.eventsByDay.map((day) => (
                <div key={day.date} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-3 font-mono tabular-nums text-[var(--zippy-text-muted)]">
                    {day.date}
                  </div>
                  <div className="col-span-7 flex flex-col gap-1">
                    <div className="h-2.5 rounded-full bg-[var(--zippy-surface-bg)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--zippy-primary)]"
                        style={{ width: `${Math.round((day.views / maxBarValue) * 100)}%` }}
                      />
                    </div>
                    <div className="h-2 rounded-full bg-[var(--zippy-surface-bg)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#331103] dark:bg-[#FAF3E8]/70"
                        style={{ width: `${Math.round((day.reads / maxBarValue) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="col-span-2 text-right tabular-nums text-[var(--zippy-text)]">
                    {day.views} / {day.reads}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Language & Device Breakdown */}
        <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-6">
          <div>
            <h3 className="text-base font-bold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'ভাষা ও ডিভাইস বিভাজন' : 'Language & Device Breakdown'}
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">English (EN)</span>
                <span className="font-semibold tabular-nums">
                  {analyticsSummary.languageSplit.en}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">বাংলা (BN)</span>
                <span className="font-semibold tabular-nums">
                  {analyticsSummary.languageSplit.bn}
                </span>
              </div>
              <div className="pt-3 border-t border-[var(--zippy-border)] flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">Desktop</span>
                <span className="font-semibold tabular-nums">
                  {analyticsSummary.deviceSplit.desktop}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">Mobile</span>
                <span className="font-semibold tabular-nums">
                  {analyticsSummary.deviceSplit.mobile}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--zippy-text-muted)]">Tablet</span>
                <span className="font-semibold tabular-nums">
                  {analyticsSummary.deviceSplit.tablet}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--zippy-border)]">
            <h4 className="text-sm font-bold text-[var(--zippy-text)] mb-2">
              {lang === 'bn' ? 'শীর্ষ পঠিত বই' : 'Top Read Books'}
            </h4>
            {analyticsSummary.topBooks.length === 0 ? (
              <p className="text-xs text-[var(--zippy-text-muted)]">
                {lang === 'bn'
                  ? 'এখনো কোনো বই পড়ার রেকর্ড নেই।'
                  : 'No book read records yet.'}
              </p>
            ) : (
              <div className="space-y-2">
                {analyticsSummary.topBooks.map((item) => (
                  <div key={item.bookId} className="flex items-center justify-between text-xs">
                    <span className="truncate text-[var(--zippy-text)] pr-2">{item.title}</span>
                    <span className="tabular-nums font-semibold shrink-0">
                      {item.opens}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
