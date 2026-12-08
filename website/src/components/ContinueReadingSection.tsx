import React from 'react';
import { Play } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { SafeImage } from './SafeImage';

const HISTORY_CARD_THEMES = [
  'border-[#FAD5C3] bg-[#FFF3EB] shadow-[0_6px_0_0_#FAD5C3] dark:border-slate-700 dark:bg-[#2A1E1B] dark:shadow-[0_6px_0_0_#1A1210]',
  'border-[#BBE5DF] bg-[#EAF7F5] shadow-[0_6px_0_0_#C2E7E2] dark:border-slate-700 dark:bg-[#162C2B] dark:shadow-[0_6px_0_0_#0D1D1C]',
  'border-[#D8C9FA] bg-[#F2ECFE] shadow-[0_6px_0_0_#D8C9FA] dark:border-slate-700 dark:bg-[#241E38] dark:shadow-[0_6px_0_0_#171326]',
  'border-[#F5E09C] bg-[#FFF9E2] shadow-[0_6px_0_0_#EFE0AA] dark:border-slate-700 dark:bg-[#2B281B] dark:shadow-[0_6px_0_0_#1E1B12]',
];

export function ContinueReadingSection() {
  const {
    language,
    t,
    user,
    isAuthenticated,
    readingProgress,
  } = useLanguage();
  const { publishedBooks, effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();
  const continueCfg = effectiveSiteConfig.pageSections?.landing?.continueReading;

  // Completely hidden for Guest users or when disabled in CMS
  if (!isAuthenticated || continueCfg?.visible === false) {
    return null;
  }

  const greetingText =
    continueCfg?.cheerfulGreeting?.[language] ||
    continueCfg?.cheerfulGreeting?.en ||
    t.continueReading.cheerfulGreeting;
  const titleText =
    continueCfg?.title?.[language] || continueCfg?.title?.en || t.continueReading.title;
  const subtitleText =
    continueCfg?.subtitle?.[language] ||
    continueCfg?.subtitle?.en ||
    t.continueReading.subtitle;
  const resumeText =
    continueCfg?.resumeBtn?.[language] ||
    continueCfg?.resumeBtn?.en ||
    t.continueReading.resumeBtn;

  return (
    <section
      aria-labelledby="continue-reading-heading"
      className="border-b border-[#331103]/8 dark:border-slate-800 bg-[var(--zippy-section-bg)] py-12 sm:py-14 transition-colors duration-300"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Cheerful Greeting */}
        <div className="flex items-center gap-4">
          <div>
            {user && (
              <p className="text-[15px] font-medium text-[var(--zippy-primary)]">
                {greetingText} {user.name}!
              </p>
            )}
            <h2
              id="continue-reading-heading"
              className="mt-0.5 text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl"
            >
              {titleText}
            </h2>
            <p className="zippy-subtitle mt-1.5 text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
              {subtitleText}
            </p>
          </div>
        </div>

        {/* Reading Progress Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {readingProgress.map((item, idx) => {
            const book = publishedBooks.find((b) => b.slug === item.bookSlug);
            if (!book) return null;

            const percent = Math.round((item.currentPage / item.totalPages) * 100);
            const coverSrc = item.language === 'bn' ? book.covers.bn : book.covers.en;
            const langLabel =
              item.language === 'bn' ? t.continueReading.langTagBn : t.continueReading.langTagEn;
            const cardTheme = HISTORY_CARD_THEMES[idx % HISTORY_CARD_THEMES.length];

            return (
              <article
                key={item.bookSlug}
                className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-5 rounded-[28px] border-2 p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5 ${cardTheme}`}
              >
                <a
                  href={`/books/${book.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/books/${book.slug}`);
                  }}
                  className="relative aspect-[4/3] w-full sm:w-44 lg:w-48 shrink-0 overflow-hidden rounded-[20px] bg-white dark:bg-slate-800 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                >
                  <SafeImage
                    src={coverSrc}
                    alt={book.title[language]}
                    fallbackTitle={book.title[language]}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                </a>

                <div className="flex flex-1 flex-col justify-between min-w-0 self-stretch">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[15px] text-[#331103] dark:text-slate-300">
                      <span className="font-medium text-[#0D6E66] dark:text-teal-300">{langLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.lastReadAt[language]}</span>
                    </div>

                    <h3 className="mt-1 text-lg font-bold leading-snug text-[#331103] dark:text-slate-100">
                      <a
                        href={`/books/${book.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/books/${book.slug}`);
                        }}
                        className="hover:text-[#FF5D1E] dark:hover:text-[#FF8E5E] transition-colors"
                      >
                        {book.title[language]}
                      </a>
                    </h3>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[15px] font-medium text-[#331103] dark:text-slate-200 tabular-nums">
                        <span>
                          {t.continueReading.pageLabel} {formatNum(item.currentPage, language)}{' '}
                          {t.continueReading.ofLabel} {formatNum(item.totalPages, language)}
                        </span>
                        <span>{formatNum(percent, language)}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${book.title[language]} reading progress`}
                        className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/90 dark:bg-slate-800/90"
                      >
                        <div
                          className="h-full rounded-full bg-[#0D6E66] transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => navigate(`/books/${book.slug}/read?lang=${item.language}`)}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--zippy-primary)]/25 bg-white px-4 py-2 text-[15px] font-semibold text-[var(--zippy-primary)] shadow-xs transition-colors hover:border-[var(--zippy-primary)] hover:bg-[#FFF8F5] dark:border-[#FF8E5E]/35 dark:bg-slate-900 dark:text-[#FF8E5E] dark:hover:border-[#FF8E5E] dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>{resumeText}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
