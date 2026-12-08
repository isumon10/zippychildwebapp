import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  KeyRound,
  UserCheck,
  AlertCircle,
  ArrowLeft,
  Languages,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useContent } from '../context/ContentContext';
import {
  AuthApiError,
  verifyAdminActivationCode,
  type ActivationVerificationResponse,
} from '../modules/auth/authApi';
import { ADMIN_ROLES } from '../modules/admin/rbac';

type AuthViewMode = 'login' | 'activate';

export function AdminLoginPage() {
  const { isInitialized, login, bootstrap, activate } = useAuth();
  const { lang, toggleLang, isDarkMode, toggleDarkMode } = useLanguage();
  const { draftConfig } = useContent();

  const [mode, setMode] = useState<AuthViewMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [activationCode, setActivationCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activationPromptEmail, setActivationPromptEmail] = useState<string | null>(null);
  const [verifiedInvite, setVerifiedInvite] = useState<ActivationVerificationResponse['admin'] | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);

  // Support invite activation links (/activate or ?activate=CODE&email=...)
  useEffect(() => {
    const isActivateRoute = window.location.pathname === '/activate';
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('activate');
    const emailParam = params.get('email');

    if (isActivateRoute || codeParam) {
      setMode('activate');
    }
    if (codeParam) {
      const cleanCode = codeParam.trim().toUpperCase();
      setActivationCode(cleanCode);
      if (emailParam) {
        const cleanEmail = emailParam.trim();
        setEmail(cleanEmail);
        setVerifyingCode(true);
        verifyAdminActivationCode({ email: cleanEmail, activationCode: cleanCode })
          .then((res) => {
            setVerifiedInvite(res.admin);
            setError(null);
          })
          .catch((err) => {
            setVerifiedInvite(null);
            if (err instanceof Error) setError(err.message);
          })
          .finally(() => setVerifyingCode(false));
      }
    }
  }, []);

  const siteTitle = draftConfig.branding.siteName[lang] || draftConfig.branding.siteName.en || 'Zippy';

  const switchMode = (nextMode: AuthViewMode) => {
    setMode(nextMode);
    setError(null);
    setActivationPromptEmail(null);
    setVerifiedInvite(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleVerifyCode = async () => {
    setError(null);
    setVerifiedInvite(null);
    if (!email.trim() || !activationCode.trim()) {
      setError(
        lang === 'bn'
          ? 'যাচাই করতে ইমেইল ও অ্যাক্টিভেশন কোড দিন।'
          : 'Enter both your email and activation code to verify.',
      );
      return;
    }
    setVerifyingCode(true);
    try {
      const res = await verifyAdminActivationCode({
        email: email.trim(),
        activationCode: activationCode.trim(),
      });
      setVerifiedInvite(res.admin);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'অ্যাক্টিভেশন কোড যাচাই করা যায়নি।'
            : 'Unable to verify activation code.',
      );
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setActivationPromptEmail(null);

    if (!email.trim() || !password) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার ইমেইল এবং পাসওয়ার্ড দিন।'
          : 'Please enter both your custom email and password.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === 'ACTIVATION_REQUIRED') {
        setActivationPromptEmail(email.trim());
        setError(
          lang === 'bn'
            ? 'আপনার অ্যাডমিন অ্যাকাউন্টটি এখনো প্রথমবার পাসওয়ার্ড সক্রিয়করণের অপেক্ষায় রয়েছে।'
            : 'Your admin account requires first-time password activation before signing in.',
        );
      } else if (err instanceof AuthApiError && err.code === 'ACCOUNT_SUSPENDED') {
        setError(
          lang === 'bn'
            ? 'আপনার অ্যাডমিন অ্যাকাউন্টটি স্থগিত করা হয়েছে। অনুগ্রহ করে Super Admin-এর সাথে যোগাযোগ করুন।'
            : 'Your admin account is currently suspended. Contact a Super Admin.',
        );
      } else if (err instanceof AuthApiError && err.code === 'ROLE_NOT_AUTHORIZED') {
        setError(
          lang === 'bn'
            ? 'অ্যাক্সেস অস্বীকৃত: সাধারণ পাঠক বা অননুমোদিত রোল দিয়ে অ্যাডমিন ড্যাশবোর্ডে প্রবেশ করা যাবে না।'
            : 'Access Denied: General reader or unauthorized roles cannot access the Admin Dashboard.',
        );
      } else if (err instanceof AuthApiError && err.code === 'INVALID_CREDENTIALS') {
        setError(
          lang === 'bn'
            ? 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।'
            : 'Invalid custom email or password.',
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : lang === 'bn'
              ? 'সাইন ইন করা যায়নি। আবার চেষ্টা করুন।'
              : 'Unable to sign in. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে কমপক্ষে ২ অক্ষরের নাম দিন।'
          : 'Please enter your display name (at least 2 characters).',
      );
      return;
    }
    if (!email.trim()) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ কাস্টম ইমেইল দিন।'
          : 'Please enter a valid custom email address.',
      );
      return;
    }
    if (password.length < 8) {
      setError(
        lang === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
          : 'Password must be at least 8 characters long.',
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        lang === 'bn'
          ? 'দুটি পাসওয়ার্ড মেলেনি। অনুগ্রহ করে পুনরায় যাচাই করুন।'
          : 'Passwords do not match.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await bootstrap(name.trim(), email.trim(), password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'সেটআপ সম্পন্ন করা যায়নি।'
            : 'Failed to initialize Super Admin account.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !activationCode.trim()) {
      setError(
        lang === 'bn'
          ? 'ইমেইল এবং অ্যাক্টিভেশন কোড উভয়ই প্রয়োজন।'
          : 'Custom email and activation code are required.',
      );
      return;
    }
    if (password.length < 8) {
      setError(
        lang === 'bn'
          ? 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
          : 'New password must be at least 8 characters long.',
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        lang === 'bn'
          ? 'নতুন পাসওয়ার্ড দুটি মেলেনি।'
          : 'Passwords do not match.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await activate(email.trim(), activationCode.trim(), password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'পাসওয়ার্ড সক্রিয় করা যায়নি। কোড ও ইমেইল যাচাই করুন।'
            : 'Activation failed. Please verify your email and activation code.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]">
      {/* Minimal Top Utility Controls */}
      <div className="w-full px-5 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={draftConfig.branding.logoUrl || '/assets/aistudio/ZIPPY_Logo_247225f6.png'}
            alt={siteTitle}
            referrerPolicy="no-referrer"
            className="h-8 w-auto max-w-[130px] object-contain shrink-0"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)] transition-colors whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to bedtime mode'}
            className="inline-flex items-center justify-center p-2 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)] transition-colors"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--zippy-primary)]" />
            )}
          </button>
        </div>
      </div>

      {/* Centered Minimal Auth Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-sm">
          {!isInitialized ? (
            <>
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--zippy-primary)] mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {lang === 'bn' ? 'প্রথমবার সুপার অ্যাডমিন সেটআপ' : 'Initial Super Admin Setup'}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-[var(--zippy-text)] leading-snug">
                  {lang === 'bn'
                    ? 'আপনার অ্যাডমিন অ্যাকাউন্ট দাবি করুন'
                    : 'Claim Super Admin Access'}
                </h1>
                <p className="text-sm text-[var(--zippy-text-muted)] mt-1.5 leading-relaxed">
                  {lang === 'bn'
                    ? 'প্রথমবার ব্যবহারের জন্য সুপার অ্যাডমিনের নাম, কাস্টম ইমেইল ও একটি শক্তিশালী পাসওয়ার্ড সেট করুন।'
                    : 'Set up the primary Super Admin credentials to lock and protect this control center.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleBootstrapSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'bn' ? 'যেমন: নাফিস আহমেদ' : 'e.g. Nafis Ahmed'}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'কাস্টম ইমেইল' : 'Custom Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@yourdomain.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)' : 'Password (min. 8 characters)'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] p-1"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? lang === 'bn'
                      ? 'সেটআপ হচ্ছে...'
                      : 'Configuring...'
                    : lang === 'bn'
                      ? 'সুপার অ্যাডমিন সেটআপ সম্পন্ন করুন'
                      : 'Complete Setup & Sign In'}
                </button>
              </form>
            </>
          ) : mode === 'login' ? (
            <>
              <div className="mb-6">
                <div className="text-xs font-semibold text-[var(--zippy-primary)] mb-1.5">
                  {lang === 'bn' ? 'অ্যাডমিনিস্ট্রেটর প্রবেশাধিকার' : 'Administrator Access'}
                </div>
                <h1 className="text-2xl font-bold text-[var(--zippy-text)] leading-snug">
                  {lang === 'bn' ? 'অ্যাডমিন লগইন' : 'Admin Sign In'}
                </h1>
                <p className="text-sm text-[var(--zippy-text-muted)] mt-1">
                  {lang === 'bn'
                    ? 'ড্যাশবোর্ডে প্রবেশ করতে আপনার অনুমোদিত ইমেইল ও পাসওয়ার্ড দিন।'
                    : 'Sign in with your authorized admin email and password.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {activationPromptEmail && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(activationPromptEmail);
                        switchMode('activate');
                      }}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#FF5D1E] hover:underline"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'bn'
                          ? 'প্রথমবার পাসওয়ার্ড সক্রিয়করণে যান'
                          : 'Activate your password now'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'কাস্টম ইমেইল' : 'Custom Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@yourdomain.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? lang === 'bn'
                      ? 'যাচাই হচ্ছে...'
                      : 'Signing In...'
                    : lang === 'bn'
                      ? 'সাইন ইন করুন'
                      : 'Sign In'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[var(--zippy-border)] text-center">
                <button
                  type="button"
                  onClick={() => switchMode('activate')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)] transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'bn'
                      ? 'নতুন আমন্ত্রিত অ্যাডমিন? প্রথমবার পাসওয়ার্ড সক্রিয় করুন'
                      : 'First-time admin invite? Activate your password'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--zippy-text-muted)] hover:text-[var(--zippy-primary)] mb-3"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'লগইনে ফিরে যান' : 'Back to Sign In'}</span>
                </button>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--zippy-primary)] mb-1">
                  <UserCheck className="w-4 h-4" />
                  <span>
                    {lang === 'bn' ? 'প্রথমবার পাসওয়ার্ড সক্রিয়করণ' : 'First-Time Password Activation'}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-[var(--zippy-text)] leading-snug">
                  {lang === 'bn' ? 'আপনার পাসওয়ার্ড সেট করুন' : 'Activate Admin Account'}
                </h1>
                <p className="text-sm text-[var(--zippy-text-muted)] mt-1">
                  {lang === 'bn'
                    ? 'Super Admin প্রদত্ত ইমেইল ও অ্যাক্টিভেশন কোড দিয়ে আপনার নতুন পাসওয়ার্ড সেট করুন।'
                    : 'Enter your assigned email, one-time activation code, and choose your password.'}
                </p>
              </div>

              {verifyingCode && (
                <div className="mb-4 p-3 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-xs text-[var(--zippy-text-muted)]">
                  {lang === 'bn'
                    ? 'অ্যাক্টিভেশন কোড যাচাই করা হচ্ছে...'
                    : 'Verifying activation token...'}
                </div>
              )}

              {verifiedInvite && (
                <div className="mb-5 p-3.5 rounded-xl border border-emerald-300/70 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? 'অ্যাক্টিভেশন কোড যাচাইকৃত হয়েছে'
                        : 'Activation Invite Verified'}
                    </span>
                  </div>
                  <div className="text-[var(--zippy-text)]">
                    <span className="font-semibold">{verifiedInvite.name}</span> ·{' '}
                    <span className="text-[#FF5D1E] font-semibold">
                      {ADMIN_ROLES.find((r) => r.id === verifiedInvite.role)?.label[lang] ||
                        verifiedInvite.role}
                    </span>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleActivationSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'কাস্টম ইমেইল' : 'Custom Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setVerifiedInvite(null);
                      }}
                      placeholder="admin@yourdomain.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[var(--zippy-text)]">
                      {lang === 'bn' ? 'অ্যাক্টিভেশন কোড' : 'One-Time Activation Code'}
                    </label>
                    <button
                      type="button"
                      disabled={verifyingCode || !email.trim() || !activationCode.trim()}
                      onClick={handleVerifyCode}
                      className="text-[11px] font-semibold text-[#FF5D1E] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      {lang === 'bn' ? 'কোড যাচাই করুন' : 'Verify Code'}
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={activationCode}
                      onChange={(e) => {
                        setActivationCode(e.target.value.toUpperCase());
                        setVerifiedInvite(null);
                      }}
                      placeholder="ZPY-XXXXXX-XXXXXX-XXXXXX"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm font-mono border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'নতুন পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)' : 'New Password (min. 8 characters)'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text)] mb-1.5">
                    {lang === 'bn' ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--zippy-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] focus:outline-none focus:border-[var(--zippy-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)] p-1"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Password Requirement Feedback */}
                <div className="rounded-xl bg-[var(--zippy-page-bg)] border border-[var(--zippy-border)] px-3.5 py-2.5 text-xs space-y-1">
                  <div
                    className={`flex items-center gap-1.5 ${
                      password.length >= 8
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-[var(--zippy-text-muted)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড'
                        : 'At least 8 characters long'}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 ${
                      password.length >= 8 && password === confirmPassword
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-[var(--zippy-text-muted)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? 'উভয় পাসওয়ার্ড হুবহু মিলতে হবে'
                        : 'New password and confirmation match'}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? lang === 'bn'
                      ? 'সক্রিয় করা হচ্ছে...'
                      : 'Activating...'
                    : lang === 'bn'
                      ? 'পাসওয়ার্ড সক্রিয় করে প্রবেশ করুন'
                      : 'Activate & Sign In'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
