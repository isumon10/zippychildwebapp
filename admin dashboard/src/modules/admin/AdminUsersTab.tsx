import React, { useState } from 'react';
import { Users, Plus, Eye, EyeOff, Trash2, ShieldAlert, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { getRolePermissions, maskEmail } from './rbac';

const PAGE_SIZE = 10;

export function AdminUsersTab() {
  const { users, currentRole, addUser, toggleUserStatus, deleteUser } = useContent();
  const { lang } = useLanguage();
  const perms = getRolePermissions(currentRole);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [prefLang, setPrefLang] = useState<'en' | 'bn'>('en');
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleToggleReveal = (id: string) => {
    if (!perms.canRevealUserEmail) {
      setPermissionNotice(
        lang === 'bn'
          ? 'সম্পূর্ণ ইমেইল দেখার অনুমতি কেবল Super Admin রোলের রয়েছে।'
          : 'Only Super Admin role has permission to reveal full user email addresses.',
      );
      return;
    }
    setPermissionNotice(null);
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addUser({
      name: name.trim(),
      email: email.trim(),
      preferredLanguage: prefLang,
      booksSaved: 0,
      storiesRead: 0,
      status: 'active',
    });
    setName('');
    setEmail('');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={lang === 'bn' ? 'ইউজার খুঁজুন...' : 'Search users...'}
            className="px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] w-60"
          />
          <span className="text-xs text-[var(--zippy-text-muted)] tabular-nums">
            {filtered.length} {lang === 'bn' ? 'জন ইউজার' : 'users'}
          </span>
        </div>

        {perms.canManageReaderUsers && (
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ইউজার যোগ করুন' : 'Add User'}</span>
          </button>
        )}
      </div>

      {permissionNotice && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{permissionNotice}</span>
          </div>
          <button type="button" onClick={() => setPermissionNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isAddOpen && perms.canManageReaderUsers && (
        <form
          onSubmit={handleAddUser}
          className="rounded-2xl border border-[var(--zippy-primary)]/40 bg-[var(--zippy-card-bg)] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'নাম' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'ইমেইল' : 'Email'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'পছন্দের ভাষা' : 'Language'}
            </label>
            <select
              value={prefLang}
              onChange={(e) => setPrefLang(e.target.value as 'en' | 'bn')}
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              {lang === 'bn' ? 'সেভ' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {paginated.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Users className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'এখনো কোনো ইউজার নেই' : 'No user accounts recorded yet'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'মাস্কড ইমেইল ও পারমিশন-গেটেড রিভিলসহ ইউজার তালিকা এখানে প্রদর্শিত হবে।'
                : 'Registered reader accounts appear here with masked emails and RBAC click-to-reveal.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--zippy-surface-bg)] text-xs text-[var(--zippy-text-muted)]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'নাম' : 'User'}</th>
                    <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'ইমেইল (মাস্কড)' : 'Email (Masked)'}</th>
                    <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'ভাষা' : 'Lang'}</th>
                    <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                    {perms.canManageReaderUsers && (
                      <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--zippy-border)]">
                  {paginated.map((u) => {
                    const isRevealed = Boolean(revealedIds[u.id] && perms.canRevealUserEmail);
                    return (
                      <tr key={u.id} className="hover:bg-[var(--zippy-surface-bg)]/40">
                        <td className="py-3 px-4 font-medium text-[var(--zippy-text)]">{u.name}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 font-mono text-xs">
                            <span>{isRevealed ? u.email : maskEmail(u.email)}</span>
                            <button
                              type="button"
                              onClick={() => handleToggleReveal(u.id)}
                              className="p-1 rounded-md text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)]"
                              title={
                                perms.canRevealUserEmail
                                  ? 'Click to reveal/hide email'
                                  : 'Super Admin required'
                              }
                            >
                              {isRevealed ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs uppercase">{u.preferredLanguage}</td>
                        <td className="py-3 px-4 text-xs">
                          {perms.canManageReaderUsers ? (
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(u.id)}
                              className={`font-semibold ${
                                u.status === 'active'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {u.status === 'active' ? 'Active' : 'Suspended'}
                            </button>
                          ) : (
                            <span
                              className={`font-semibold ${
                                u.status === 'active'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {u.status === 'active' ? 'Active' : 'Suspended'}
                            </span>
                          )}
                        </td>
                        {perms.canManageReaderUsers && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => deleteUser(u.id)}
                              className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--zippy-border)] text-xs">
                <span className="tabular-nums text-[var(--zippy-text-muted)]">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-[var(--zippy-border)] disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-[var(--zippy-border)] disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
