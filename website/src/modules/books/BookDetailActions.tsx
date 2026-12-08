import React from 'react';
import { Bookmark, BookmarkCheck, Play, ShoppingBag } from 'lucide-react';
import { Book, Language } from '../../types/book';
import { formatPrice, resolveBookCommerceMeta } from './commerce';

export interface BookDetailActionsProps {
  book: Book;
  language: Language;
  readStoryLabel: string;
  addToShelfLabel: string;
  savedToShelfLabel: string;
  isSavedToShelf: boolean;
  isPurchased?: boolean;
  onReadStory: () => void;
  onToggleShelf: () => void;
  /** Optional slot for inserting future Buy eBook / Order Print Book buttons cleanly */
  commerceActionSlot?: React.ReactNode;
  onBuyNow?: (book: Book) => void;
}

/**
 * Modular Book Detail CTA group.
 * Currently renders Read Story + Add to My Shelf in free mode, with a clean slot
 * ready to plug in future eBook / print-book purchase actions.
 */
export function BookDetailActions({
  book,
  language,
  readStoryLabel,
  addToShelfLabel,
  savedToShelfLabel,
  isSavedToShelf,
  isPurchased = false,
  onReadStory,
  onToggleShelf,
  commerceActionSlot,
  onBuyNow,
}: BookDetailActionsProps) {
  const commerce = resolveBookCommerceMeta(book);
  const showFutureCommerceButton =
    commerce.isPurchasable && commerce.accessType === 'paid' && !isPurchased && Boolean(onBuyNow);

  return (
    <div className="mt-8 flex w-full flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
      <button
        type="button"
        onClick={onReadStory}
        className="zippy-btn-primary inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 text-base font-medium shadow-[0_4px_0_0_rgba(0,0,0,0.2)] transition-all hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
        <span>{readStoryLabel}</span>
      </button>

      <button
        type="button"
        onClick={onToggleShelf}
        aria-pressed={isSavedToShelf}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl border-2 px-6 py-3.5 text-base font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
          isSavedToShelf
            ? 'border-[var(--zippy-teal)] bg-[#E6F4F3] dark:bg-teal-950/70 text-[var(--zippy-teal)]'
            : 'border-[#331103]/20 dark:border-slate-500 bg-[var(--zippy-sec-btn-bg)] text-[var(--zippy-sec-btn-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)]'
        }`}
      >
        {isSavedToShelf ? (
          <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{isSavedToShelf ? savedToShelfLabel : addToShelfLabel}</span>
      </button>

      {commerceActionSlot}

      {showFutureCommerceButton && onBuyNow && (
        <button
          type="button"
          onClick={() => onBuyNow(book)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#0D6E66] bg-[#0D6E66] px-6 py-3.5 text-base font-medium text-white shadow-[0_4px_0_0_#074843] transition-all hover:-translate-y-0.5 hover:bg-[#09544E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>
            {language === 'bn'
              ? `কিনুন (${formatPrice(commerce.effectivePriceBDT, 'BDT', 'bn')})`
              : `Buy (${formatPrice(commerce.effectivePriceBDT, 'BDT', 'en')})`}
          </span>
        </button>
      )}
    </div>
  );
}
