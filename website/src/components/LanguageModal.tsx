import React, { useEffect } from 'react';
import { BookOpen, BookmarkCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Book, Language } from '../types/book';

export type ModalIntent = 'read' | 'shelf';

interface LanguageModalProps {
  book: Book | null;
  intent: ModalIntent;
  isOpen: boolean;
  onClose: () => void;
  onSelectLanguage: (lang: Language) => void;
}

export function LanguageModal({
  book,
  intent,
  isOpen,
  onClose,
  onSelectLanguage,
}: LanguageModalProps) {
  const { language, t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !book) return null;

  const title = intent === 'read' ? t.modal.readTitle : t.modal.shelfTitle;
  const subtitle = intent === 'read' ? t.modal.readSubtitle : t.modal.shelfSubtitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[#FFFDF0] dark:bg-[#162038] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.modal.cancel}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#331103] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:text-[#FF5D1E] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-8">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3EB] dark:bg-slate-800 text-[#FF5D1E] dark:text-[#FF8E5E]">
            {intent === 'read' ? (
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            ) : (
              <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <h2 id="language-modal-title" className="text-xl font-bold text-[#331103] dark:text-slate-100">
            {title}
          </h2>
          <p className="mt-1.5 text-base font-normal leading-[1.6] text-[#331103] dark:text-slate-200">{subtitle}</p>
          <p className="mt-2 text-base font-medium text-[#331103] dark:text-slate-100">
            {book.title[language]}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3">
          <button
            type="button"
            lang="en"
            onClick={() => onSelectLanguage('en')}
            className="flex items-start justify-between gap-4 rounded-2xl border-2 border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-[#1E293B] p-4 text-left transition-colors hover:border-[#FF5D1E] hover:bg-[#FFF3EB]/40 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
          >
            <div>
              <p className="text-base font-medium text-[#331103] dark:text-slate-100">{t.modal.englishOption}</p>
              <p className="mt-0.5 text-[15px] font-normal text-[#331103] dark:text-slate-300">{t.modal.englishDesc}</p>
            </div>
            <span className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#F0F6FC] dark:bg-slate-700 px-2.5 py-1 text-[15px] font-medium text-[#331103] dark:text-slate-100 shrink-0">
              EN
            </span>
          </button>

          <button
            type="button"
            lang="bn"
            onClick={() => onSelectLanguage('bn')}
            className="flex items-start justify-between gap-4 rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-[#1E293B] p-4 text-left transition-colors hover:border-[#0D6E66] hover:bg-[#E6F4F3]/60 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E66]"
          >
            <div>
              <p className="text-base font-medium text-[#331103] dark:text-slate-100">{t.modal.banglaOption}</p>
              <p className="mt-0.5 text-[15px] font-normal text-[#331103] dark:text-slate-300">{t.modal.banglaDesc}</p>
            </div>
            <span className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#E6F4F3] dark:bg-slate-700 px-2.5 py-1 text-[15px] font-medium text-[#0D6E66] dark:text-teal-300 shrink-0">
              বাং
            </span>
          </button>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 px-5 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
          >
            {t.modal.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}
