import React, { useState } from 'react';
import { Lock, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { Language } from '../../types/book';
import { adminFetch } from './api';
import {
  AdminRole,
  AdminTeamMember,
  DEMO_SWITCHABLE_ROLES,
  FUTURE_COMMERCE_ROLES,
  getAdminRoleLabel,
} from './rbac';

interface AdminTeamTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  currentUserEmail?: string;
  team: AdminTeamMember[];
  onTeamUpdated: (nextTeam: AdminTeamMember[]) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

export function AdminTeamTab({
  language,
  token,
  previewRole,
  currentUserEmail,
  team,
  onTeamUpdated,
  onFeedback,
  onUnauthorized,
}: AdminTeamTabProps) {
  const isBn = language === 'bn';

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<AdminRole[]>(['book_manager']);
  const [busy, setBusy] = useState(false);

  const toggleRole = (role: AdminRole) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      onFeedback(
        'error',
        isBn ? 'সঠিক Email বা Gmail ঠিকানা দিন।' : 'Please enter a valid Email or Gmail address.'
      );
      return;
    }
    if (selectedRoles.length === 0) {
      onFeedback(
        'error',
        isBn ? 'অন্তত একটি ভূমিকা নির্বাচন করুন।' : 'Select at least one role.'
      );
      return;
    }

    setBusy(true);
    try {
      const data = await adminFetch<{ team: AdminTeamMember[] }>('/api/admin/team', {
        method: 'POST',
        token,
        previewRole,
        onUnauthorized,
        body: JSON.stringify({
          email: cleanEmail,
          name: name.trim(),
          roles: selectedRoles,
        }),
      });
      onTeamUpdated(data.team);
      setEmail('');
      setName('');
      setSelectedRoles(['book_manager']);
      onFeedback(
        'success',
        isBn
          ? 'টিম সদস্য ও ভূমিকা সংরক্ষিত হয়েছে।'
          : 'Team member and assigned roles saved.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Failed to save team member.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditMember = (member: AdminTeamMember) => {
    setEmail(member.email);
    setName(member.name);
    setSelectedRoles([...member.roles]);
  };

  const handleRemoveMember = async (targetEmail: string) => {
    setBusy(true);
    try {
      const data = await adminFetch<{ team: AdminTeamMember[] }>(
        `/api/admin/team/${encodeURIComponent(targetEmail)}`,
        {
          method: 'DELETE',
          token,
          previewRole,
          onUnauthorized,
        }
      );
      onTeamUpdated(data.team);
      onFeedback('success', isBn ? 'সদস্য সরানো হয়েছে।' : 'Team member removed.');
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Failed to remove member.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2
          className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
            isBn ? 'font-bangla' : ''
          }`}
        >
          {isBn ? 'টিম ও ভূমিকা ব্যবস্থাপনা (Whitelist)' : 'Team & Roles Manager (Whitelist)'}
        </h2>
        <p className="mt-0.5 text-sm text-[#331103]/70 dark:text-slate-400">
          {isBn
            ? 'কোনো পাবলিক সাইন-আপ নেই। শুধুমাত্র এখানে অনুমোদিত Email বা Gmail দিয়েই অ্যাডমিন অ্যাক্সেস পাওয়া যাবে।'
            : 'No public Admin Sign-Up exists. Access is granted strictly to whitelisted Email/Gmail addresses listed here.'}
        </p>
      </div>

      {/* Add / Edit Member Form */}
      <form
        onSubmit={handleSaveMember}
        className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
          <UserPlus className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
          <span>{isBn ? 'নতুন সাব-অ্যাডমিন যুক্ত বা আপডেট করুন' : 'Add or Update Admin Member'}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
              {isBn ? 'Email বা Gmail ঠিকানা' : 'Email or Gmail Address'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@gmail.com"
              className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
              {isBn ? 'প্রদর্শনের নাম' : 'Display Name'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isBn ? 'যেমন: তানিয়া আহমেদ' : 'e.g. Tania Ahmed'}
              className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#331103]/75 dark:text-slate-300">
            {isBn ? 'ভূমিকা নির্ধারণ করুন (এক বা একাধিক)' : 'Assign Roles (Multi-select)'}
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_SWITCHABLE_ROLES.map((role) => {
              const checked = selectedRoles.includes(role);
              return (
                <label
                  key={role}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    checked
                      ? 'border-[#FF5D1E] bg-[#FF5D1E]/12 text-[#331103] dark:text-[#FF5D1E]'
                      : 'border-[#331103]/15 dark:border-slate-600 text-[#331103]/75 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRole(role)}
                    className="accent-[#FF5D1E]"
                  />
                  <span>{getAdminRoleLabel(role, language)}</span>
                </label>
              );
            })}

            {FUTURE_COMMERCE_ROLES.map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/40 px-3 py-2 text-xs font-medium text-[#331103]/45 dark:text-slate-500"
                title={
                  isBn
                    ? 'ভবিষ্যৎ ই-কমার্স মডেলের জন্য সংরক্ষিত (এখন নিষ্ক্রিয়)'
                    : 'Reserved for future eCommerce mode (inactive now)'
                }
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{getAdminRoleLabel(role, language)}</span>
                <span className="text-[10px]">({isBn ? 'ভবিষ্যৎ' : 'Future'})</span>
              </span>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-5 py-2.5 text-xs font-bold text-white dark:text-[#331103] hover:opacity-90 disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? 'হোয়াইটলিস্টে সেভ করুন' : 'Save Team Member'}</span>
        </button>
      </form>

      {/* Team Members List */}
      <div className="space-y-2.5">
        {team.map((member) => {
          const isSelf = member.email.toLowerCase() === (currentUserEmail || '').toLowerCase();
          const protectedRow = Boolean(member.isBootstrap) || isSelf;
          return (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#331103] dark:text-slate-100">
                    {member.name}
                  </p>
                  {member.isBootstrap && (
                    <span className="rounded-full bg-[#FF5D1E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FF5D1E]">
                      {isBn ? 'সুরক্ষিত বুটস্ট্র্যাপ' : 'Protected Bootstrap'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#331103]/70 dark:text-slate-400">{member.email}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {member.roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-md bg-[#0D6E66]/12 dark:bg-teal-950/60 px-2 py-0.5 text-[11px] font-semibold text-[#0D6E66] dark:text-teal-300"
                    >
                      {getAdminRoleLabel(r, language)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEditMember(member)}
                  className="cursor-pointer rounded-full border border-[#331103]/20 dark:border-slate-600 px-3.5 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
                >
                  {isBn ? 'রোল বদলান' : 'Edit Roles'}
                </button>
                {!protectedRow && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRemoveMember(member.email)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'সরান' : 'Remove'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
