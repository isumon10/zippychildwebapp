import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Plus,
  Trash2,
  Edit3,
  KeyRound,
  Copy,
  Check,
  Search,
  AlertCircle,
  CheckCircle2,
  X,
  RefreshCw,
  RotateCcw,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AccessDeniedView } from '../../components/AccessDeniedView';
import { useAdminActivation, buildActivationUrl } from '../../hooks/useAdminActivation';
import { ADMIN_ROLES, AdminRole } from './rbac';
import {
  AdminAccountStatus,
  AdminAuthUser,
  createManagedAdminUser,
  deleteManagedAdminUser,
  fetchAdminUsers,
  updateManagedAdminUser,
} from '../auth/authApi';

type CreateCredentialMode = 'activation' | 'initial_password';

export function AdminTeamTab() {
  const { user: currentUser, token } = useAuth();
  const { lang } = useLanguage();

  const [admins, setAdmins] = useState<AdminAuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminAccountStatus>('all');

  // Create Admin Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('site_theme_manager');
  const [createMode, setCreateMode] = useState<CreateCredentialMode>('activation');
  const [initialPassword, setInitialPassword] = useState('');
  const [showInitialPassword, setShowInitialPassword] = useState(false);
  const [creating, setCreating] = useState(false);

  // Activation & Password Reset hook
  const {
    issuedCredentials,
    triggeringId,
    copiedField,
    activationError,
    setActivationError,
    presentIssuedCredentials,
    reissueActivation,
    triggerPasswordReset,
    copyText,
    dismissCredentials,
  } = useAdminActivation(token);

  // Edit Admin Modal state
  const [editingAdmin, setEditingAdmin] = useState<AdminAuthUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('analyst');
  const [editStatus, setEditStatus] = useState<AdminAccountStatus>('active');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Confirmation Modal state
  const [deletingAdmin, setDeletingAdmin] = useState<AdminAuthUser | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Inline Password Reset Confirmation & Row Busy state
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isSuperAdmin = currentUser?.role === 'super_admin';

  const loadAdmins = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminUsers(token);
      setAdmins(res.users);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'অ্যাডমিন তালিকা লোড করা যায়নি।'
            : 'Unable to load admin users.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, lang, isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadAdmins();
    }
  }, [loadAdmins, isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <AccessDeniedView
        variant="tab"
        email={currentUser?.email}
        currentRoleLabel={
          ADMIN_ROLES.find((r) => r.id === currentUser?.role)?.label[lang] || currentUser?.role
        }
        requiredRoleLabel={lang === 'bn' ? 'সুপার অ্যাডমিন' : 'Super Admin'}
      />
    );
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setError(null);
    setSuccessMessage(null);

    if (createMode === 'initial_password' && initialPassword.length < 8) {
      setError(
        lang === 'bn'
          ? 'প্রাথমিক পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
          : 'Initial password must be at least 8 characters long.',
      );
      return;
    }

    setCreating(true);
    try {
      const res = await createManagedAdminUser(token, {
        name: name.trim(),
        email: email.trim(),
        role,
        ...(createMode === 'initial_password' ? { initialPassword } : {}),
      });
      setAdmins((prev) => [res.user, ...prev]);

      if (res.activationCode) {
        presentIssuedCredentials(res.user, res.activationCode, 'invite');
        setSuccessMessage(
          lang === 'bn'
            ? `${res.user.name}-এর জন্য অ্যাডমিন অ্যাকাউন্ট ও অ্যাক্টিভেশন কোড তৈরি হয়েছে।`
            : `Created admin account and one-time activation link for ${res.user.name}.`,
        );
      } else {
        dismissCredentials();
        setSuccessMessage(
          lang === 'bn'
            ? `${res.user.name} (${res.user.email}) সরাসরি সক্রিয় অ্যাডমিন হিসেবে তৈরি হয়েছে।`
            : `Created active admin account for ${res.user.name} (${res.user.email}) with initial password.`,
        );
      }

      setName('');
      setEmail('');
      setInitialPassword('');
      setShowInitialPassword(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'নতুন অ্যাডমিন তৈরি করা যায়নি।'
            : 'Failed to create admin user.',
      );
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (admin: AdminAuthUser) => {
    setEditingAdmin(admin);
    setEditName(admin.name);
    setEditEmail(admin.email);
    setEditRole(admin.role);
    setEditStatus(admin.status);
    setEditError(null);
    setError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingEdit(true);
    setEditError(null);
    setSuccessMessage(null);
    try {
      const res = await updateManagedAdminUser(token, editingAdmin.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
        status: editStatus,
      });
      setAdmins((prev) => prev.map((a) => (a.id === res.user.id ? res.user : a)));
      if (res.activationCode) {
        presentIssuedCredentials(res.user, res.activationCode, 'reset');
      }
      setSuccessMessage(
        lang === 'bn'
          ? `${res.user.name}-এর তথ্য ও স্ট্যাটাস সফলভাবে আপডেট হয়েছে।`
          : `Updated profile, role, and status for ${res.user.name}.`,
      );
      setEditingAdmin(null);
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'অ্যাডমিন তথ্য আপডেট করা যায়নি।'
            : 'Failed to update admin user.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickRoleChange = async (admin: AdminAuthUser, nextRole: AdminRole) => {
    setBusyId(admin.id);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await updateManagedAdminUser(token, admin.id, { role: nextRole });
      setAdmins((prev) => prev.map((a) => (a.id === res.user.id ? res.user : a)));
      setSuccessMessage(
        lang === 'bn'
          ? `${res.user.name}-এর রোল আপডেট করা হয়েছে।`
          : `Updated role for ${res.user.name}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickStatusToggle = async (admin: AdminAuthUser) => {
    if (admin.status === 'pending_activation') return;
    const nextStatus: AdminAccountStatus = admin.status === 'active' ? 'suspended' : 'active';
    setBusyId(admin.id);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await updateManagedAdminUser(token, admin.id, { status: nextStatus });
      setAdmins((prev) => prev.map((a) => (a.id === res.user.id ? res.user : a)));
      setSuccessMessage(
        nextStatus === 'active'
          ? lang === 'bn'
            ? `${res.user.name} এখন সক্রিয় (Active)।`
            : `${res.user.name} is now Active.`
          : lang === 'bn'
            ? `${res.user.name} নিষ্ক্রিয় (Inactive) করা হয়েছে।`
            : `${res.user.name} marked Inactive.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReissueActivation = async (admin: AdminAuthUser) => {
    setError(null);
    setSuccessMessage(null);
    const updated = await reissueActivation(admin);
    if (updated) {
      setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSuccessMessage(
        lang === 'bn'
          ? `${updated.name}-এর জন্য নতুন অ্যাক্টিভেশন কোড তৈরি হয়েছে।`
          : `Issued a fresh activation link/code for ${updated.name}.`,
      );
    }
  };

  const handleTriggerPasswordReset = async (admin: AdminAuthUser) => {
    setError(null);
    setSuccessMessage(null);
    const updated = await triggerPasswordReset(admin);
    if (updated) {
      setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setConfirmResetId(null);
      setSuccessMessage(
        lang === 'bn'
          ? `${updated.name}-এর জন্য পাসওয়ার্ড রিসেট কোড জেনারেট হয়েছে।`
          : `Password reset & re-activation link generated for ${updated.name}.`,
      );
    }
  };

  const openDeleteModal = (admin: AdminAuthUser) => {
    if (currentUser?.id === admin.id) {
      setError(
        lang === 'bn'
          ? 'আপনি ভুলবশত নিজের লগইন করা সুপার অ্যাডমিন অ্যাকাউন্ট মুছতে পারবেন না।'
          : 'You cannot delete your own currently signed-in Super Admin account.',
      );
      return;
    }
    setDeletingAdmin(admin);
    setDeleteError(null);
    setError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAdmin) return;
    if (currentUser?.id === deletingAdmin.id) {
      setDeleteError(
        lang === 'bn'
          ? 'বর্তমান সক্রিয় সুপার অ্যাডমিন নিজের অ্যাকাউন্ট ডিলিট করতে পারবেন না।'
          : 'Cannot delete your own active Super Admin account.',
      );
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);
    try {
      await deleteManagedAdminUser(token, deletingAdmin.id);
      const removedName = deletingAdmin.name;
      setAdmins((prev) => prev.filter((a) => a.id !== deletingAdmin.id));
      setDeletingAdmin(null);
      setSuccessMessage(
        lang === 'bn'
          ? `${removedName}-এর অ্যাডমিন অ্যাকাউন্ট সফলভাবে মুছে ফেলা হয়েছে।`
          : `Admin account "${removedName}" has been deleted.`,
      );
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'অ্যাডমিন অ্যাকাউন্ট ডিলিট করা যায়নি।'
            : 'Unable to delete admin user.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredAdmins = admins.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
  });

  const activeSuperAdminCount = admins.filter(
    (a) => a.role === 'super_admin' && a.status === 'active',
  ).length;

  const formatStatusLabel = (status: AdminAccountStatus) => {
    if (status === 'active') return lang === 'bn' ? 'সক্রিয় (Active)' : 'Active';
    if (status === 'pending_activation')
      return lang === 'bn' ? 'অ্যাক্টিভেশন বাকি' : 'Pending Activation';
    return lang === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive';
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Alert */}
      {(error || activationError) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error || activationError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setActivationError(null);
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success Alert */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button type="button" onClick={() => setSuccessMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* One-Time Activation / Password Reset Credentials Banner */}
      {issuedCredentials && (() => {
        const activationUrl = buildActivationUrl(
          issuedCredentials.email,
          issuedCredentials.activationCode,
        );
        const roleLabel =
          ADMIN_ROLES.find((r) => r.id === issuedCredentials.role)?.label[lang] ||
          issuedCredentials.role;
        const inviteMessage =
          lang === 'bn'
            ? `হ্যালো ${issuedCredentials.name},\nআপনার ${roleLabel} অ্যাডমিন অ্যাকাউন্ট (${issuedCredentials.email}) সক্রিয় করতে এবং পাসওয়ার্ড সেট করতে নিচের লিংকে যান:\n${activationUrl}\n\nঅথবা অ্যাক্টিভেশন কোড ব্যবহার করুন: ${issuedCredentials.activationCode}`
            : `Hello ${issuedCredentials.name},\nUse the link below to set your password and activate your ${roleLabel} admin account (${issuedCredentials.email}):\n${activationUrl}\n\nOr enter Activation Code: ${issuedCredentials.activationCode}`;

        return (
          <div className="rounded-2xl border border-[#FF5D1E]/40 bg-[#FF5D1E]/6 p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[var(--zippy-text)]">
                  {issuedCredentials.flowType === 'reset'
                    ? lang === 'bn'
                      ? 'পাসওয়ার্ড রিসেট ও পুনঃসক্রিয়করণ কোড প্রস্তুত'
                      : 'Password Reset & Re-Activation Code Ready'
                    : lang === 'bn'
                      ? 'প্রথমবার পাসওয়ার্ড সক্রিয়করণ কোড প্রস্তুত'
                      : 'One-Time First-Time Activation Code Ready'}
                </div>
                <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
                  {lang === 'bn'
                    ? `${issuedCredentials.name} (${issuedCredentials.email} · ${roleLabel})-এর সাথে নিচের কোড বা লিংক শেয়ার করুন। নিরাপত্তার জন্য কোডটি শুধুমাত্র একবারই দেখানো হচ্ছে।`
                    : `Share this one-time activation code or link with ${issuedCredentials.name} (${issuedCredentials.email} · ${roleLabel}). For security, it is only shown once.`}
                </p>
              </div>
              <button
                type="button"
                onClick={dismissCredentials}
                className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--zippy-text-muted)]">
                    {lang === 'bn' ? 'অ্যাক্টিভেশন কোড' : 'Activation Code'}
                  </div>
                  <div className="text-sm font-mono font-bold text-[var(--zippy-text)] truncate">
                    {issuedCredentials.activationCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(issuedCredentials.activationCode, 'code')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] shrink-0"
                >
                  {copiedField === 'code' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'কপি কোড' : 'Copy Code'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--zippy-text-muted)]">
                    {lang === 'bn' ? 'সরাসরি অ্যাক্টিভেশন লিংক' : 'Direct Activation Link'}
                  </div>
                  <div className="text-xs font-mono text-[var(--zippy-text)] truncate">
                    {activationUrl}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(activationUrl, 'link')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FF5D1E] text-white hover:bg-[#E64D10] shrink-0"
                >
                  {copiedField === 'link' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'লিংক কপি' : 'Copy Link'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--zippy-text-muted)]">
              <span>
                {issuedCredentials.activationExpiresAt
                  ? `${lang === 'bn' ? 'মেয়াদ শেষ: ' : 'Expires: '}${formatDate(issuedCredentials.activationExpiresAt)}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => copyText(inviteMessage, 'message')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#FF5D1E] hover:underline cursor-pointer"
              >
                {copiedField === 'message' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{lang === 'bn' ? 'বার্তা কপি হয়েছে' : 'Invite Message Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'bn' ? 'সম্পূর্ণ আমন্ত্রণ বার্তা কপি করুন' : 'Copy Invite Message'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Create Admin Account Form */}
      <form
        onSubmit={handleCreateAdmin}
        className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--zippy-text)]">
              {lang === 'bn'
                ? 'সুপার অ্যাডমিন ইউজার ম্যানেজমেন্ট (RBAC)'
                : 'Super Admin — Admin User Management (RBAC)'}
            </h2>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-0.5">
              {lang === 'bn'
                ? 'নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি করুন (অ্যাক্টিভেশন লিংক অথবা প্রাথমিক পাসওয়ার্ডসহ), এডিট করুন এবং স্ট্যাটাস নিয়ন্ত্রণ করুন।'
                : 'Create admin accounts via activation invite or initial password, update roles/status, and manage access.'}
            </p>
          </div>
          <button
            type="button"
            onClick={loadAdmins}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {/* Credential Setup Mode Selector */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-[var(--zippy-text-muted)] mr-1">
            {lang === 'bn' ? 'পাসওয়ার্ড সেটআপ পদ্ধতি:' : 'Credential Setup:'}
          </span>
          <button
            type="button"
            onClick={() => setCreateMode('activation')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              createMode === 'activation'
                ? 'bg-[#FF5D1E] text-white'
                : 'bg-[var(--zippy-page-bg)] text-[var(--zippy-text-muted)] border border-[var(--zippy-border)] hover:text-[var(--zippy-text)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn' ? 'প্রথমবার অ্যাক্টিভেশন কোড/লিংক' : 'First-Time Activation Link'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setCreateMode('initial_password')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              createMode === 'initial_password'
                ? 'bg-[#FF5D1E] text-white'
                : 'bg-[var(--zippy-page-bg)] text-[var(--zippy-text-muted)] border border-[var(--zippy-border)] hover:text-[var(--zippy-text)]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn' ? 'সরাসরি প্রাথমিক পাসওয়ার্ড দিন' : 'Set Initial Password'}
            </span>
          </button>
        </div>

        <div
          className={`grid grid-cols-1 gap-3 items-end ${
            createMode === 'initial_password' ? 'md:grid-cols-5' : 'md:grid-cols-4'
          }`}
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: নাদিয়া রহমান' : 'e.g. Nadia Rahman'}
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'কাস্টম ইমেইল' : 'Custom Email'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@yourdomain.com"
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              {lang === 'bn' ? 'বরাদ্দকৃত রোল' : 'Assigned Role'}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label[lang]}
                </option>
              ))}
            </select>
          </div>

          {createMode === 'initial_password' && (
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn' ? 'প্রাথমিক পাসওয়ার্ড (৮+ অক্ষর)' : 'Initial Password (8+ chars)'}
              </label>
              <div className="relative">
                <input
                  type={showInitialPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-9 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
                <button
                  type="button"
                  onClick={() => setShowInitialPassword((v) => !v)}
                  aria-label={showInitialPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
                >
                  {showInitialPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white h-[38px] disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {creating
                ? lang === 'bn'
                  ? 'তৈরি হচ্ছে...'
                  : 'Creating...'
                : lang === 'bn'
                  ? 'অ্যাডমিন তৈরি করুন'
                  : 'Create Admin'}
            </span>
          </button>
        </div>
      </form>

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-4">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'bn' ? 'নাম বা ইমেইল খুঁজুন...' : 'Search name or email...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'active', 'pending_activation', 'suspended'] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setStatusFilter(statusKey)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === statusKey
                  ? 'bg-[#FF5D1E] text-white'
                  : 'bg-[var(--zippy-page-bg)] text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] border border-[var(--zippy-border)]'
              }`}
            >
              {statusKey === 'all'
                ? lang === 'bn'
                  ? `সব (${admins.length})`
                  : `All (${admins.length})`
                : formatStatusLabel(statusKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Users Table */}
      <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden">
        {loading ? (
          <div className="py-12 px-6 text-center text-xs text-[var(--zippy-text-muted)]">
            {lang === 'bn' ? 'অ্যাডমিন অ্যাকাউন্ট লোড হচ্ছে...' : 'Loading admin accounts...'}
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Shield className="w-8 h-8 mx-auto text-[var(--zippy-text-muted)] opacity-50 mb-3" />
            <p className="text-sm font-semibold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'কোনো অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি' : 'No matching admin accounts'}
            </p>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">
              {lang === 'bn'
                ? 'উপরের ফর্ম দিয়ে নতুন অ্যাডমিন তৈরি করুন অথবা ফিল্টার পরিবর্তন করুন।'
                : 'Create a new admin user above or clear your search filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--zippy-surface-bg)] text-xs text-[var(--zippy-text-muted)]">
                <tr>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'অ্যাডমিন' : 'Admin'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'রোল' : 'Role'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-3 px-4 font-semibold">
                    {lang === 'bn' ? 'সর্বশেষ লগইন' : 'Last Login'}
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">
                    {lang === 'bn' ? 'নিয়ন্ত্রণ' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--zippy-border)]">
                {filteredAdmins.map((admin) => {
                  const isSelf = currentUser?.id === admin.id;
                  const isLastSuperAdmin =
                    admin.role === 'super_admin' &&
                    admin.status === 'active' &&
                    activeSuperAdminCount <= 1;
                  const isBusy = busyId === admin.id;

                  return (
                    <tr key={admin.id} className="hover:bg-[var(--zippy-surface-bg)]/40">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-sm text-[var(--zippy-text)]">
                          {admin.name}{' '}
                          {isSelf && (
                            <span className="text-xs font-semibold text-[#FF5D1E]">
                              ({lang === 'bn' ? 'আপনি' : 'You'})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--zippy-text-muted)] font-mono">
                          {admin.email}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Role for ${admin.name}`}
                          value={admin.role}
                          disabled={isBusy || isSelf || isLastSuperAdmin}
                          onChange={(e) =>
                            handleQuickRoleChange(admin, e.target.value as AdminRole)
                          }
                          className="px-2.5 py-1.5 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] disabled:opacity-60"
                        >
                          {ADMIN_ROLES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label[lang]}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              admin.status === 'active'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : admin.status === 'pending_activation'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {formatStatusLabel(admin.status)}
                          </span>
                          {admin.status !== 'pending_activation' && !isSelf && !isLastSuperAdmin && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickStatusToggle(admin)}
                              className="text-[11px] font-semibold underline text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)] disabled:opacity-50"
                            >
                              {admin.status === 'active'
                                ? lang === 'bn'
                                  ? 'নিষ্ক্রিয় করুন'
                                  : 'Set Inactive'
                                : lang === 'bn'
                                  ? 'সক্রিয় করুন'
                                  : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--zippy-text-muted)] tabular-nums">
                        {formatDate(admin.lastLoginAt)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(admin)}
                            title={lang === 'bn' ? 'তথ্য এডিট করুন' : 'Edit admin'}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--zippy-border)] text-[11px] font-semibold text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)] hover:border-[var(--zippy-primary)] disabled:opacity-40"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">
                              {lang === 'bn' ? 'এডিট' : 'Edit'}
                            </span>
                          </button>

                          {!isSelf && (
                            admin.status === 'pending_activation' ? (
                              <button
                                type="button"
                                disabled={isBusy || triggeringId === admin.id || isLastSuperAdmin}
                                onClick={() => handleReissueActivation(admin)}
                                title={
                                  lang === 'bn'
                                    ? 'নতুন অ্যাক্টিভেশন কোড ইস্যু করুন'
                                    : 'Re-issue activation code & link'
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--zippy-border)] text-[11px] font-semibold text-[#FF5D1E] hover:border-[#FF5D1E] disabled:opacity-40"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span className="hidden xl:inline">
                                  {lang === 'bn' ? 'কোড ইস্যু' : 'Activation'}
                                </span>
                              </button>
                            ) : confirmResetId === admin.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy || triggeringId === admin.id}
                                  onClick={() => handleTriggerPasswordReset(admin)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#FF5D1E] text-white hover:bg-[#E64D10]"
                                >
                                  {lang === 'bn' ? 'রিসেট নিশ্চিত' : 'Reset'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmResetId(null)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-[var(--zippy-border)]"
                                >
                                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy || triggeringId === admin.id || isLastSuperAdmin}
                                onClick={() => setConfirmResetId(admin.id)}
                                title={
                                  lang === 'bn'
                                    ? 'পাসওয়ার্ড রিসেট / রি-অ্যাক্টিভেশন ট্রিগার করুন'
                                    : 'Trigger password reset & re-activation'
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--zippy-border)] text-[11px] font-semibold text-[var(--zippy-text-muted)] hover:text-[#FF5D1E] hover:border-[#FF5D1E] disabled:opacity-40"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span className="hidden xl:inline">
                                  {lang === 'bn' ? 'পাসওয়ার্ড রিসেট' : 'Reset'}
                                </span>
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={isBusy || isSelf || isLastSuperAdmin}
                            onClick={() => openDeleteModal(admin)}
                            title={
                              isSelf
                                ? lang === 'bn'
                                  ? 'নিজের অ্যাকাউন্ট মুছে ফেলা ব্লক করা হয়েছে'
                                  : 'You cannot delete your own account'
                                : isLastSuperAdmin
                                  ? lang === 'bn'
                                    ? 'সর্বশেষ সক্রিয় সুপার অ্যাডমিন মোছা যাবে না'
                                    : 'Last active Super Admin cannot be deleted'
                                  : lang === 'bn'
                                    ? 'অ্যাডমিন মুছুন'
                                    : 'Delete admin'
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--zippy-border)] text-[11px] font-semibold text-[var(--zippy-text-muted)] hover:text-red-600 hover:border-red-400 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">
                              {lang === 'bn' ? 'মুছুন' : 'Delete'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Admin Modal */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn' ? 'অ্যাডমিন প্রোফাইল এডিট করুন' : 'Edit Admin Account'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  {lang === 'bn' ? 'নাম' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  {lang === 'bn' ? 'কাস্টম ইমেইল' : 'Custom Email'}
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                    {lang === 'bn' ? 'রোল' : 'Role'}
                  </label>
                  <select
                    value={editRole}
                    disabled={currentUser?.id === editingAdmin.id}
                    onChange={(e) => setEditRole(e.target.value as AdminRole)}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] disabled:opacity-60"
                  >
                    {ADMIN_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                    {lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}
                  </label>
                  <select
                    value={editStatus}
                    disabled={currentUser?.id === editingAdmin.id}
                    onChange={(e) => setEditStatus(e.target.value as AdminAccountStatus)}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] disabled:opacity-60"
                  >
                    <option value="active">
                      {lang === 'bn' ? 'সক্রিয় (Active)' : 'Active'}
                    </option>
                    <option value="suspended">
                      {lang === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}
                    </option>
                    <option value="pending_activation">
                      {lang === 'bn' ? 'অ্যাক্টিভেশন বাকি' : 'Pending Activation'}
                    </option>
                  </select>
                </div>
              </div>

              {currentUser?.id === editingAdmin.id && (
                <p className="text-[11px] text-[var(--zippy-text-muted)]">
                  {lang === 'bn'
                    ? 'নিরাপত্তার জন্য নিজের রোল ও স্ট্যাটাস পরিবর্তন করা যাবে না।'
                    : 'Your own active Super Admin role and status cannot be downgraded here.'}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white disabled:opacity-60"
                >
                  {savingEdit
                    ? lang === 'bn'
                      ? 'সেভ হচ্ছে...'
                      : 'Saving...'
                    : lang === 'bn'
                      ? 'আপডেট করুন'
                      : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Admin Confirmation Modal */}
      {deletingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-admin-modal-title"
            className="w-full max-w-md rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <Trash2 className="w-5 h-5 shrink-0" />
                <h3 id="delete-admin-modal-title" className="text-base font-bold text-[var(--zippy-text)]">
                  {lang === 'bn' ? 'অ্যাডমিন অ্যাকাউন্ট মুছবেন?' : 'Delete Admin Account?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingAdmin(null)}
                className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] p-3.5 space-y-1 text-xs">
              <div className="font-semibold text-sm text-[var(--zippy-text)]">
                {deletingAdmin.name}
              </div>
              <div className="font-mono text-[var(--zippy-text-muted)]">{deletingAdmin.email}</div>
              <div className="text-[var(--zippy-primary)] font-semibold pt-0.5">
                {ADMIN_ROLES.find((r) => r.id === deletingAdmin.role)?.label[lang] ||
                  deletingAdmin.role}
              </div>
            </div>

            <p className="text-xs text-[var(--zippy-text-muted)] leading-relaxed">
              {lang === 'bn'
                ? 'এই অ্যাডমিন অ্যাকাউন্টটি স্থায়ীভাবে মুছে ফেলা হবে এবং চলমান সব সেশন বাতিল হয়ে যাবে। পরবর্তীতে আর প্রবেশ করতে পারবে না।'
                : 'This permanently deletes the admin account and revokes any active sessions. This action cannot be undone.'}
            </p>

            {deleteError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingAdmin(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] disabled:opacity-50"
              >
                {lang === 'bn' ? 'বাতিল করুন' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 cursor-pointer"
              >
                {deleting
                  ? lang === 'bn'
                    ? 'মুছে ফেলা হচ্ছে...'
                    : 'Deleting...'
                  : lang === 'bn'
                    ? 'হ্যাঁ, অ্যাকাউন্ট মুছুন'
                    : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ADMIN_ROLES.map((r) => (
          <div
            key={r.id}
            className="p-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
          >
            <div className="text-sm font-bold text-[var(--zippy-text)]">{r.label[lang]}</div>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1">{r.description[lang]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
