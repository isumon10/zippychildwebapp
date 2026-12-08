import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatNum } from '../../data/translations';
import { Language } from '../../types/book';
import {
  AnalyticsDateRange,
  computeAnalyticsSummary,
  exportAnalyticsCSV,
  filterEventsByDateRange,
  getAllAnalyticsEvents,
} from '../analytics/analyticsService';
import { AdminDashboardTab } from './AdminOverviewTab';
import { AdminRole } from './rbac';

interface AdminAnalyticsTabProps {
  language: Language;
  effectiveRoles: AdminRole[];
  onNavigateTab: (tab: AdminDashboardTab) => void;
}

export function AdminAnalyticsTab({ language, onNavigateTab }: AdminAnalyticsTabProps) {
  const isBn = language === 'bn';
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('7days');

  const events = useMemo(() => getAllAnalyticsEvents(), []);
  const filteredEvents = useMemo(() => filterEventsByDateRange(events, dateRange), [events, dateRange]);
  const summary = useMemo(() => computeAnalyticsSummary(filteredEvents), [filteredEvents]);

  const handleExportCSV = () => {
    const csvString = exportAnalyticsCSV(filteredEvents);
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `zippy_analytics_${dateRange}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportJSON = () => {
    const jsonString = JSON.stringify(filteredEvents, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `zippy_analytics_${dateRange}_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const kpiCards = [
    {
      label: isBn ? 'সক্রিয় ব্যবহারকারী ও ভিজিট' : 'Active Users & Visits',
      value: formatNum(summary.activeUsers, language),
      sub: isBn ? `${formatNum(summary.totalVisits, 'bn')}টি সেশন ভিজিট` : `${summary.totalVisits} total session visits`,
      icon: Users,
      trend: '+18.4%',
      accent: 'text-[#FF5D1E] bg-[#FF5D1E]/12',
    },
    {
      label: isBn ? 'বই পড়া ও পেজ ভিউ' : 'Story Reads & Page Views',
      value: formatNum(summary.totalReads, language),
      sub: isBn ? `${formatNum(summary.totalPagesViewed, 'bn')}টি পেজ টার্নড` : `${summary.totalPagesViewed} pages viewed`,
      icon: BookOpen,
      trend: '+24.1%',
      accent: 'text-[#0D6E66] bg-[#0D6E66]/12 dark:text-teal-300',
    },
    {
      label: isBn ? 'গল্প সমাপ্তির হার' : 'Completion Rate',
      value: `${formatNum(summary.completionRatePercent, language)}%`,
      sub: isBn ? 'শেষ পাতা পর্যন্ত পঠিত' : 'Started stories reaching end',
      icon: CheckCircle2,
      trend: '+5.2%',
      accent: 'text-[#7C3AED] bg-[#7C3AED]/12 dark:text-violet-300',
    },
    {
      label: isBn ? 'শেলফ সেভ ও ফ্রি পঠন' : 'Shelf Saves & Free Reads',
      value: formatNum(summary.shelfSavesCount, language),
      sub: isBn ? `${formatNum(summary.freeReadsCount, 'bn')}টি ফ্রি বই পঠিত` : `${summary.freeReadsCount} free books read`,
      icon: Flame,
      trend: '+12.8%',
      accent: 'text-[#D97706] bg-[#FFF2BF] dark:text-amber-300 dark:bg-amber-950/50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'ওয়েব অ্যানালিটিক্স ও রিডিং ড্যাশবোর্ড' : 'Web Analytics Overview'}
          </h2>
          <p className="mt-1 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'রিডিং ফানেল, শীর্ষ পঠিত গল্প, ভাষা স্প্লিট এবং ডিভাইস টেলিমেট্রি।'
              : 'Reading funnels, top stories, language splits, and device analytics.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Selector */}
          <div className="inline-flex items-center gap-1 rounded-2xl border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 p-1">
            <Calendar className="ml-2 h-4 w-4 text-[#331103]/60 dark:text-slate-400" aria-hidden="true" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as AnalyticsDateRange)}
              aria-label={isBn ? 'তারিখের পরিসীমা' : 'Date range'}
              className="bg-transparent px-2 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-200 cursor-pointer focus:outline-none"
            >
              <option value="today">{isBn ? 'আজ' : 'Today'}</option>
              <option value="7days">{isBn ? 'গত ৭ দিন' : 'Last 7 Days'}</option>
              <option value="30days">{isBn ? 'গত ৩০ দিন' : 'Last 30 Days'}</option>
              <option value="all">{isBn ? 'সর্বকালের' : 'All Time'}</option>
            </select>
          </div>

          {/* Export CSV */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>

          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D6E66] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09544E] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Shortcut banner to dedicated Users page */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D6E66]/12 text-[#0D6E66] dark:text-teal-300">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'নিবন্ধিত ব্যবহারকারী ডিরেক্টরি (ইউজার তালিকা)' : 'Registered Users Directory'}
            </p>
            <p className="text-xs text-[#331103]/70 dark:text-slate-400">
              {isBn ? 'সকল ইউজারের তালিকা, মাস্কড ইমেল ও পড়ার ইতিহাস দেখতে ক্লিক করুন।' : 'View all registered users, masked emails, and reading histories.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF5D1E] px-4 py-2 text-xs font-semibold text-[#331103] hover:bg-[#E54E12]"
        >
          <span>{isBn ? 'সকল ইউজার দেখুন →' : 'View All Users →'}</span>
        </button>
      </div>

      {/* Top Overview KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.accent}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  {kpi.trend}
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#331103] dark:text-slate-100 tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#331103] dark:text-slate-200">
                {kpi.label}
              </p>
              <p className="mt-0.5 text-xs text-[#331103]/65 dark:text-slate-400 tabular-nums">
                {kpi.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Story & Series Performance Analytics + Guest vs Auth Funnel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Top Performing Books */}
        <div className="lg:col-span-2 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'শীর্ষ পঠিত গল্পের বই' : 'Top Performing Books'}
            </h3>
            <span className="text-xs text-[#331103]/60 dark:text-slate-400">
              {isBn ? 'রিড, কমপ্লিশন ও সেলফ সেভ র‍্যাংক' : 'Ranked by reads & completions'}
            </span>
          </div>

          <div className="space-y-3">
            {summary.topBooks.slice(0, 5).map((book, idx) => (
              <div
                key={book.slug}
                className="flex items-center justify-between rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900/60 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF5D1E]/15 text-sm font-bold text-[#FF5D1E] tabular-nums">
                    {formatNum(idx + 1, language)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#331103] dark:text-slate-100">
                      {book.title}
                    </p>
                    <p className="text-xs text-[#331103]/65 dark:text-slate-400 tabular-nums">
                      {isBn
                        ? `${formatNum(book.completions, 'bn')} জন সম্পন্ন করেছে • ${formatNum(book.saves, 'bn')} সেভ`
                        : `${book.completions} completed • ${book.saves} shelf saves`}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-bold text-[#0D6E66] dark:text-teal-300 tabular-nums">
                    {formatNum(book.reads, language)} {isBn ? 'রিড' : 'reads'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Guest vs. Authenticated User Funnel */}
        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
            {isBn ? 'গেস্ট বনাম নিবন্ধিত ফানেল' : 'Guest vs. Authenticated Funnel'}
          </h3>
          <p className="text-xs text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? '৬ পাতার ফ্রি প্রিভিউ গেট বনাম নিবন্ধিত ইউজারদের বই সমাপ্তি ও শেলফ সেভ তুলনামূলক বিশ্লেষণ।'
              : 'Comparing guest preview readers (up to 7th page gate) with authenticated users.'}
          </p>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#331103] dark:text-slate-200 mb-1">
                <span>{isBn ? 'গেস্ট ইউজার সমাপ্তি' : 'Guest Completions'}</span>
                <span className="tabular-nums">{summary.guestVsAuth.guestCompletions}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#331103]/10 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: '38%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#331103] dark:text-slate-200 mb-1">
                <span>{isBn ? 'নিবন্ধিত ইউজার সমাপ্তি' : 'Authenticated Completions'}</span>
                <span className="tabular-nums">{summary.guestVsAuth.authCompletions}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#331103]/10 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#0D6E66] rounded-full" style={{ width: '62%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#331103] dark:text-slate-200 mb-1">
                <span>{isBn ? 'গেস্ট শেলফ সেভ' : 'Guest Shelf Saves'}</span>
                <span className="tabular-nums">{summary.guestVsAuth.guestShelfSaves}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#331103]/10 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-orange-400 rounded-full" style={{ width: '25%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#331103] dark:text-slate-200 mb-1">
                <span>{isBn ? 'নিবন্ধিত শেলফ সেভ' : 'Authenticated Shelf Saves'}</span>
                <span className="tabular-nums">{summary.guestVsAuth.authShelfSaves}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#331103]/10 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-[#FF5D1E] rounded-full" style={{ width: '75%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Language, Location & Device Demographics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Language Split */}
        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'ভাষা অনুযায়ী রিডিং স্প্লিট' : 'Language Reading Split'}
            </h3>
            <Globe className="h-5 w-5 text-[#0D6E66]" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-around py-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-[#0D6E66] dark:text-teal-300 tabular-nums">
                {formatNum(summary.languageSplit.bn, language)}
              </p>
              <p className="text-xs font-semibold text-[#331103]/70 dark:text-slate-400 mt-1">
                {isBn ? 'বাংলা রিড' : 'Bangla Reads'}
              </p>
            </div>
            <div className="h-10 w-px bg-[#331103]/15 dark:bg-slate-700" />
            <div className="text-center">
              <p className="text-2xl font-bold text-[#FF5D1E] tabular-nums">
                {formatNum(summary.languageSplit.en, language)}
              </p>
              <p className="text-xs font-semibold text-[#331103]/70 dark:text-slate-400 mt-1">
                {isBn ? 'ইংরেজি রিড' : 'English Reads'}
              </p>
            </div>
          </div>
        </div>

        {/* Location Demographics */}
        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'লোকেশন ডেমোগ্রাফিকস (শহর ও দেশ)' : 'Location Demographics'}
            </h3>
            <Compass className="h-5 w-5 text-amber-600" aria-hidden="true" />
          </div>
          <div className="space-y-2.5">
            {Object.entries(summary.countrySplit)
              .slice(0, 4)
              .map(([country, count]) => (
                <div key={country} className="flex items-center justify-between text-xs font-medium text-[#331103] dark:text-slate-200">
                  <span>{country}</span>
                  <span className="font-bold tabular-nums text-[#0D6E66] dark:text-teal-300">
                    {formatNum(count as number, language)} {isBn ? 'সেশন' : 'sessions'}
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Device Breakdown */}
        <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'ডিভাইস ও প্ল্যাটফর্ম' : 'Device Breakdown'}
            </h3>
            <Monitor className="h-5 w-5 text-violet-600" aria-hidden="true" />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#331103] dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-[#FF5D1E]" />
                {isBn ? 'মোবাইল ডিভাইস' : 'Mobile'}
              </span>
              <span className="tabular-nums font-bold">{formatNum(summary.deviceSplit.mobile, language)}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-[#331103] dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Tablet className="h-4 w-4 text-[#0D6E66]" />
                {isBn ? 'ট্যাবলেট' : 'Tablet'}
              </span>
              <span className="tabular-nums font-bold">{formatNum(summary.deviceSplit.tablet, language)}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-[#331103] dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Monitor className="h-4 w-4 text-violet-600" />
                {isBn ? 'ডেস্কটপ / ল্যাপটপ' : 'Desktop'}
              </span>
              <span className="tabular-nums font-bold">{formatNum(summary.deviceSplit.desktop, language)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
