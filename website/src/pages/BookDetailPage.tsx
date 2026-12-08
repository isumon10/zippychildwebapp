import React from 'react';
import { ArrowLeft, BookOpen, Clock, Layers, Volume2 } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { SafeImage } from '../components/SafeImage';
import { ZippyMascot } from '../components/ZippyMascot';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { useStoryTopics } from '../hooks/useStoryTopics';
import { BookDetailActions } from '../modules/books';
import { Language, isBookFree, resolveTopicLabel } from '../types/book';

interface BookDetailPageProps {
  slug: string;
}

export function BookDetailPage({ slug }: BookDetailPageProps) {
  const { language, t, toggleShelfBook, isOnShelf, isBookPurchased } = useLanguage();
  const { publishedBooks, publishedSeries, effectiveSiteConfig } = useContent();
  const { search, navigate } = useRouter();

  const bookDetailCfg = effectiveSiteConfig.pageSections.bookDetail;
  const { allConfiguredTopics } = useStoryTopics(language, '');
  const backLabel =
    bookDetailCfg.header.backToBooksBtn[language] ||
    bookDetailCfg.header.backToBooksBtn.en ||
    t.bookDetail.backToBooks;
  const audioBadgeLabel =
    bookDetailCfg.header.audioIncludedBadge[language] ||
    bookDetailCfg.header.audioIncludedBadge.en ||
    t.bookDetail.audioIncluded;
  const illustratedBadgeLabel =
    bookDetailCfg.header.illustratedStoryBadge[language] ||
    bookDetailCfg.header.illustratedStoryBadge.en ||
    t.bookDetail.illustratedStory;
  const minUnitLabel =
    bookDetailCfg.header.minUnit[language] ||
    bookDetailCfg.header.minUnit.en ||
    t.bookDetail.minUnit;
  const pagesUnitLabel =
    bookDetailCfg.header.pagesUnit[language] ||
    bookDetailCfg.header.pagesUnit.en ||
    t.bookDetail.pagesUnit;
  const readStoryLabel =
    bookDetailCfg.actions.readStoryBtn[language] ||
    bookDetailCfg.actions.readStoryBtn.en ||
    t.bookDetail.readStoryBtn;
  const addToShelfLabel =
    bookDetailCfg.actions.addToShelfBtn[language] ||
    bookDetailCfg.actions.addToShelfBtn.en ||
    t.bookDetail.addToShelfBtn;
  const savedToShelfLabel =
    bookDetailCfg.actions.savedToShelfBtn[language] ||
    bookDetailCfg.actions.savedToShelfBtn.en ||
    t.bookDetail.savedToShelfBtn;

  const book = publishedBooks.find((b) => b.slug === slug);
  const queryLang = new URLSearchParams(search).get('lang');
  const preferredLang: Language =
    queryLang === 'en' || queryLang === 'bn' ? queryLang : language;

  if (!book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto w-28 rounded-3xl bg-white p-2">
          <ZippyMascot pose="left" variant="full" alt="Zippy searching" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[var(--zippy-text)]">
          {t.catalog.emptyTitle}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/books')}
          className="zippy-btn-primary mt-6 rounded-2xl px-6 py-3 text-base font-medium cursor-pointer"
        >
          {backLabel}
        </button>
      </div>
    );
  }

  const series = publishedSeries.find((s) => s.id === book.seriesId) || null;
  const primaryTopicId = book.topics[0];
  const primaryTopic = allConfiguredTopics.find((topic) => topic.id === primaryTopicId) || null;
  const saved = isOnShelf(book.slug, preferredLang);

  const totalPages = book.pdfPageCounts?.[preferredLang] || book.pageCount || book.pages.length;
  const estimatedMinutes = Math.max(3, Math.round(totalPages * 0.42));

  const sameSeriesBooks = publishedBooks.filter(
    (item) => item.slug !== book.slug && item.seriesId === book.seriesId
  );
  const sharedTopicBooks = publishedBooks.filter(
    (item) =>
      item.slug !== book.slug &&
      item.seriesId !== book.seriesId &&
      item.topics.some((topicId) => book.topics.includes(topicId))
  );
  const fallbackBooks = publishedBooks.filter(
    (item) =>
      item.slug !== book.slug &&
      !sameSeriesBooks.some((s) => s.slug === item.slug) &&
      !sharedTopicBooks.some((s) => s.slug === item.slug)
  );
  const relatedBooks = [...sameSeriesBooks, ...sharedTopicBooks, ...fallbackBooks].slice(0, 3);

  const readerUrl = `/books/${book.slug}/read`;

  return (
    <div className="py-8 sm:py-12 transition-colors duration-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Minimal Back Navigation */}
        <a
          href="/books"
          onClick={(e) => {
            e.preventDefault();
            navigate('/books');
          }}
          className="zippy-btn zippy-btn-secondary inline-flex items-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-4 py-2 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </a>

        {/* Clean, Distraction-Free Book Header, Cover & Actions */}
        {bookDetailCfg.header.visible && (
          <section className="mt-6 rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 lg:p-10 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="lg:col-span-6">
                <div className="mx-auto max-w-md lg:max-w-none overflow-hidden rounded-[24px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 shadow-md">
                  <SafeImage
                    src={book.covers[preferredLang]}
                    alt={book.title[language]}
                    fallbackTitle={book.title[language]}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col items-start">
                <div className="flex flex-wrap items-center gap-2.5">
                  {series && (
                    <a
                      href={`/series?s=${series.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/series?s=${series.slug}`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4FB] dark:bg-slate-800 px-3.5 py-1.5 text-[14px] font-medium text-[var(--zippy-text)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Layers className="h-3.5 w-3.5 text-[var(--zippy-primary)]" aria-hidden="true" />
                      <span>{series.name[language]}</span>
                    </a>
                  )}

                  {primaryTopic && (
                    <a
                      href={`/books?topic=${primaryTopic.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/books?topic=${primaryTopic.slug}`);
                      }}
                      className="inline-flex items-center rounded-full border border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] px-3.5 py-1.5 text-[14px] font-medium text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      {resolveTopicLabel(primaryTopic.name, language)}
                    </a>
                  )}

                  {isBookFree(book) && (
                    <span className="inline-flex items-center rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3.5 py-1.5 text-[14px] font-semibold text-[var(--zippy-teal)] whitespace-nowrap shrink-0">
                      {language === 'bn' ? 'ফ্রি' : 'Free'}
                    </span>
                  )}

                  {book.hasAudio ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3.5 py-1.5 text-[14px] font-medium text-[var(--zippy-teal)] whitespace-nowrap shrink-0">
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{audioBadgeLabel}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3EB] dark:bg-slate-800 px-3.5 py-1.5 text-[14px] font-medium text-[#A83408] dark:text-[#FF8E5E] whitespace-nowrap shrink-0">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{illustratedBadgeLabel}</span>
                    </span>
                  )}
                </div>

                <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[2.625rem] font-bold leading-[1.2] text-balance text-[var(--zippy-text)]">
                  {book.title[language]}
                </h1>

                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-base font-medium text-[var(--zippy-text)]/85 tabular-nums">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Clock className="h-4 w-4 text-[var(--zippy-teal)]" aria-hidden="true" />
                    <span>
                      {formatNum(estimatedMinutes, language)} {minUnitLabel}
                    </span>
                  </span>
                  <span aria-hidden="true" className="opacity-35">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <BookOpen className="h-4 w-4 text-[var(--zippy-primary)]" aria-hidden="true" />
                    <span>
                      {formatNum(totalPages, language)} {pagesUnitLabel}
                    </span>
                  </span>
                </div>

                <BookDetailActions
                  book={book}
                  language={language}
                  readStoryLabel={readStoryLabel}
                  addToShelfLabel={addToShelfLabel}
                  savedToShelfLabel={savedToShelfLabel}
                  isSavedToShelf={saved}
                  isPurchased={isBookPurchased(book.id) || isBookPurchased(book.slug)}
                  onReadStory={() => navigate(readerUrl)}
                  onToggleShelf={() => toggleShelfBook(book.slug, preferredLang)}
                />
              </div>
            </div>
          </section>
        )}

        {/* Related Books / Same Series */}
        {bookDetailCfg.related.visible && relatedBooks.length > 0 && (
          <section className="mt-14 border-t border-[#331103]/10 dark:border-slate-800 pt-10">
            <h2 className="text-2xl font-bold text-[var(--zippy-text)]">
              {sameSeriesBooks.length > 0
                ? bookDetailCfg.related.sameSeriesTitle[language] ||
                  bookDetailCfg.related.sameSeriesTitle.en ||
                  t.bookDetail.relatedSameSeriesTitle
                : bookDetailCfg.related.relatedStoriesTitle[language] ||
                  bookDetailCfg.related.relatedStoriesTitle.en ||
                  t.bookDetail.relatedStoriesTitle}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {relatedBooks.map((item) => (
                <BookCard key={item.id} book={item} />
              ))}
            </div>
          </section>
        )}

        <CustomContentBlocks blocks={bookDetailCfg.customBlocks} className="mt-10" />
      </div>
    </div>
  );
}
