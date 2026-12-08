import React, { useState, useEffect } from 'react';
import { X, BookOpen, Sparkles, Mail, Lock, User } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuthIllustration } from '../hooks/useAuthIllustration';
import { SafeImage } from './SafeImage';

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
  source?: 'published' | 'draft';
  onSubmitDemoNotice?: (mode: 'login' | 'signup') => void;
}

export function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login',
  source = 'published',
}: AuthModalProps) {
  const { lang } = useLanguage();
  const { authLoginImage, authSignupImage, altText } = useAuthIllustration(source);
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const activeImage = mode === 'login' ? authLoginImage : authSignupImage;

  const placeholderPanel = (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#FAF7EE] dark:bg-[#23140D] border-r border-[var(--zippy-border)]">
      <div className="w-12 h-12 rounded-2xl bg-[#FF5D1E]/12 text-[#FF5D1E] flex items-center justify-center mb-3">
        <BookOpen className="w-6 h-6" />
      </div>
      <div className="text-sm font-bold text-[var(--zippy-text)]">
        {mode === 'login'
          ? lang === 'bn'
            ? 'লগইন ইলাস্ট্রেশন (৩:৪)'
            : 'Login Popup Art (3:4)'
          : lang === 'bn'
            ? 'সাইন আপ ইলাস্ট্রেশন (৩:৪)'
            : 'Sign Up Popup Art (3:4)'}
      </div>
      <p className="text-xs text-[var(--zippy-text-muted)] mt-1 max-w-[200px]">
        {lang === 'bn'
          ? 'এখনো কোনো ৩:৪ ছবি সেট করা হয়নি।'
          : 'No 3:4 illustration set yet.'}
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left 3:4 Illustration Panel */}
        <div className="md:col-span-5 bg-[var(--zippy-surface-bg)]">
          <div className="aspect-[3/4] w-full h-full">
            <SafeImage
              src={activeImage}
              alt={altText}
              className="w-full h-full object-cover"
              fallback={placeholderPanel}
            />
          </div>
        </div>

        {/* Right Reader Auth Form Panel */}
        <div className="md:col-span-7 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5D1E]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {source === 'draft'
                    ? lang === 'bn'
                      ? 'ড্রাফট পপআপ প্রিভিউ'
                      : 'Draft Popup Preview'
                    : lang === 'bn'
                      ? 'পাঠক অ্যাকাউন্ট'
                      : 'Reader Account'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview modal"
                className="p-1.5 rounded-lg text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--zippy-surface-bg)] mb-5">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-[#FF5D1E] text-white'
                    : 'text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]'
                }`}
              >
                {lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#FF5D1E] text-white'
                    : 'text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]'
                }`}
              >
                {lang === 'bn' ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account'}
              </button>
            </div>

            <h3 className="text-lg font-bold text-[var(--zippy-text)]">
              {mode === 'login'
                ? lang === 'bn'
                  ? 'আবার স্বাগতম!'
                  : 'Welcome back to Zippy'
                : lang === 'bn'
                  ? 'নতুন পাঠক অ্যাকাউন্ট খুলুন'
                  : 'Create a Reader Account'}
            </h3>
            <p className="text-xs text-[var(--zippy-text-muted)] mt-1 mb-4">
              {mode === 'login'
                ? lang === 'bn'
                  ? 'আপনার সংরক্ষিত বই ও পড়ার অগ্রগতি দেখতে সাইন ইন করুন।'
                  : 'Sign in to continue reading and save your story progress.'
                : lang === 'bn'
                  ? 'সম্পূর্ণ গল্পের বই ও সিরিজ আনলক করতে একটি ফ্রি অ্যাকাউন্ট তৈরি করুন।'
                  : 'Unlock full storybooks and save your reading shelf across devices.'}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onClose();
              }}
              className="space-y-3"
            >
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                    {lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[var(--zippy-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your name'}
                      className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  {lang === 'bn' ? 'ইমেইল' : 'Email'}
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-[var(--zippy-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reader@example.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-[var(--zippy-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white transition-colors"
              >
                {mode === 'login'
                  ? lang === 'bn'
                    ? 'সাইন ইন'
                    : 'Sign In'
                  : lang === 'bn'
                    ? 'অ্যাকাউন্ট তৈরি করুন'
                    : 'Create Account'}
              </button>
            </form>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--zippy-border)] text-[11px] text-[var(--zippy-text-muted)] truncate">
            {lang === 'bn' ? 'Alt টেক্সট:' : 'Alt text:'} {altText}
          </div>
        </div>
      </div>
    </div>
  );
}
