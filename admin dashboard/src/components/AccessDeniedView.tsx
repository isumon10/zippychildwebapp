import React from 'react';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface AccessDeniedViewProps {
  variant?: 'page' | 'tab';
  email?: string;
  currentRoleLabel?: string;
  requiredRoleLabel?: string;
  onBackToOverview?: () => void;
  onSignOut?: () => void;
}

export function AccessDeniedView({
  variant = 'tab',
  email,
  currentRoleLabel,
  requiredRoleLabel,
  onBackToOverview,
  onSignOut,
}: AccessDeniedViewProps) {
  const { lang } = useLanguage();

  const title =
    lang === 'bn'
      ? 'প্রবেশাধিকার সংরক্ষিত (Access Denied)'
      : 'Access Denied';

  const description =
    variant === 'page'
      ? lang === 'bn'
        ? 'সাধারণ পাঠক বা অননুমোদিত রোলের অ্যাকাউন্ট দিয়ে অ্যাডমিন ড্যাশবোর্ডে প্রবেশ করা যাবে না। অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন।'
        : 'This account does not hold an authorized administrator role. General reader or unauthorized accounts cannot enter the Admin Dashboard.'
      : lang === 'bn'
        ? `আপনার বর্তমান রোলের এই সেকশনটি দেখার বা পরিবর্তন করার অনুমতি নেই।${requiredRoleLabel ? ` এই সেকশনের জন্য "${requiredRoleLabel}" রোল প্রয়োজন।` : ''}`
        : `Your assigned role does not have permission to view or manage this section.${requiredRoleLabel ? ` Required role: ${requiredRoleLabel}.` : ''}`;

  return (
    <div
      role="alert"
      className={
        variant === 'page'
          ? 'min-h-screen flex items-center justify-center p-4 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]'
          : 'py-14 px-6 flex items-center justify-center'
      }
    >
      <div className="w-full max-w-md rounded-2xl border border-red-300/70 dark:border-red-900/60 bg-[var(--zippy-card-bg)] p-7 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-[var(--zippy-text)]">{title}</h2>
          <p className="text-xs sm:text-sm text-[var(--zippy-text-muted)] leading-relaxed">
            {description}
          </p>
        </div>

        {(email || currentRoleLabel) && (
          <div className="py-2.5 px-3.5 rounded-xl bg-[var(--zippy-page-bg)] border border-[var(--zippy-border)] text-xs text-[var(--zippy-text-muted)] space-y-0.5">
            {email && <div className="font-mono text-[var(--zippy-text)] truncate">{email}</div>}
            {currentRoleLabel && (
              <div>
                {lang === 'bn' ? 'বর্তমান রোল: ' : 'Current Role: '}
                <span className="font-semibold text-[var(--zippy-text)]">{currentRoleLabel}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {variant === 'tab' && onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5D1E] text-white hover:bg-[#E64D10] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ওভারভিউতে ফিরে যান' : 'Return to Overview'}</span>
            </button>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-red-600 dark:text-red-400 hover:border-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সাইন আউট করুন' : 'Sign Out'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
