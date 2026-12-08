import React, { useState } from 'react';
import { BookOpen, Lock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuthIllustration } from '../hooks/useAuthIllustration';
import { SafeImage } from './SafeImage';

export interface ReaderAccessGateProps {
  source?: 'published' | 'draft';
  onOpenAuthModal?: (mode: 'login' | 'signup') => void;
}

export function ReaderAccessGate({
  source = 'published',
  onOpenAuthModal,
}: ReaderAccessGateProps) {
  const { lang } = useLanguage();
  const { authLoginImage, authSignupImage, altText } = useAuthIllustration(source);
  const [gateMode, setGateMode] = useState<'signup' | 'login'>('signup');

  const activeImage = gateMode === 'login' ? authLoginImage : authSignupImage;

  const placeholderPanel = (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#FAF7EE] dark:bg-[#23140D]">
      <div className="w-11 h-11 rounded-2xl bg-[#FF5D1E]/12 text-[#FF5D1E] flex items-center justify-center mb-2.5">
        <BookOpen className="w-5 h-5" />
      </div>
      <div className="text-xs font-bold text-[var(--zippy-text)]">
        {lang === 'bn' ? 'পেজ-৭ রিডার গেট (৩:৪)' : 'Page-7 Gate Art (3:4)'}
      </div>
      <p className="text-[11px] text-[var(--zippy-text-muted)] mt-1">
        {lang === 'bn' ? 'ইলাস্ট্রেশন ফাঁকা রয়েছে' : 'Placeholder shown until art is set'}
      </p>
    </div>
  );

  return (
    <div className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
      {/* Left 3:4 Illustration Panel */}
      <div className="md:col-span-4 bg-[var(--zippy-surface-bg)]">
        <div className="aspect-[3/4] w-full h-full">
          <SafeImage
            src={activeImage}
            alt={altText}
            className="w-full h-full object-cover"
            fallback={placeholderPanel}
          />
        </div>
      </div>

      {/* Right Page-7 Gate Content */}
      <div className="md:col-span-8 p-6 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5D1E]">
            <Lock className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn'
                ? 'পেজ ৭ — বিনামূল্যে পড়া চালিয়ে যান'
                : 'Page 7 Preview Limit Reached'}
            </span>
          </div>

          <h4 className="text-lg font-bold text-[var(--zippy-text)]">
            {lang === 'bn'
              ? 'বাকি গল্প পড়তে আপনার পাঠক অ্যাকাউন্টে প্রবেশ করুন'
              : 'Sign in or create a free reader account to continue'}
          </h4>
          <p className="text-xs text-[var(--zippy-text-muted)] leading-relaxed">
            {lang === 'bn'
              ? 'ফ্রি প্রিভিউর প্রথম ৬টি পেজ শেষ হয়েছে। পুরো বই পড়তে এবং বুকশেলফ সংরক্ষণ করতে লগইন বা সাইন আপ করুন।'
              : 'You have finished the 6-page free preview. Open an account or sign in to continue from page 7.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setGateMode('signup');
                onOpenAuthModal?.('signup');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white transition-colors"
            >
              {lang === 'bn' ? 'ফ্রি অ্যাকাউন্ট খুলুন' : 'Create Free Account'}
            </button>
            <button
              type="button"
              onClick={() => {
                setGateMode('login');
                onOpenAuthModal?.('login');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[#FF5D1E] transition-colors"
            >
              {lang === 'bn' ? 'আগে থেকেই অ্যাকাউন্ট আছে? সাইন ইন' : 'Already have an account? Sign In'}
            </button>
          </div>
        </div>

        <div className="text-[11px] text-[var(--zippy-text-muted)] pt-3 border-t border-[var(--zippy-border)] truncate">
          {lang === 'bn' ? 'Alt টেক্সট:' : 'Alt text:'} {altText}
        </div>
      </div>
    </div>
  );
}
