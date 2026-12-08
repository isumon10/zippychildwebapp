import React from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function OfflineIndicator() {
  const { isOnline, language } = useLanguage();
  if (isOnline) return null;

  const isBn = language === 'bn';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 lg:bottom-5 lg:left-5 z-50 inline-flex items-center gap-2 rounded-full border border-[#331103]/15 dark:border-slate-600 bg-[#331103] dark:bg-slate-800 px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7EE] shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#FF8E5E]" aria-hidden="true" />
      <span>
        {isBn
          ? 'আপনি অফলাইনে আছেন • সংরক্ষিত বই পড়া যাবে'
          : "You're offline • Saved books still work"}
      </span>
    </div>
  );
}
