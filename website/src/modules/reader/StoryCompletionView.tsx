import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { ZippyMascot } from '../../components/ZippyMascot';
import { UI_COPY, formatNum } from '../../data/translations';
import { Book, Language, isBookFree } from '../../types/book';
import { RecommendedBookEntry } from './recommendations';

interface StoryCompletionViewProps {
  book: Book;
  storyLang: Language;
  isSavedToShelf: boolean;
  recommendations: RecommendedBookEntry[];
  isFullscreenDark?: boolean;
  onReadAgain: () => void;
  onBackToLastPage: () => void;
  onToggleShelf: () => void;
  onReadRecommended: (book: Book) => void;
  onViewRecommended: (book: Book) => void;
}

export function StoryCompletionView({
  book,
  storyLang,
  isSavedToShelf,
  recommendations,
  isFullscreenDark = false,
  onReadAgain,
  onBackToLastPage,
  onToggleShelf,
  onReadRecommended,
  onViewRecommended,
}: StoryCompletionViewProps) {
  const isBn = storyLang === 'bn';
  const otherLang: Language = isBn ? 'en' : 'bn';
  const copy = UI_COPY[storyLang];
  const visibleRecommendations = recommendations.slice(0, 3);
  const hasSeriesNext = visibleRecommendations.some((entry) => entry.reason === 'series_next');
  const hasNewRelease = visibleRecommendations.some((entry) => entry.reason === 'new_release');

  const sectionSubtitle = hasSeriesNext && hasNewRelease
    ? isBn
      ? 'এই সিরিজের পরের গল্প ও নতুন প্রকাশিত গল্প'
      : 'Next in this series & latest releases'
    : hasSeriesNext
      ? isBn
        ? 'এই সিরিজের পরবর্তী গল্পসমূহ'
        : 'Next books in this series'
      : isBn
        ? 'নতুন প্রকাশিত গল্প'
        : 'New Releases';

  return (
    <div
      lang={storyLang}
      className="mx-auto w-full max-w-5xl py-4 sm:py-6 lg:py-8 transition-colors duration-200"
    >
      {/* Warm Story Completion Hero */}
      <div
        className={`rounded-[24px] sm:rounded-[28px] border p-5 sm:p-8 text-center ${
          isFullscreenDark
            ? 'border-white/15 bg-white/5 text-slate-100'
            : 'border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800/75 text-[#331103] dark:text-slate-100'
        }`}
      >
        <div className="mx-auto flex flex-col items-center">
          <div className="flex items-center gap-3">
            <div className="w-16 sm:w-20 rounded-2xl bg-white p-1.5 shadow-sm">
              <ZippyMascot pose="front" variant="full" alt="Zippy cheering" />
            </div>
          </div>

          <div
            className={`mt-4 inline-flex items-center gap-1.5 text-sm font-semibold ${
              isFullscreenDark
                ? 'text-teal-300'
                : 'text-[#0D6E66] dark:text-teal-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isBn ? 'সম্পূর্ণ পড়া হয়েছে' : 'Finished Reading'}
            </span>
          </div>

          <h2
            className={`mt-2 text-2xl sm:text-3xl font-bold text-balance ${
              isFullscreenDark
                ? 'text-white'
                : 'text-[#331103] dark:text-slate-50'
            }`}
          >
            {isBn ? 'গল্পটি শেষ হয়েছে!' : 'Story Completed!'}
          </h2>

          <p
            className={`mt-2 max-w-xl text-sm sm:text-base leading-relaxed ${
              isFullscreenDark
                ? 'text-slate-200'
                : 'text-[#331103]/80 dark:text-slate-300'
            }`}
          >
            {isBn
              ? `তুমি “${book.title.bn}” গল্পটি পুরোটা পড়ে শেষ করেছো।`
              : `You reached the end of “${book.title.en}”.`}
          </p>

          {/* Primary Actions: Read Again & Add to My Shelf */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              lang={storyLang}
              onClick={onReadAgain}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#FF5D1E] px-6 py-2.5 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] transition-all hover:bg-[#E54E12] active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isBn ? 'আবার পড়ুন' : 'Read Again'}</span>
            </button>

            <button
              type="button"
              lang={storyLang}
              onClick={onToggleShelf}
              aria-pressed={isSavedToShelf}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 px-5 py-2.5 text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                isSavedToShelf
                  ? isFullscreenDark
                    ? 'border-teal-400/50 bg-teal-950/70 text-teal-200'
                    : 'border-[#0D6E66]/40 bg-[#E6F4F3] dark:bg-teal-950/60 text-[#0D6E66] dark:text-teal-300'
                  : isFullscreenDark
                    ? 'border-white/25 bg-white/10 text-white hover:border-[#FF8E5E] hover:text-[#FF8E5E]'
                    : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E]'
              }`}
            >
              {isSavedToShelf ? (
                <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isSavedToShelf
                  ? copy.bookDetail.savedToShelfBtn
                  : isBn
                    ? 'মাই শেলফে রাখুন'
                    : 'Add to My Shelf'}
              </span>
            </button>
          </div>

          <button
            type="button"
            lang={storyLang}
            onClick={onBackToLastPage}
            className={`mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium underline-offset-4 hover:underline cursor-pointer ${
              isFullscreenDark
                ? 'text-slate-300 hover:text-white'
                : 'text-[#331103]/70 dark:text-slate-300 hover:text-[#FF5D1E]'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'শেষ পাতায় ফিরুন' : 'Back to last page'}</span>
          </button>
        </div>
      </div>

      {/* 3-Book Recommendation Section */}
      {visibleRecommendations.length > 0 && (
        <section
          aria-labelledby="story-completion-recommendations"
          className="mt-8 sm:mt-10"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3
                id="story-completion-recommendations"
                className={`text-xl sm:text-2xl font-bold ${
                  isFullscreenDark
                    ? 'text-white'
                    : 'text-[#331103] dark:text-slate-50'
                }`}
              >
                {isBn ? 'পরের গল্পগুলো' : 'Recommended Next Reads'}
              </h3>
              <p
                className={`mt-1 text-sm ${
                  isFullscreenDark
                    ? 'text-slate-300'
                    : 'text-[#331103]/75 dark:text-slate-300'
                }`}
              >
                {sectionSubtitle}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
            {visibleRecommendations.map((entry) => {
              const rec = entry.book;
              const recAudioUrl = rec.audioUrls?.[storyLang] || rec.audioUrl || '';
              const recHasAudio = Boolean(recAudioUrl.trim()) || Boolean(rec.hasAudio);
              const primaryTitle = rec.title[storyLang] || rec.title.en;
              const secondaryTitle = rec.title[otherLang] || '';
              const showSecondaryTitle =
                Boolean(secondaryTitle) && secondaryTitle.trim() !== primaryTitle.trim();

              return (
                <article
                  key={rec.id}
                  className={`group flex flex-col justify-between rounded-[24px] border-2 p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                    isFullscreenDark
                      ? 'border-white/15 bg-slate-900/90 text-slate-100 hover:border-[#FF5D1E]/70'
                      : 'border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#1E293B] text-[#331103] dark:text-slate-100 shadow-[0_6px_0_0_rgba(51,17,3,0.05)] hover:border-[#FF5D1E]/60'
                  }`}
                >
                  <div>
                    <a
                      href={`/books/${rec.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onViewRecommended(rec);
                      }}
                      className={`relative block overflow-hidden rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                        isFullscreenDark
                          ? 'bg-slate-800'
                          : 'bg-[#FAF7EE] dark:bg-slate-800'
                      }`}
                    >
                      <SafeImage
                        src={rec.covers[storyLang] || rec.covers.en}
                        alt={primaryTitle}
                        fallbackTitle={primaryTitle}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {isBookFree(rec) && (
                        <span className="zippy-btn absolute left-2 top-2 rounded-full border border-[#0D6E66]/25 bg-[#E6F4F3] dark:bg-teal-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D6E66] dark:text-teal-300 shadow-sm whitespace-nowrap">
                          {storyLang === 'bn' ? 'ফ্রি' : 'Free'}
                        </span>
                      )}
                    </a>

                    {/* Quiet unboxed context + Audio / Illustrated badge */}
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          entry.reason === 'series_next'
                            ? isFullscreenDark
                              ? 'text-[#FF8E5E]'
                              : 'text-[#FF5D1E]'
                            : isFullscreenDark
                              ? 'text-slate-300'
                              : 'text-[#331103]/70 dark:text-slate-300'
                        }`}
                      >
                        {entry.reason === 'series_next'
                          ? entry.seriesName
                            ? `${entry.seriesName[storyLang]}${
                                entry.seriesPartNumber
                                  ? ` · ${
                                      isBn
                                        ? `পর্ব ${formatNum(entry.seriesPartNumber, 'bn')}`
                                        : `Part ${entry.seriesPartNumber}`
                                    }`
                                  : ''
                              }`
                            : isBn
                              ? 'সিরিজের পরের বই'
                              : 'Next in Series'
                          : isBn
                            ? 'নতুন প্রকাশিত গল্প'
                            : 'New Release'}
                      </span>

                      {recHasAudio ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                            isFullscreenDark
                              ? 'bg-teal-950/80 text-teal-300'
                              : 'bg-[#E6F4F3] dark:bg-teal-950/70 text-[#0D6E66] dark:text-teal-300'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{copy.bookDetail.audioIncluded}</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                            isFullscreenDark
                              ? 'bg-white/10 text-[#FF8E5E]'
                              : 'bg-[#FFF3EB] dark:bg-slate-800 text-[#A83408] dark:text-[#FF8E5E]'
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{copy.bookDetail.illustratedStory}</span>
                        </span>
                      )}
                    </div>

                    {/* Bilingual Titles */}
                    <h4 className="mt-2.5 text-base sm:text-lg font-bold leading-snug">
                      <a
                        href={`/books/${rec.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onViewRecommended(rec);
                        }}
                        className="hover:text-[#FF5D1E] transition-colors"
                      >
                        {primaryTitle}
                      </a>
                    </h4>

                    {showSecondaryTitle && (
                      <p
                        lang={otherLang}
                        className={`mt-0.5 text-xs sm:text-sm font-medium leading-snug ${
                          isFullscreenDark
                            ? 'text-slate-300'
                            : 'text-[#331103]/70 dark:text-slate-300'
                        }`}
                      >
                        {secondaryTitle}
                      </p>
                    )}
                  </div>

                  {/* Direct Read Story & View Book Actions */}
                  <div
                    className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${
                      isFullscreenDark
                        ? 'border-white/10'
                        : 'border-[#331103]/10 dark:border-slate-700'
                    }`}
                  >
                    <a
                      href={`/books/${rec.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onViewRecommended(rec);
                      }}
                      className={`text-xs sm:text-sm font-medium underline-offset-4 hover:underline whitespace-nowrap ${
                        isFullscreenDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-[#331103]/75 dark:text-slate-300 hover:text-[#FF5D1E]'
                      }`}
                    >
                      {isBn ? 'বই দেখুন' : 'View Book'}
                    </a>

                    <button
                      type="button"
                      lang={storyLang}
                      onClick={() => onReadRecommended(rec)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#FF5D1E] px-4 py-1.5 text-sm font-semibold text-[#331103] shadow-[0_2px_0_0_#A83408] transition-all hover:bg-[#E54E12] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                      <span>{isBn ? 'গল্প পড়ুন' : 'Read Story'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
