import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { ZippyMascot } from '../components/ZippyMascot';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { useStoryTopics } from '../hooks/useStoryTopics';
import { StoryTopicId, resolveTopicLabel } from '../types/book';

type TopicFilter = 'all' | StoryTopicId;

export function CatalogPage() {
  const { language, bedtimeMode, t } = useLanguage();
  const { publishedBooks, effectiveSiteConfig } = useContent();
  const { search } = useRouter();
  const params = new URLSearchParams(search);
  const rawTopic = params.get('topic');
  const isBn = language === 'bn';

  const catalogCfg = effectiveSiteConfig.pageSections.catalog;
  const pageTitle = catalogCfg.header.title[language] || catalogCfg.header.title.en || t.catalog.title;
  const pageSubtitle =
    catalogCfg.header.subtitle[language] || catalogCfg.header.subtitle.en || t.catalog.subtitle;
  const searchPlaceholder =
    catalogCfg.header.searchPlaceholder[language] ||
    catalogCfg.header.searchPlaceholder.en ||
    t.catalog.searchPlaceholder;
  const allTopicsBadgeText =
    catalogCfg.header.allTopicsBadge[language] ||
    catalogCfg.header.allTopicsBadge.en ||
    t.catalog.filterAllTopics;
  const mobileFilterLabel =
    catalogCfg.header.mobileFilterBtn[language] ||
    catalogCfg.header.mobileFilterBtn.en ||
    (isBn ? 'ফিল্টার' : 'Filter');

  const { allTopicsLabel, allConfiguredTopics } = useStoryTopics(language, allTopicsBadgeText);

  const normalizeTopicParam = (val: string | null): TopicFilter => {
    if (!val) return 'all';
    const match = allConfiguredTopics.find((topic) => topic.slug === val || topic.id === val);
    return match ? match.id : 'all';
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<TopicFilter>(() =>
    normalizeTopicParam(rawTopic)
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextParams = new URLSearchParams(search);
    setSelectedTopic(normalizeTopicParam(nextParams.get('topic')));
  }, [search, allConfiguredTopics]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolling(true);
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      scrollTimerRef.current = window.setTimeout(() => {
        setIsScrolling(false);
        scrollTimerRef.current = null;
      }, 360);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileDrawerOpen]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedTopicObj = allConfiguredTopics.find((topic) => topic.id === selectedTopic);
    return publishedBooks
      .filter((book) => {
        const matchesTopic =
          selectedTopic === 'all' ||
          book.topics.includes(selectedTopic) ||
          Boolean(selectedTopicObj?.bookSlugs?.includes(book.slug));
        if (!matchesTopic) return false;

        if (!q) return true;
        return (
          book.title.en.toLowerCase().includes(q) ||
          book.title.bn.toLowerCase().includes(q) ||
          book.subtitle.en.toLowerCase().includes(q) ||
          book.subtitle.bn.toLowerCase().includes(q) ||
          book.author.en.toLowerCase().includes(q) ||
          book.author.bn.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }, [publishedBooks, searchQuery, selectedTopic, allConfiguredTopics]);

  const resetAll = () => {
    setSearchQuery('');
    setSelectedTopic('all');
  };

  const activeFilterCount = (searchQuery.trim() ? 1 : 0) + (selectedTopic !== 'all' ? 1 : 0);

  return (
    <div className="py-4 sm:py-6 md:py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {catalogCfg.header.visible && (
          <div className="rounded-[24px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-4 sm:p-5 md:p-6 shadow-[0_6px_0_0_rgba(51,17,3,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <h1 className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl">
                  {pageTitle}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSearchExpanded((prev) => !prev)}
                  aria-expanded={searchExpanded}
                  aria-label={language === 'bn' ? 'সার্চ করুন' : 'Toggle search'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Expandable Search Bar */}
            {(searchExpanded || searchQuery) && (
              <div className="mt-3 relative w-full">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--zippy-text)]/70"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  autoFocus
                  className="w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#F0F6FC] dark:bg-slate-800 py-2 pl-10 pr-9 text-base font-normal text-[#331103] dark:text-slate-100 placeholder:text-[#331103]/60 dark:placeholder:text-slate-400 focus:border-[var(--zippy-primary)] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#331103]/70 hover:text-[#331103] dark:text-slate-300 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            {/* Story Topic Filter Chips right below h1 */}
            {allConfiguredTopics.length > 0 && (
              <div
                role="group"
                aria-label="Filter by story topic"
                className="mt-3.5 flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTopic('all')}
                  aria-pressed={selectedTopic === 'all'}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] sm:text-[14px] font-medium whitespace-nowrap transition-colors ${
                    selectedTopic === 'all'
                      ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)]'
                      : 'border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                  }`}
                >
                  {allTopicsLabel}
                </button>
                {allConfiguredTopics.map((topic) => {
                  const active = selectedTopic === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedTopic(topic.id)}
                      aria-pressed={active}
                      className={`rounded-full border px-3.5 py-1.5 text-[13px] sm:text-[14px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)]'
                          : 'border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                      }`}
                    >
                      {resolveTopicLabel(topic.name, language)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {catalogCfg.grid.visible && (
          <>
            {/* Count Line + Active Filter Quick Reset */}
            <div className="mt-3 md:mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] sm:text-[15px] font-medium text-[var(--zippy-text)] tabular-nums">
                {t.catalog.showingCount} {formatNum(filteredBooks.length, language)}{' '}
                {t.catalog.ofTotal} {formatNum(publishedBooks.length, language)} {t.catalog.booksWord}
              </p>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="md:hidden inline-flex items-center gap-1 rounded-full border border-[var(--zippy-primary)]/35 bg-[#FFF3EB] dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-[var(--zippy-primary)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {catalogCfg.grid.resetFiltersBtn[language] ||
                      catalogCfg.grid.resetFiltersBtn.en ||
                      t.catalog.resetFilters}
                  </span>
                </button>
              )}
            </div>

            {/* Grid or Playful Zippy Empty State */}
            {filteredBooks.length > 0 ? (
              <div className="mt-4 sm:mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {filteredBooks.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            ) : (
              <div className="mt-8 flex flex-col items-center rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[#FFFDD0]/65 dark:bg-[#162038] px-6 py-10 text-center shadow-[0_6px_0_0_rgba(51,17,3,0.06)]">
                <div className={`w-28 sm:w-32 rounded-3xl ${bedtimeMode ? 'bg-white/95 p-2' : ''}`}>
                  <ZippyMascot
                    pose="left"
                    variant="full"
                    alt="Zippy searching for a storybook"
                  />
                </div>
                <h2 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
                  {catalogCfg.grid.emptyTitle[language] ||
                    catalogCfg.grid.emptyTitle.en ||
                    t.catalog.emptyTitle}
                </h2>
                <p className="mt-2 max-w-[52ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                  {catalogCfg.grid.emptyBody[language] ||
                    catalogCfg.grid.emptyBody.en ||
                    t.catalog.emptyBody}
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="zippy-btn-primary mt-6 rounded-2xl px-6 py-3 text-base font-medium shadow-[0_4px_0_0_rgba(0,0,0,0.2)] transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  {catalogCfg.grid.resetFiltersBtn[language] ||
                    catalogCfg.grid.resetFiltersBtn.en ||
                    t.catalog.resetFilters}
                </button>
              </div>
            )}
          </>
        )}

        <CustomContentBlocks blocks={catalogCfg.customBlocks} className="mt-10" />
      </div>

      {/* Mobile Floating Filter Button */}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen(true)}
        aria-label={isBn ? 'ফিল্টার ও সার্চ খুলুন' : 'Open search and filters'}
        aria-expanded={mobileDrawerOpen}
        aria-controls="mobile-catalog-filter-drawer"
        className={`md:hidden fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] sm:bottom-[calc(86px+env(safe-area-inset-bottom))] z-40 inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/10 dark:border-slate-600 bg-[var(--zippy-btn-bg)] px-4 py-3 text-sm font-bold text-[var(--zippy-btn-text)] shadow-[0_6px_20px_rgba(255,93,30,0.42)] transition-all duration-200 cursor-pointer select-none touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
          isScrolling || mobileDrawerOpen
            ? 'translate-y-4 opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{mobileFilterLabel}</span>
        {activeFilterCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#331103] px-1.5 text-[11px] font-bold text-white tabular-nums">
            {formatNum(activeFilterCount, language)}
          </span>
        )}
      </button>

      {/* Mobile Right-Side Slide-In Filter Drawer */}
      <div
        id="mobile-catalog-filter-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileDrawerOpen}
        aria-label={isBn ? 'গল্পের বই ফিল্টার' : 'Filter storybooks'}
        className={`md:hidden fixed inset-0 z-[60] transition-opacity duration-300 ${
          mobileDrawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className={`fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity duration-300 ${
            mobileDrawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          className={`fixed inset-y-0 right-0 flex w-[min(86vw,360px)] flex-col border-l-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] shadow-2xl transition-transform duration-300 ease-out pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
            mobileDrawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#331103]/10 dark:border-slate-700 px-5 py-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[var(--zippy-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--zippy-text)]">
                {isBn ? 'ফিল্টার ও খুঁজুন' : 'Search & Filters'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label={isBn ? 'ফিল্টার বন্ধ করুন' : 'Close filters'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--zippy-text)]/70 hover:bg-[#FAF7EE] dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
            <div>
              <label
                htmlFor="mobile-catalog-search"
                className="block text-sm font-semibold text-[var(--zippy-text)]"
              >
                {isBn ? 'বই খুঁজুন' : 'Search Books'}
              </label>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#331103]/70 dark:text-slate-300"
                  aria-hidden="true"
                />
                <input
                  id="mobile-catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#F0F6FC] dark:bg-slate-800 py-2.5 pl-10 pr-9 text-base font-normal text-[#331103] dark:text-slate-100 placeholder:text-[#331103]/60 dark:placeholder:text-slate-400 focus:border-[var(--zippy-primary)] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={isBn ? 'সার্চ মুছুন' : 'Clear search'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#331103]/70 hover:text-[#331103] dark:text-slate-300 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {allConfiguredTopics.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-[var(--zippy-text)]">
                  {isBn ? 'গল্পের বিষয়' : 'Story Topics'}
                </p>
                <div
                  role="group"
                  aria-label={isBn ? 'বিষয় অনুযায়ী ফিল্টার করুন' : 'Filter by story topic'}
                  className="mt-2.5 flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTopic('all')}
                    aria-pressed={selectedTopic === 'all'}
                    className={`rounded-full border px-4 py-2 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selectedTopic === 'all'
                        ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)] font-semibold'
                        : 'border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                    }`}
                  >
                    {allTopicsLabel}
                  </button>
                  {allConfiguredTopics.map((topic) => {
                    const active = selectedTopic === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => setSelectedTopic(topic.id)}
                        aria-pressed={active}
                        className={`rounded-full border px-4 py-2 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--zippy-primary)] bg-[var(--zippy-primary)] text-[var(--zippy-btn-text)] font-semibold'
                            : 'border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] text-[var(--zippy-text)] hover:border-[var(--zippy-primary)]'
                        }`}
                      >
                        {resolveTopicLabel(topic.name, language)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-page-bg)] px-5 py-4">
            <p className="mb-3 text-center text-xs font-medium text-[var(--zippy-text)]/75 tabular-nums">
              {t.catalog.showingCount} {formatNum(filteredBooks.length, language)}{' '}
              {t.catalog.ofTotal} {formatNum(publishedBooks.length, language)} {t.catalog.booksWord}
            </p>
            <div className="flex items-center gap-2.5">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="zippy-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-4 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBn ? 'রিসেট' : 'Reset'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="zippy-btn-primary flex-1 rounded-full px-5 py-2.5 text-sm font-bold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] cursor-pointer whitespace-nowrap"
              >
                {isBn
                  ? `বই দেখুন (${formatNum(filteredBooks.length, 'bn')})`
                  : `Show Books (${filteredBooks.length})`}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
