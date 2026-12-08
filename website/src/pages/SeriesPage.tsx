import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Layers, Play, Volume2 } from 'lucide-react';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { SafeImage } from '../components/SafeImage';
import { sortBooksBySeriesOrder, useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { isBookFree } from '../types/book';

const SERIES_CARD_SURFACE = [
  'bg-[#E3F5F3]/70 dark:bg-[#172C33]',
  'bg-[#FFF3EB]/80 dark:bg-[#2A1E1B]',
  'bg-[#FEF3C7]/65 dark:bg-[#2B281B]',
];

export function SeriesPage() {
  const { language, t } = useLanguage();
  const { publishedBooks, publishedSeries, effectiveSiteConfig } = useContent();
  const { search, navigate } = useRouter();
  const isBn = language === 'bn';

  const seriesCfg = effectiveSiteConfig.pageSections.series;
  const pageTitle = seriesCfg.header.title[language] || seriesCfg.header.title.en || t.seriesPage.title;
  const pageSubtitle =
    seriesCfg.header.subtitle[language] || seriesCfg.header.subtitle.en || t.seriesPage.subtitle;
  const allSeriesTabLabel =
    seriesCfg.header.allSeriesTab[language] ||
    seriesCfg.header.allSeriesTab.en ||
    t.seriesPage.allSeriesTab;
  const exploreSeriesBtnLabel =
    seriesCfg.list.exploreSeriesBtn[language] ||
    seriesCfg.list.exploreSeriesBtn.en ||
    t.seriesShowcase.exploreSeries;
  const readStoryBtnLabel =
    seriesCfg.list.readStoryBtn[language] ||
    seriesCfg.list.readStoryBtn.en ||
    t.bookDetail.readStoryBtn;

  const initialSlug = new URLSearchParams(search).get('s') || 'all';
  const [activeSlug, setActiveSlug] = useState<string>(initialSlug);

  useEffect(() => {
    const param = new URLSearchParams(search).get('s') || 'all';
    setActiveSlug(param);
  }, [search]);

  const handleSelectSeries = (slug: string) => {
    setActiveSlug(slug);
    navigate(slug === 'all' ? '/series' : `/series?s=${slug}`);
  };

  const activeSeries = publishedSeries.find((s) => s.slug === activeSlug) || null;
  const filteredBooks = activeSeries
    ? sortBooksBySeriesOrder(
        publishedBooks.filter((book) => book.seriesId === activeSeries.id),
        activeSeries
      )
    : publishedBooks;

  const formatBookCount = (count: number) => {
    if (isBn) {
      return `${formatNum(count, 'bn')}টি বই`;
    }
    return count === 1 ? '1 Book in Series' : `${count} Books in Series`;
  };

  return (
    <div className="py-10 sm:py-14 transition-colors duration-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Filter Card */}
        {seriesCfg.header.visible && (
          <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-3xl font-bold text-[var(--zippy-text)] sm:text-4xl">
                  {pageTitle}
                </h1>
                <p className="zippy-subtitle mt-2 max-w-[60ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]/85">
                  {pageSubtitle}
                </p>
              </div>

              {activeSeries && (
                <button
                  type="button"
                  onClick={() => handleSelectSeries('all')}
                  className="zippy-btn-secondary inline-flex items-center gap-1.5 self-start rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-4 py-2 text-sm font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{allSeriesTabLabel}</span>
                </button>
              )}
            </div>

            {/* Interactive Series Filter Tabs */}
            <div
              role="tablist"
              aria-label={pageTitle}
              className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#331103]/10 dark:border-slate-700 pt-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSlug === 'all'}
                onClick={() => handleSelectSeries('all')}
                className={`rounded-full border-2 px-4 py-2 text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                  activeSlug === 'all'
                    ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)]'
                    : 'border-[#331103]/20 dark:border-slate-500 bg-[var(--zippy-card-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)]'
                }`}
              >
                {allSeriesTabLabel}
              </button>

              {publishedSeries.map((series) => {
                const selected = activeSlug === series.slug;
                return (
                  <button
                    key={series.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleSelectSeries(series.slug)}
                    className={`rounded-full border-2 px-4 py-2 text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                      selected
                        ? 'border-[var(--zippy-teal)] bg-[var(--zippy-teal)] text-white'
                        : 'border-[#331103]/20 dark:border-slate-500 bg-[var(--zippy-card-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)]'
                    }`}
                  >
                    {series.name[language]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {seriesCfg.list.visible && (
          <>
            {/* Dedicated Series Detail Banner */}
            {activeSeries ? (
              <section
                aria-labelledby="active-series-heading"
                className="mt-8 overflow-hidden rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]"
              >
                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
                  <div className="lg:col-span-5">
                    <div className="h-full overflow-hidden rounded-[22px] border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900">
                      <SafeImage
                        src={activeSeries.coverPreview}
                        alt={activeSeries.name[language]}
                        fallbackTitle={activeSeries.name[language]}
                        className="aspect-[4/3] h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col justify-center lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--zippy-teal)] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {t.latestBooks.agesPrefix} {formatNum(activeSeries.ageRange, language)}
                        </span>
                      </span>
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <span>{formatBookCount(filteredBooks.length)}</span>
                    </div>

                    <h2
                      id="active-series-heading"
                      className="mt-2.5 text-2xl sm:text-3xl font-bold text-balance text-[var(--zippy-text)]"
                    >
                      {activeSeries.name[language]}
                    </h2>

                    <p className="mt-3 max-w-[62ch] text-base font-normal leading-[1.65] text-[var(--zippy-text)]/85">
                      {activeSeries.description[language]}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              /* All Series Overview Strip */
              <section aria-label={pageTitle} className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
                {publishedSeries.length > 0
                  ? publishedSeries.map((series, idx) => {
                      const count = publishedBooks.filter((b) => b.seriesId === series.id).length;
                      return (
                        <button
                          key={series.id}
                          type="button"
                          onClick={() => handleSelectSeries(series.slug)}
                          className={`group flex flex-col justify-between rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 p-5 text-left shadow-[0_6px_0_0_rgba(51,17,3,0.05)] transition-all hover:-translate-y-0.5 hover:border-[var(--zippy-primary)]/60 cursor-pointer ${
                            SERIES_CARD_SURFACE[idx % SERIES_CARD_SURFACE.length]
                          }`}
                        >
                          <div>
                            <div className="overflow-hidden rounded-[18px] bg-white dark:bg-slate-900">
                              <SafeImage
                                src={series.coverPreview}
                                alt={series.name[language]}
                                fallbackTitle={series.name[language]}
                                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            </div>
                            <div className="mt-3.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--zippy-teal)] tabular-nums">
                              <span>
                                {t.latestBooks.agesPrefix} {formatNum(series.ageRange, language)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatBookCount(count)}</span>
                            </div>
                            <h2 className="mt-1.5 text-lg sm:text-xl font-bold text-[#331103] dark:text-slate-50 group-hover:text-[var(--zippy-primary)] transition-colors">
                              {series.name[language]}
                            </h2>
                            <p className="mt-1.5 text-sm sm:text-base leading-[1.55] text-[#331103]/80 dark:text-slate-200">
                              {series.description[language]}
                            </p>
                          </div>

                          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--zippy-primary)]">
                            <span>{exploreSeriesBtnLabel}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })
                  : [0, 1, 2].map((idx) => (
                      <div
                        key={`empty-series-card-${idx}`}
                        className={`flex flex-col justify-between rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 p-5 text-left ${
                          SERIES_CARD_SURFACE[idx % SERIES_CARD_SURFACE.length]
                        }`}
                      >
                        <div>
                          <div className="overflow-hidden rounded-[18px] bg-white dark:bg-slate-900">
                            <SafeImage
                              src=""
                              alt={isBn ? 'সিরিজ প্লেসহোল্ডার' : 'Empty series placeholder'}
                              fallbackTitle={
                                idx === 0
                                  ? isBn
                                    ? 'এখনো কোনো সিরিজ যোগ করা হয়নি'
                                    : 'No story series added yet'
                                  : undefined
                              }
                              className="aspect-[4/3] w-full object-cover"
                            />
                          </div>
                          <h2 className="mt-3.5 text-lg sm:text-xl font-bold text-[#331103]/80 dark:text-slate-100">
                            {isBn ? 'কোনো সিরিজ নেই' : 'No Series Yet'}
                          </h2>
                          <p className="mt-1.5 text-sm sm:text-base leading-[1.55] text-[#331103]/65 dark:text-slate-300">
                            {isBn
                              ? 'অ্যাডমিন প্যানেল থেকে নতুন সিরিজ যোগ করুন।'
                              : 'Create a story series in Admin to see it here.'}
                          </p>
                        </div>
                        <span className="mt-4 inline-flex items-center text-sm font-semibold text-[#331103]/45 dark:text-slate-400">
                          {isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                        </span>
                      </div>
                    ))}
              </section>
            )}

            {/* Ordered Series Book List */}
            <section aria-labelledby="series-books-list-heading" className="mt-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="series-books-list-heading"
                  className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]"
                >
                  {activeSeries
                    ? seriesCfg.list.singleSeriesHeading[language] ||
                      seriesCfg.list.singleSeriesHeading.en
                    : seriesCfg.list.allSeriesHeading[language] ||
                      seriesCfg.list.allSeriesHeading.en}
                </h2>
                <span className="text-sm font-semibold text-[var(--zippy-text)]/70 tabular-nums">
                  {formatBookCount(filteredBooks.length)}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredBooks.length > 0
                  ? filteredBooks.map((book, idx) => {
                      const partNumber = idx + 1;
                      const totalPages = book.pdfPageCounts?.[language] || book.pageCount || book.pages.length;
                      const estimatedMinutes = Math.max(3, Math.round(totalPages * 0.42));
                      const bookSeries = publishedSeries.find((s) => s.id === book.seriesId);
                      const isFree = isBookFree(book);

                      return (
                        <article
                          key={book.id}
                          className="group flex flex-col justify-between rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5 shadow-[0_6px_0_0_rgba(51,17,3,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--zippy-primary)]/55"
                        >
                          <div>
                            <a
                              href={`/books/${book.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/books/${book.slug}`);
                              }}
                              className="relative block overflow-hidden rounded-[20px] bg-[#FAF7EE] dark:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                            >
                              <SafeImage
                                src={book.covers[language]}
                                alt={book.title[language]}
                                fallbackTitle={book.title[language]}
                                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                              {isFree && (
                                <span className="zippy-btn absolute left-2 top-2 sm:left-3 sm:top-3 rounded-full border border-[#0D6E66]/25 bg-[#E6F4F3] dark:bg-teal-950/80 px-2 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-[13px] font-semibold text-[#0D6E66] dark:text-teal-300 shadow-sm whitespace-nowrap">
                                  {language === 'bn' ? 'ফ্রি' : 'Free'}
                                </span>
                              )}
                            </a>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-bold text-[var(--zippy-primary)] tabular-nums">
                                {activeSeries
                                  ? isBn
                                    ? `পর্ব ${formatNum(partNumber, 'bn')}`
                                    : `Part ${partNumber}`
                                  : bookSeries?.name[language]}
                              </span>

                              {book.hasAudio ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3 py-0.5 text-xs font-semibold text-[var(--zippy-teal)] whitespace-nowrap">
                                  <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{t.bookDetail.audioIncluded}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EB] dark:bg-slate-800 px-3 py-0.5 text-xs font-semibold text-[#A83408] dark:text-[#FF8E5E] whitespace-nowrap">
                                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{t.bookDetail.illustratedStory}</span>
                                </span>
                              )}
                            </div>

                            <h3 className="mt-2 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)]">
                              <a
                                href={`/books/${book.slug}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  navigate(`/books/${book.slug}`);
                                }}
                                className="hover:text-[var(--zippy-primary)] transition-colors"
                              >
                                {book.title[language]}
                              </a>
                            </h3>

                            <p className="mt-1.5 text-sm sm:text-[15px] leading-[1.55] text-[var(--zippy-text)]/80">
                              {book.subtitle[language]}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-[var(--zippy-text)]/75 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-[var(--zippy-teal)]" aria-hidden="true" />
                                <span>
                                  {formatNum(estimatedMinutes, language)} {t.bookDetail.minUnit}
                                </span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {formatNum(totalPages, language)} {t.bookDetail.pagesUnit}
                              </span>
                            </div>
                          </div>

                          <div className="mt-5 pt-3 border-t border-[#331103]/10 dark:border-slate-700/80 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => navigate(`/books/${book.slug}`)}
                              className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                              <span>{readStoryBtnLabel}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })
                  : [0, 1, 2].map((idx) => (
                      <article
                        key={`empty-series-book-${idx}`}
                        className="flex flex-col justify-between rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5"
                      >
                        <div>
                          <div className="overflow-hidden rounded-[20px] bg-[#FAF7EE] dark:bg-slate-800">
                            <SafeImage
                              src=""
                              alt={isBn ? 'বইয়ের প্লেসহোল্ডার' : 'Empty storybook placeholder'}
                              fallbackTitle={
                                idx === 0
                                  ? isBn
                                    ? 'এখনো কোনো বই যোগ করা হয়নি'
                                    : 'No storybooks in this series yet'
                                  : undefined
                              }
                              className="aspect-[4/3] w-full object-cover"
                            />
                          </div>
                          <h3 className="mt-4 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)]/80">
                            {isBn ? 'এখনো কোনো বই নেই' : 'No storybooks yet'}
                          </h3>
                          <p className="mt-1.5 text-sm sm:text-[15px] leading-[1.55] text-[var(--zippy-text)]/60">
                            {isBn
                              ? 'অ্যাডমিন থেকে বই যুক্ত করলে এখানে দেখাবে।'
                              : 'Publish storybooks from Admin to display them here.'}
                          </p>
                        </div>
                        <div className="mt-5 pt-3 border-t border-[#331103]/10 dark:border-slate-700/80 flex items-center justify-end">
                          <span className="inline-flex items-center rounded-full border-2 border-dashed border-[#331103]/15 dark:border-slate-600 px-5 py-2 text-sm font-medium text-[var(--zippy-text)]/45">
                            {isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                          </span>
                        </div>
                      </article>
                    ))}
              </div>
            </section>
          </>
        )}

        <CustomContentBlocks blocks={seriesCfg.customBlocks} className="mt-10" />
      </div>
    </div>
  );
}
