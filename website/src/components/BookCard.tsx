import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { Book, isBookFree } from '../types/book';
import { SafeImage } from './SafeImage';

interface BookCardProps {
  book: Book;
  preferredLang?: 'all' | 'en' | 'bn';
}

export function BookCard({ book, preferredLang = 'all' }: BookCardProps) {
  const { language, t } = useLanguage();
  const { publishedSeries, effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();
  const latestCfg = effectiveSiteConfig.pageSections?.landing?.latestBooks;
  const newBadgeLabel =
    latestCfg?.newBadge?.[language] || latestCfg?.newBadge?.en || t.latestBooks.newBadge;
  const readStoryLabel =
    latestCfg?.readStoryBtn?.[language] ||
    latestCfg?.readStoryBtn?.en ||
    t.latestBooks.readStoryBtn;

  const isFree = isBookFree(book);

  const series = publishedSeries.find((s) => s.id === book.seriesId);
  const targetUrl =
    preferredLang === 'en' || preferredLang === 'bn'
      ? `/books/${book.slug}?lang=${preferredLang}`
      : `/books/${book.slug}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(targetUrl);
  };

  return (
    <article className="group flex flex-col min-w-0">
      <a
        href={targetUrl}
        onClick={handleClick}
        className="flex flex-1 flex-col justify-between rounded-[20px] sm:rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-3 sm:p-6 shadow-[0_5px_0_0_rgba(51,17,3,0.06)] sm:shadow-[0_8px_0_0_rgba(51,17,3,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--zippy-primary)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
      >
        <div className="min-w-0">
          {/* Rich Cover Visual Frame Matching Story Worlds Cards */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[20px] bg-[var(--zippy-page-bg)] shadow-sm">
            <SafeImage
              src={book.covers.en}
              alt={`${book.title.en} — English cover`}
              fallbackTitle={book.title[language]}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />

            {/* Bangla Cover Layer: desktop-only hover/focus crossfade */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-0 opacity-0 transition-opacity duration-300 ease-out lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            >
              <SafeImage
                src={book.covers.bn}
                alt={`${book.title.bn} — Bangla cover`}
                fallbackTitle={book.title.bn}
                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
            </div>

            {/* Clean Localized "New" Badge on Newly Released Books */}
            {book.isNew && (
              <span className="zippy-btn absolute right-2 top-2 sm:right-3 sm:top-3 rounded-full border border-[var(--zippy-primary)]/20 bg-white px-2 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-[13px] font-semibold text-[var(--zippy-primary)] shadow-sm whitespace-nowrap">
                {newBadgeLabel}
              </span>
            )}

            {/* Clean Free Badge */}
            {isFree && (
              <span className="zippy-btn absolute left-2 top-2 sm:left-3 sm:top-3 rounded-full border border-[#0D6E66]/25 bg-[#E6F4F3] dark:bg-teal-950/80 px-2 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-[13px] font-semibold text-[#0D6E66] dark:text-teal-300 shadow-sm whitespace-nowrap">
                {language === 'bn' ? 'ফ্রি' : 'Free'}
              </span>
            )}
          </div>

          {/* Story Series Metadata */}
          {series && (
            <div className="mt-2.5 sm:mt-4 flex items-center justify-center text-xs sm:text-[15px] font-medium text-[var(--zippy-text)]">
              <span className="text-center line-clamp-1">{series.name[language]}</span>
            </div>
          )}

          {/* Clear Title (Bold 700) & Author / Publisher Byline */}
          <h3 className="mt-1.5 sm:mt-2.5 text-center text-sm sm:text-lg lg:text-xl font-bold leading-snug text-[var(--zippy-text)] group-hover:text-[var(--zippy-primary)] transition-colors">
            {book.title[language]}
          </h3>
          <p className="mt-1 sm:mt-1.5 text-center text-xs sm:text-[15px] font-medium text-[var(--zippy-text)]/75 leading-[1.45] sm:leading-[1.5]">
            Book by Zippy
          </p>
        </div>

        {/* Clean Secondary Action Button Matching "See full catalog" (Medium 500) */}
        <span className="zippy-btn zippy-btn-secondary mt-3 sm:mt-5 inline-flex items-center justify-center gap-1 sm:gap-1.5 self-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-3 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-[15px] font-medium transition-colors group-hover:border-[var(--zippy-primary)] group-hover:text-[var(--zippy-primary)] whitespace-nowrap shrink-0">
          <span>{readStoryLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        </span>
      </a>
    </article>
  );
}
