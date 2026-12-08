import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  Globe,
  Search,
  Smartphone,
  Tablet,
  Monitor,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatNum } from '../../data/translations';
import { Language } from '../../types/book';
import { RegisteredUserProfile, getRegisteredUsers } from '../analytics/analyticsService';
import { AdminRole, hasAnyAdminPermission } from './rbac';

interface AdminUsersTabProps {
  language: Language;
  effectiveRoles: AdminRole[];
}

export function AdminUsersTab({ language, effectiveRoles }: AdminUsersTabProps) {
  const isBn = language === 'bn';
  const registeredUsers = useMemo(() => getRegisteredUsers(), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [langFilter, setLangFilter] = useState<string>('all');

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [revealedEmails, setRevealedEmails] = useState<Record<string, boolean>>({});
  const [selectedUserForDrawer, setSelectedUserForDrawer] = useState<RegisteredUserProfile | null>(null);

  const canRevealEmail = useMemo(
    () => hasAnyAdminPermission(effectiveRoles, 'rbac:manage') || effectiveRoles.includes('super_admin'),
    [effectiveRoles]
  );

  const toggleRevealEmail = (userId: string) => {
    if (!canRevealEmail) return;
    setRevealedEmails((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const countriesList = useMemo(() => {
    const set = new Set(registeredUsers.map((u) => u.country));
    return Array.from(set);
  }, [registeredUsers]);

  const filteredUsers = useMemo(() => {
    return registeredUsers.filter((usr) => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchesName = usr.name.toLowerCase().includes(q);
        const matchesEmail = usr.email.toLowerCase().includes(q) || usr.maskedEmail.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail) return false;
      }
      if (deviceFilter !== 'all' && usr.deviceType !== deviceFilter) return false;
      if (countryFilter !== 'all' && usr.country !== countryFilter) return false;
      if (langFilter !== 'all' && usr.preferredLanguage !== langFilter) return false;
      return true;
    });
  }, [registeredUsers, searchQuery, deviceFilter, countryFilter, langFilter]);

  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredUsers.slice(start, start + rowsPerPage);
  }, [filteredUsers, currentPage, rowsPerPage]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
              isBn ? 'font-bangla' : ''
            }`}
          >
            {isBn ? 'নিবন্ধিত ব্যবহারকারী তালিকা (ইউজার ডিরেক্টরি)' : 'Registered Users Directory'}
          </h2>
          <p className="mt-1 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'নিরাপদ মাস্কড ইমেল, ডিভাইস, লোকেশন এবং পড়ার ইতিহাস পর্যালোচনা করুন।'
              : 'Secure masked emails, user activity tracking, and device & location demographics.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200">
          <Users className="h-4 w-4 text-[#FF5D1E]" />
          <span>
            {isBn ? `মোট ইউজার: ${formatNum(registeredUsers.length, 'bn')}` : `Total Users: ${registeredUsers.length}`}
          </span>
        </div>
      </div>

      {/* Search & Filters Card */}
      <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#331103]/50 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={isBn ? 'নাম বা ইমেল দিয়ে খুঁজুন...' : 'Search name or email...'}
              className="w-full rounded-xl border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 pl-9 text-xs font-normal text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:outline-none"
            />
          </div>

          {/* Device Filter */}
          <div className="relative">
            <select
              value={deviceFilter}
              onChange={(e) => {
                setDeviceFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label={isBn ? 'ডিভাইস ফিল্টার' : 'Device filter'}
              className="w-full rounded-xl border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-medium text-[#331103] dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">{isBn ? 'সকল ডিভাইস' : 'All Devices'}</option>
              <option value="mobile">{isBn ? 'মোবাইল' : 'Mobile'}</option>
              <option value="tablet">{isBn ? 'ট্যাবলেট' : 'Tablet'}</option>
              <option value="desktop">{isBn ? 'ডেস্কটপ' : 'Desktop'}</option>
            </select>
          </div>

          {/* Country Filter */}
          <div className="relative">
            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label={isBn ? 'দেশ ফিল্টার' : 'Country filter'}
              className="w-full rounded-xl border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-medium text-[#331103] dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">{isBn ? 'সকল দেশ' : 'All Countries'}</option>
              {countriesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Language Filter */}
          <div className="relative">
            <select
              value={langFilter}
              onChange={(e) => {
                setLangFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label={isBn ? 'ভাষা ফিল্টার' : 'Language filter'}
              className="w-full rounded-xl border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-medium text-[#331103] dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">{isBn ? 'সকল ভাষা' : 'All Languages'}</option>
              <option value="bn">বাংলা (Bangla)</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Activity Table */}
      <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#331103]/10 dark:border-slate-700 text-xs font-bold text-[#331103]/70 dark:text-slate-400">
                <th className="py-3 px-4">{isBn ? 'নাম ও ইমেল' : 'Name & Email'}</th>
                <th className="py-3 px-4">{isBn ? 'ডিভাইস' : 'Device'}</th>
                <th className="py-3 px-4">{isBn ? 'লোকেশন (শহর, দেশ)' : 'Location (City, Country)'}</th>
                <th className="py-3 px-4">{isBn ? 'ভাষা' : 'Language'}</th>
                <th className="py-3 px-4">{isBn ? 'বই পঠিত' : 'Completed'}</th>
                <th className="py-3 px-4">{isBn ? 'মাই শেলফ' : 'My Shelf'}</th>
                <th className="py-3 px-4 text-right">{isBn ? 'কার্যক্রম' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#331103]/8 dark:divide-slate-800 text-xs">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#331103]/60 dark:text-slate-400">
                    {isBn ? 'কোনো ব্যবহারকারী পাওয়া যায়নি।' : 'No matching users found.'}
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((usr) => {
                  const isRevealed = Boolean(revealedEmails[usr.id]);
                  return (
                    <tr
                      key={usr.id}
                      className="hover:bg-[#FAF7EE]/60 dark:hover:bg-slate-900/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#331103] dark:text-slate-100">{usr.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-xs text-[#331103]/70 dark:text-slate-300">
                            {isRevealed ? usr.email : usr.maskedEmail}
                          </span>
                          {canRevealEmail && (
                            <button
                              type="button"
                              onClick={() => toggleRevealEmail(usr.id)}
                              aria-label={isRevealed ? 'Hide email' : 'Reveal email'}
                              className="inline-flex h-5 w-5 items-center justify-center rounded text-[#0D6E66] hover:bg-[#0D6E66]/10 cursor-pointer"
                              title={isRevealed ? (isBn ? 'লুকান' : 'Hide') : (isBn ? 'রিভিল করুন' : 'Reveal')}
                            >
                              {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#331103]/80 dark:text-slate-300 capitalize">
                        {usr.deviceType}
                      </td>
                      <td className="py-3.5 px-4 text-[#331103]/80 dark:text-slate-300">
                        {usr.city}, {usr.country}
                      </td>
                      <td className="py-3.5 px-4 font-semibold uppercase text-[#0D6E66] dark:text-teal-300">
                        {usr.preferredLanguage}
                      </td>
                      <td className="py-3.5 px-4 font-bold tabular-nums text-[#FF5D1E]">
                        {formatNum(usr.booksCompletedCount, language)}
                      </td>
                      <td className="py-3.5 px-4 font-bold tabular-nums text-[#331103] dark:text-slate-200">
                        {formatNum(usr.shelfCount, language)} / {formatNum(10, language)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUserForDrawer(usr)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#331103]/8 dark:bg-slate-700 px-3 py-1.5 font-semibold text-[#331103] dark:text-slate-100 hover:bg-[#FF5D1E] hover:text-white cursor-pointer transition-colors"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{isBn ? 'ডিটেইলস' : 'Details'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#331103]/10 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-2 text-[#331103]/70 dark:text-slate-400">
            <span>
              {isBn
                ? `Showing ${formatNum((currentPage - 1) * rowsPerPage + 1, 'bn')}–${formatNum(
                    Math.min(currentPage * rowsPerPage, filteredUsers.length),
                    'bn'
                  )} of ${formatNum(filteredUsers.length, 'bn')} users`
                : `Showing ${(currentPage - 1) * rowsPerPage + 1}–${Math.min(
                    currentPage * rowsPerPage,
                    filteredUsers.length
                  )} of ${filteredUsers.length} users`}
            </span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label={isBn ? 'প্রতি পৃষ্ঠায় সারি' : 'Rows per page'}
              className="rounded-lg border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 px-2 py-1 font-semibold text-[#331103] dark:text-slate-200 cursor-pointer focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 rounded-lg border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-semibold text-[#331103] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{isBn ? 'পূর্ববর্তী' : 'Prev'}</span>
            </button>
            <span className="px-3 font-bold text-[#331103] dark:text-slate-200 tabular-nums">
              {formatNum(currentPage, language)} / {formatNum(totalPages, language)}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-semibold text-[#331103] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* User Reading Detail Drawer / Modal */}
      {selectedUserForDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 backdrop-blur-xs p-2 sm:p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg h-full max-h-[90dvh] rounded-3xl border-2 border-[#331103]/20 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 shadow-2xl flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#331103]/10 dark:border-slate-700 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#331103] dark:text-slate-100">
                  {selectedUserForDrawer.name}
                </h3>
                <p className="font-mono text-xs text-[#331103]/60 dark:text-slate-400 mt-0.5">
                  {revealedEmails[selectedUserForDrawer.id]
                    ? selectedUserForDrawer.email
                    : selectedUserForDrawer.maskedEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserForDrawer(null)}
                className="rounded-full p-1.5 text-[#331103]/70 hover:bg-[#331103]/10 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#FAF7EE] dark:bg-slate-900 p-3">
                  <p className="text-[#331103]/60 dark:text-slate-400">{isBn ? 'লোকেশন' : 'Location'}</p>
                  <p className="font-bold text-[#331103] dark:text-slate-200 mt-1">
                    {selectedUserForDrawer.city}, {selectedUserForDrawer.country}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7EE] dark:bg-slate-900 p-3">
                  <p className="text-[#331103]/60 dark:text-slate-400">{isBn ? 'ডিভাইস' : 'Device'}</p>
                  <p className="font-bold text-[#331103] dark:text-slate-200 mt-1 capitalize">
                    {selectedUserForDrawer.deviceType}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7EE] dark:bg-slate-900 p-3">
                  <p className="text-[#331103]/60 dark:text-slate-400">{isBn ? 'সম্পন্ন বই' : 'Books Completed'}</p>
                  <p className="font-bold text-[#FF5D1E] mt-1 tabular-nums">
                    {formatNum(selectedUserForDrawer.booksCompletedCount, language)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7EE] dark:bg-slate-900 p-3">
                  <p className="text-[#331103]/60 dark:text-slate-400">{isBn ? 'মাই শেলফ' : 'My Shelf Count'}</p>
                  <p className="font-bold text-[#0D6E66] dark:text-teal-300 mt-1 tabular-nums">
                    {formatNum(selectedUserForDrawer.shelfCount, language)} / {formatNum(10, language)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100 mb-2">
                  {isBn ? 'সাম্প্রতিক পঠিত গল্পসমূহ' : 'Recent Stories Read'}
                </h4>
                {selectedUserForDrawer.recentStories.length === 0 ? (
                  <p className="text-xs text-[#331103]/60 dark:text-slate-400">
                    {isBn ? 'কোনো সাম্প্রতিক ইতিহাস নেই।' : 'No recent reading history recorded.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedUserForDrawer.recentStories.map((story, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3 text-xs"
                      >
                        <span className="font-semibold text-[#331103] dark:text-slate-200 truncate">
                          {story.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            story.completed
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {story.completed ? (isBn ? 'সম্পন্ন' : 'Completed') : (isBn ? 'পঠনরত' : 'Reading')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-[#331103]/10 dark:border-slate-700 pt-4 text-right">
              <button
                type="button"
                onClick={() => setSelectedUserForDrawer(null)}
                className="rounded-xl bg-[#331103] dark:bg-[#FF5D1E] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#331103] cursor-pointer"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
