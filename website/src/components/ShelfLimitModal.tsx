import React, { useEffect } from 'react';
import { Bookmark, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { MAX_SHELF_BOOKS } from '../utils/offlineStorage';

export function ShelfLimitModal() {
  const { language, shelfLimitModalOpen, closeShelfLimitModal, shelf } = useLanguage();
  const { navigate } = useRouter();
  const isBn = language === 'bn';

  useEffect(() => {
    if (!shelfLimitModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeShelfLimitModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shelfLimitModalOpen, closeShelfLimitModal]);

  if (!shelfLimitModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shelf-limit-modal-title"
      onClick={closeShelfLimitModal}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-2xl"
      >
        <button
          type="button"
          onClick={closeShelfLimitModal}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#331103]/65 dark:text-slate-300 hover:bg-[#FAF7EE] dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3EB] dark:bg-[#2A1E1B] text-[#FF5D1E] dark:text-[#FF8E5E]">
          <Bookmark className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2
          id="shelf-limit-modal-title"
          className="mt-4 text-xl sm:text-2xl font-bold text-[#331103] dark:text-slate-50"
        >
          {isBn
            ? `মাই শেলফ পূর্ণ হয়েছে (${formatNum(shelf.length, 'bn')}/${formatNum(MAX_SHELF_BOOKS, 'bn')})`
            : `My Shelf Is Full (${shelf.length}/${MAX_SHELF_BOOKS})`}
        </h2>

        <p className="mt-2.5 text-base leading-[1.6] text-[#331103]/80 dark:text-slate-300">
          {isBn
            ? 'একটি অ্যাকাউন্টে সর্বোচ্চ ১০টি বই-ভাষা সংস্করণ সংরক্ষণ করা যায়। নতুন বই রাখতে হলে প্রথমে মাই শেলফ থেকে একটি বই সরিয়ে নিন।'
            : 'You can save up to 10 book editions per account. To add this book, please remove an existing book from My Shelf first.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeShelfLimitModal}
            className="rounded-full border-2 border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-5 py-2.5 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] transition-colors cursor-pointer"
          >
            {isBn ? 'ঠিক আছে' : 'Got It'}
          </button>

          <button
            type="button"
            onClick={() => {
              closeShelfLimitModal();
              navigate('/my-shelf');
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF5D1E] px-5 py-2.5 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12] transition-all cursor-pointer"
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? 'মাই শেলফ দেখুন' : 'Go to My Shelf'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
