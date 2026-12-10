import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  LogIn,
  MessageCircle,
  Moon,
  Play,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { ContinueReadingSection } from '../components/ContinueReadingSection';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { HeroBanner } from '../components/HeroBanner';
import { SafeImage } from '../components/SafeImage';
import { ScreenTimeShowcase } from '../components/ScreenTimeShowcase';
import { WaveDivider } from '../components/WaveDivider';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { useStoryTopics } from '../hooks/useStoryTopics';
import { StoryTopicId, resolveTopicLabel } from '../types/book';
import { FeatureCardBlock } from '../types/siteConfig';

const COLOR_FEATURE_THEMES = [
  {
    bgClass: 'bg-[#FFE4D8] border border-[#F5B99E] dark:border-slate-700 dark:bg-[#2A1E1B]',
    textClass: 'text-[#331103] dark:text-slate-100',
    shadowClass: 'shadow-[0_8px_0_0_#F5B99E] dark:shadow-[0_8px_0_0_#1A1210]',
    bookIdx: 0,
  },
  {
    bgClass: 'bg-[#DCF1EE] border border-[#A8DAD3] dark:border-slate-700 dark:bg-[#162C2B]',
    textClass: 'text-[#331103] dark:text-slate-100',
    shadowClass: 'shadow-[0_8px_0_0_#A8DAD3] dark:shadow-[0_8px_0_0_#0D1D1C]',
    bookIdx: 2,
  },
  {
    bgClass: 'bg-[#EDE4FE] border border-[#CBB8FA] dark:border-slate-700 dark:bg-[#241E38]',
    textClass: 'text-[#331103] dark:text-slate-100',
    shadowClass: 'shadow-[0_8px_0_0_#CBB8FA] dark:shadow-[0_8px_0_0_#171326]',
    bookIdx: 1,
  },
];

const SERIES_PASTEL_THEMES = [
  'bg-[#E3F5F3] dark:bg-[#172C33]',
  'bg-[#FFF3EB] dark:bg-[#2A1E1B]',
  'bg-[#FEF3C7] dark:bg-[#2B281B]',
];

const SECONDARY_BTN_CLASS =
  'zippy-btn zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2.5 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]';

export function HomePage() {
  const { language, toggleBedtimeMode, t } = useLanguage();
  const {
    publishedBooks,
    publishedSeries,
    publishedArticles,
    articleCategories,
    effectiveSiteConfig,
  } = useContent();
  const { navigate } = useRouter();

  const landing = effectiveSiteConfig.pageSections.landing;
  const sectionCopy = effectiveSiteConfig.copy.sections;

  const latestBooks = publishedBooks.slice(0, 3);
  const { allTopicsLabel, allConfiguredTopics, activeTopics } = useStoryTopics(
    language,
    landing.storyTopics.allTopicsBadge[language] ||
      landing.storyTopics.allTopicsBadge.en ||
      t.catalog.filterAllTopics
  );
  const displayedTopics = activeTopics.length > 0 ? activeTopics : allConfiguredTopics;
  const [selectedTopicId, setSelectedTopicId] = useState<'all' | StoryTopicId>('all');
  const activeTopicObj = displayedTopics.find((topic) => topic.id === selectedTopicId) || null;
  const topicFilteredBooks =
    selectedTopicId === 'all'
      ? publishedBooks
      : publishedBooks.filter(
          (book) =>
            book.topics.includes(selectedTopicId) ||
            Boolean(activeTopicObj?.bookSlugs?.includes(book.slug))
        );

  const topicCarouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCarouselArrows = useCallback(() => {
    const el = topicCarouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = topicCarouselRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
    }
    const raf = requestAnimationFrame(updateCarouselArrows);
    window.addEventListener('resize', updateCarouselArrows);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateCarouselArrows);
    };
  }, [selectedTopicId, topicFilteredBooks.length, updateCarouselArrows]);

  const scrollTopicCarousel = (direction: 'left' | 'right') => {
    const el = topicCarouselRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.getBoundingClientRect().width + 24 : el.clientWidth * 0.65;
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const activeArticleCategories = articleCategories.filter((cat) =>
    publishedArticles.some((post) => post.categoryId === cat.id)
  );
  const [selectedArticleCatId, setSelectedArticleCatId] = useState<'all' | string>('all');
  const visibleArticles =
    selectedArticleCatId === 'all'
      ? publishedArticles
      : publishedArticles.filter((post) => post.categoryId === selectedArticleCatId);

  const handleFeatureCardAction = (card: FeatureCardBlock, themeBookIdx: number) => {
    if (card.action === 'bedtime') {
      toggleBedtimeMode();
    } else if (card.action === 'reader') {
      const featuredBook = publishedBooks[themeBookIdx] || publishedBooks[0];
      if (featuredBook) {
        navigate(`/books/${featuredBook.slug}`);
      } else {
        navigate(card.href || '/books');
      }
    } else if (card.href && /^https?:\/\//i.test(card.href)) {
      window.open(card.href, '_blank', 'noopener,noreferrer');
    } else {
      navigate(card.href || '/books');
    }
  };

  const featureCards = landing.features.cards || [];
  const offlineSteps = landing.offline.steps || [];

  const showSeriesBand =
    landing.seriesShowcase.visible || landing.storyTopics.visible;

  return (
    <div>
      <HeroBanner />

      {/* Continue Reading: Completely hidden for Guests; appears when logged in */}
      <ContinueReadingSection />

      {/* Optional My Shelf Promo Section (togglable in CMS Tab 4) */}
      {landing.myShelfPromo?.visible && (
        <section className="bg-[var(--zippy-page-bg)] py-10 sm:py-12 transition-colors duration-300">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 rounded-[32px] border-2 border-[#0D6E66]/20 dark:border-teal-500/30 bg-[var(--zippy-card-bg)] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between shadow-[0_8px_0_0_rgba(13,110,102,0.08)]">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--zippy-teal)]">
                  <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {landing.myShelfPromo.eyebrow[language] || landing.myShelfPromo.eyebrow.en}
                  </span>
                </p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[var(--zippy-text)]">
                  {landing.myShelfPromo.title[language] || landing.myShelfPromo.title.en}
                </h2>
                <p className="zippy-subtitle mt-2 text-base font-normal leading-[1.6] text-[var(--zippy-text)]/85">
                  {landing.myShelfPromo.subtitle[language] || landing.myShelfPromo.subtitle.en}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/my-shelf')}
                  className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold shadow-[0_4px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {landing.myShelfPromo.primaryCta[language] ||
                      landing.myShelfPromo.primaryCta.en}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/books')}
                  className={SECONDARY_BTN_CLASS}
                >
                  <span>
                    {landing.myShelfPromo.secondaryCta[language] ||
                      landing.myShelfPromo.secondaryCta.en}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 1: Vibrant Color-Blocked Feature Cards */}
      {landing.features.visible && (
        <section className="bg-[var(--zippy-section-bg)] py-12 sm:py-16 transition-colors duration-300">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl">
                  {landing.features.title[language] ||
                    sectionCopy.featureTitle[language] ||
                    sectionCopy.featureTitle.en}
                </h2>
                <p className="zippy-subtitle mt-2 max-w-[60ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                  {landing.features.subtitle[language] ||
                    sectionCopy.featureSubtitle[language] ||
                    sectionCopy.featureSubtitle.en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/books')}
                className={`self-start sm:self-auto ${SECONDARY_BTN_CLASS}`}
              >
                <span>
                  {landing.features.viewAllBtn[language] ||
                    landing.features.viewAllBtn.en ||
                    t.latestBooks.viewAll}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {featureCards.length > 0 && (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {featureCards.map((card, idx) => {
                  const theme = COLOR_FEATURE_THEMES[idx % COLOR_FEATURE_THEMES.length];
                  const title = card.title[language] || card.title.en;
                  const desc = card.description[language] || card.description.en;
                  const btnLabel = card.buttonLabel[language] || card.buttonLabel.en;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleFeatureCardAction(card, theme.bookIdx)}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-[28px] p-6 text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${theme.bgClass} ${theme.textClass} ${theme.shadowClass}`}
                    >
                      <div className="w-full">
                        <h3 className={`text-xl sm:text-2xl font-bold leading-snug ${theme.textClass}`}>
                          {title}
                        </h3>
                        <p className={`mt-2 text-base font-normal leading-[1.6] ${theme.textClass}`}>
                          {desc}
                        </p>

                        {/* Framed Visual Illustration Panel */}
                        <div
                          aria-hidden="true"
                          className="mt-5 rounded-2xl border border-[#331103]/8 dark:border-slate-700 bg-white dark:bg-[#141D33] p-4 shadow-xs select-none"
                        >
                          {idx === 0 && (
                            <div>
                              <div className="flex items-center justify-between text-xs font-semibold text-[#331103]/70 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1.5">
                                  <ImageIcon className="h-3.5 w-3.5 text-[#FF5D1E]" />
                                  <span>{language === 'bn' ? 'গল্পের ছবি' : 'Story Illustrations'}</span>
                                </span>
                                <span className="text-[#FF5D1E] dark:text-[#FF8E5E]">
                                  {language === 'bn' ? 'একসঙ্গে দেখুন' : 'Explore'}
                                </span>
                              </div>

                              <div className="mt-3 overflow-hidden rounded-xl border border-[#FFE4D8] dark:border-slate-700 bg-gradient-to-b from-[#EAF4FB] to-[#FFF6DC] dark:from-[#1B2A4A] dark:to-[#1E293B]">
                                <svg
                                  viewBox="0 0 240 84"
                                  className="h-20 w-full"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <circle cx="46" cy="24" r="11" fill="#FBBF24" />
                                  <ellipse cx="182" cy="22" rx="18" ry="8" fill="#FFFFFF" fillOpacity="0.9" />
                                  <ellipse cx="195" cy="24" rx="12" ry="6" fill="#FFFFFF" fillOpacity="0.9" />
                                  <path
                                    d="M0 64 C52 44 102 52 152 64 C192 73 218 56 240 58 L240 84 L0 84 Z"
                                    fill="#99DFD6"
                                  />
                                  <path
                                    d="M0 72 C66 56 130 62 240 68 L240 84 L0 84 Z"
                                    fill="#0D6E66"
                                    fillOpacity="0.82"
                                  />
                                  <rect x="92" y="42" width="24" height="19" rx="3" fill="#FFFDF6" />
                                  <path d="M88 44 L104 30 L120 44 Z" fill="#FF5D1E" />
                                  <rect x="101" y="49" width="6" height="12" rx="1.5" fill="#F59E0B" />
                                  <rect x="148" y="46" width="5" height="14" rx="2" fill="#92400E" />
                                  <circle cx="150.5" cy="40" r="10" fill="#10B981" />
                                </svg>
                              </div>

                              <div className="mt-2.5 space-y-1.5">
                                <div className="flex items-center gap-2 rounded-xl bg-[#FAF7EE] dark:bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-[#331103] dark:text-slate-200">
                                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#FF5D1E]" />
                                  <span className="truncate">
                                    {language === 'bn'
                                      ? 'ছবিতে কী কী দেখছ?'
                                      : 'What do you see in this picture?'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 rounded-xl bg-[#FAF7EE] dark:bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-[#331103] dark:text-slate-200">
                                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#0D6E66] dark:text-[#5EEAD4]" />
                                  <span className="truncate">
                                    {language === 'bn'
                                      ? 'গল্পে এরপর কী হতে পারে?'
                                      : 'What might happen next?'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {idx === 1 && (
                            <div>
                              <div className="flex items-center justify-between text-xs font-semibold text-[#331103]/70 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1.5">
                                  <Volume2 className="h-3.5 w-3.5 text-[#0D6E66] dark:text-[#5EEAD4]" />
                                  <span>{language === 'bn' ? 'গল্পের অডিও' : 'Story Audio'}</span>
                                </span>
                                <span className="text-[#0D6E66] dark:text-[#5EEAD4]">
                                  {language === 'bn' ? 'বাংলা · English' : 'Bangla · English'}
                                </span>
                              </div>

                              <div className="mt-4 flex h-24 items-end justify-between gap-2 px-1">
                                {[34, 62, 44, 84, 58, 72, 48, 38].map((pct, barIdx) => (
                                  <div
                                    key={barIdx}
                                    className="flex h-full flex-1 items-end rounded-full bg-[#EAF4F3] dark:bg-slate-800 p-0.5"
                                  >
                                    <div
                                      className="w-full rounded-full bg-[#0D6E66] dark:bg-[#5EEAD4]"
                                      style={{ height: `${pct}%` }}
                                    />
                                  </div>
                                ))}
                              </div>

                              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF7EE] dark:bg-slate-800/80 px-3 py-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D6E66] text-white">
                                    <Play className="h-3 w-3 fill-current ml-0.5" />
                                  </span>
                                  <span className="truncate text-xs font-semibold text-[#331103] dark:text-slate-100">
                                    {language === 'bn' ? 'মানুষের কণ্ঠে গল্প' : 'Read or Listen'}
                                  </span>
                                </div>
                                <span className="text-xs font-bold tabular-nums text-[#0D6E66] dark:text-[#5EEAD4]">
                                  {language === 'bn' ? '০২:১৫' : '02:15'}
                                </span>
                              </div>
                            </div>
                          )}

                          {idx === 2 && (
                            <div>
                              <div className="flex items-center justify-between text-xs font-semibold text-[#331103]/70 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1.5">
                                  <Moon className="h-3.5 w-3.5 text-[#7C3AED] dark:text-violet-300" />
                                  <span>{language === 'bn' ? 'ডার্ক মোড' : 'Dark Mode'}</span>
                                </span>
                                <span className="inline-flex h-4 w-7 items-center justify-end rounded-full bg-[#7C3AED] p-0.5">
                                  <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                                </span>
                              </div>

                              <div className="mt-3 space-y-2.5">
                                <div className="flex items-center justify-between rounded-xl border border-[#331103]/10 bg-[#FAF7EE] px-3 py-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                                      <Sun className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-semibold text-[#331103]">
                                        {language === 'bn' ? 'দিনের পাতা' : 'Bright Background'}
                                      </p>
                                      <p className="truncate text-[11px] text-[#331103]/65">
                                        {language === 'bn' ? 'সাদা স্ক্রিন' : 'Daytime reading'}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between rounded-xl bg-[#162038] px-3 py-2.5 text-white shadow-xs">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7C3AED]/30 text-amber-300">
                                      <Moon className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-semibold text-white">
                                        {language === 'bn' ? 'রাতের ডার্ক মোড' : 'Dark Appearance'}
                                      </p>
                                      <p className="truncate text-[11px] text-slate-300">
                                        {language === 'bn'
                                          ? 'গাঢ় রঙে আরামদায়ক পড়া'
                                          : 'Gentle night reading'}
                                      </p>
                                    </div>
                                  </div>
                                  <Check className="h-4 w-4 shrink-0 text-[#C4B5FD]" />
                                </div>
                              </div>
                            </div>
                          )}

                          {idx >= 3 && (
                            <div className="flex items-center justify-between rounded-xl bg-[#FAF7EE] dark:bg-slate-800/80 px-3 py-4">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5D1E]/15 text-[#FF5D1E]">
                                  <Sparkles className="h-4 w-4" />
                                </span>
                                <span className="truncate text-xs font-bold text-[#331103] dark:text-slate-100">
                                  {title}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center">
                        <span className="zippy-btn inline-flex items-center gap-1.5 rounded-full border border-[#331103]/12 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 shadow-xs transition-colors group-hover:bg-[#FFFDD0] dark:group-hover:bg-slate-700">
                          <span>{btnLabel}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 05: Offline Reading / My Shelf How It Works */}
      {landing.offline.visible && (
        <section className="border-t border-[#331103]/5 dark:border-[#1C2942] bg-[var(--zippy-section-bg)] py-12 sm:py-16 transition-colors duration-300 dark:bg-[#10182B]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-[32px] border border-[#FF5D1E]/15 dark:border-slate-700/80 bg-gradient-to-br from-[#FFE4D8] via-[#FFF6DC] to-[#DCF1EE] dark:from-[#1B2542] dark:via-[#17223B] dark:to-[#13292D] px-5 py-10 sm:px-8 sm:py-12 lg:px-10 shadow-[0_12px_36px_-18px_rgba(51,17,3,0.12)]">
              <div className="mx-auto max-w-[60ch] text-center">
                <p className="text-sm font-semibold text-[var(--zippy-teal)]">
                  {landing.offline.eyebrow[language] ||
                    sectionCopy.offlineEyebrow[language] ||
                    sectionCopy.offlineEyebrow.en}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl">
                  {landing.offline.title[language] ||
                    sectionCopy.offlineTitle[language] ||
                    sectionCopy.offlineTitle.en}
                </h2>
                <p className="zippy-subtitle mt-2.5 text-base font-normal leading-[1.6] text-[var(--zippy-text)]/90">
                  {landing.offline.subtitle[language] ||
                    sectionCopy.offlineSubtitle[language] ||
                    sectionCopy.offlineSubtitle.en}
                </p>
              </div>

              {offlineSteps.length > 0 && (
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {offlineSteps.map((step, idx) => {
                    const stepTitle = step.title[language] || step.title.en;
                    const stepDesc = step.description[language] || step.description.en;
                    return (
                      <div
                        key={step.id}
                        className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-white/80 dark:border-slate-600/50 bg-white/60 dark:bg-[#1E2A47]/65 backdrop-blur-sm p-5 shadow-[0_10px_24px_-12px_rgba(51,17,3,0.1)]"
                      >
                        <div>
                          <h3 className="text-lg font-bold leading-snug text-[#331103] dark:text-slate-50">
                            <span className="mr-2 text-lg font-extrabold tabular-nums text-[var(--zippy-primary)]">
                              #{formatNum(idx + 1, language)}
                            </span>
                            {stepTitle}
                          </h3>
                          <p className="mt-2 text-[15px] font-normal leading-[1.55] text-[#331103]/85 dark:text-slate-200">
                            {stepDesc}
                          </p>
                        </div>

                        {/* Step Visual Mini-Card Scene */}
                        <div
                          aria-hidden="true"
                          className="mt-6 flex min-h-[136px] items-center justify-center select-none pointer-events-none"
                        >
                          {idx === 0 && (
                            <div className="relative w-full max-w-[210px] pt-3">
                              <div className="mb-2 flex items-center gap-2">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0D6E66] text-xs font-bold text-white shadow-xs">
                                  {language === 'bn' ? 'ম' : 'M'}
                                </span>
                                <span className="rounded-lg bg-white/90 dark:bg-slate-800/90 px-2.5 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 shadow-xs">
                                  {language === 'bn' ? 'মায়া ও মা' : 'Maya & Mom'}
                                </span>
                              </div>
                              <div className="-rotate-2 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-3 shadow-md">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="h-2 w-20 rounded-full bg-[#331103]/12 dark:bg-slate-700" />
                                  <LogIn className="h-3.5 w-3.5 text-[#0D6E66] dark:text-[#5EEAD4]" />
                                </div>
                                <div className="mt-2.5 rounded-xl bg-[#FF5D1E] py-1.5 text-center text-xs font-semibold text-white">
                                  {language === 'bn' ? 'লগইন করুন' : 'Log In'}
                                </div>
                              </div>
                            </div>
                          )}

                          {idx === 1 && (
                            <div className="relative w-full max-w-[215px]">
                              <div className="rotate-2 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-3 shadow-md">
                                <div className="flex items-center gap-2.5">
                                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-[#331103]/10 bg-[#FAF7EE]">
                                    <SafeImage
                                      src={
                                        publishedBooks[0]
                                          ? language === 'bn'
                                            ? publishedBooks[0].covers.bn
                                            : publishedBooks[0].covers.en
                                          : ''
                                      }
                                      alt=""
                                      fallbackTitle=""
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1 text-xs font-semibold text-[#0D6E66] dark:text-[#5EEAD4]">
                                      <Smartphone className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate">
                                        {language === 'bn' ? 'এই ডিভাইস' : 'This Device'}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-xs font-bold text-[#331103] dark:text-slate-100">
                                      {publishedBooks[0]
                                        ? publishedBooks[0].title[language]
                                        : language === 'bn'
                                          ? 'পছন্দের গল্পের বই'
                                          : 'Saved Storybook'}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-2.5 flex items-center justify-center gap-1 rounded-lg bg-[#DCF1EE] dark:bg-[#162C2B] py-1 text-[11px] font-semibold text-[#0D6E66] dark:text-[#5EEAD4]">
                                  <Check className="h-3 w-3" />
                                  <span>
                                    {language === 'bn' ? 'ডিভাইসে সংরক্ষিত' : 'Saved Offline'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {idx === 2 && (
                            <div className="relative w-full max-w-[215px]">
                              <div className="-rotate-2 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-3 shadow-md">
                                <div className="flex items-center justify-between border-b border-[#331103]/8 dark:border-slate-700 pb-1.5">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#331103] dark:text-slate-100">
                                    <BookOpen className="h-3.5 w-3.5 text-[#FF5D1E] dark:text-[#FF8E5E]" />
                                    {language === 'bn' ? 'মাই শেলফ' : 'My Shelf'}
                                  </span>
                                  <span className="text-[11px] font-bold tabular-nums text-[#0D6E66] dark:text-[#5EEAD4]">
                                    {publishedBooks.length === 0
                                      ? language === 'bn'
                                        ? '০ / ১০'
                                        : '0 / 10'
                                      : language === 'bn'
                                        ? '২ / ১০'
                                        : '2 / 10'}
                                  </span>
                                </div>
                                <div className="mt-2 space-y-1.5">
                                  {publishedBooks.length > 0
                                    ? publishedBooks.slice(0, 2).map((book) => (
                                        <div key={book.id} className="flex items-center gap-2">
                                          <div className="h-5 w-5 shrink-0 overflow-hidden rounded bg-[#FAF7EE]">
                                            <SafeImage
                                              src={language === 'bn' ? book.covers.bn : book.covers.en}
                                              alt=""
                                              fallbackTitle=""
                                              className="h-full w-full object-cover"
                                            />
                                          </div>
                                          <span className="truncate text-[11px] font-medium text-[#331103] dark:text-slate-200">
                                            {book.title[language]}
                                          </span>
                                        </div>
                                      ))
                                    : [0, 1].map((slot) => (
                                        <div key={slot} className="flex items-center gap-2">
                                          <div className="h-5 w-5 shrink-0 overflow-hidden rounded bg-[#FAF7EE]">
                                            <SafeImage
                                              src=""
                                              alt=""
                                              fallbackTitle=""
                                              className="h-full w-full object-cover"
                                            />
                                          </div>
                                          <div className="h-2.5 w-24 rounded-full bg-[#331103]/12 dark:bg-slate-700" />
                                        </div>
                                      ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {idx === 3 && (
                            <div className="relative w-full max-w-[215px]">
                              <div className="rotate-1 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-3 shadow-md">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FEF3C7] dark:bg-[#2B281B] text-[#B45309] dark:text-amber-300">
                                    <Wifi className="h-3.5 w-3.5" />
                                  </span>
                                  <span className="text-xs font-bold tabular-nums text-[#331103] dark:text-slate-100">
                                    {language === 'bn' ? '৩০ দিন' : '30 Days'}
                                  </span>
                                </div>
                                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#FAF7EE] dark:bg-slate-800/80 px-2.5 py-1.5">
                                  <span className="text-[11px] font-medium text-[#331103]/85 dark:text-slate-200">
                                    {language === 'bn'
                                      ? 'অফলাইন চালু থাকবে'
                                      : 'Offline Access Active'}
                                  </span>
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#0D6E66] dark:text-[#5EEAD4]" />
                                </div>
                              </div>
                            </div>
                          )}

                          {idx >= 4 && (
                            <div className="relative w-full max-w-[215px]">
                              <div className="rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-3.5 shadow-md">
                                <div className="flex items-center gap-2 text-xs font-bold text-[#0D6E66] dark:text-[#5EEAD4]">
                                  <Sparkles className="h-4 w-4 shrink-0" />
                                  <span className="truncate">{stepTitle}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 06: Explore Picture Books Grid */}
      {landing.latestBooks.visible && (
        <section
          aria-labelledby="latest-books-heading"
          className="border-t border-[#331103]/5 dark:border-[#1C2942] bg-[var(--zippy-page-bg)] py-14 sm:py-16 transition-colors duration-300 dark:bg-[#10182B]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2
                  id="latest-books-heading"
                  className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl"
                >
                  {landing.latestBooks.title[language] ||
                    sectionCopy.latestTitle[language] ||
                    sectionCopy.latestTitle.en}
                </h2>
                <p className="zippy-subtitle mt-1.5 text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                  {landing.latestBooks.subtitle[language] ||
                    sectionCopy.latestSubtitle[language] ||
                    sectionCopy.latestSubtitle.en}
                </p>
              </div>

              <a
                href="/books"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/books');
                }}
                className={`self-start sm:self-auto ${SECONDARY_BTN_CLASS}`}
              >
                <span>
                  {landing.latestBooks.viewAllBtn[language] ||
                    landing.latestBooks.viewAllBtn.en ||
                    t.latestBooks.viewAll}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
              {latestBooks.length > 0
                ? latestBooks.map((book) => <BookCard key={book.id} book={book} />)
                : [0, 1, 2].map((slotIdx) => (
                    <article
                      key={`empty-latest-${slotIdx}`}
                      className={`flex flex-col min-w-0 ${slotIdx === 2 ? 'hidden md:flex' : ''}`}
                    >
                      <div className="flex flex-1 flex-col justify-between rounded-[20px] sm:rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-[#33425E] bg-[var(--zippy-card-bg)] p-3 sm:p-6 dark:bg-[#17223B]">
                        <div className="min-w-0">
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[20px] bg-[var(--zippy-page-bg)] dark:bg-[#142B27]">
                            <SafeImage
                              src=""
                              alt={
                                language === 'bn'
                                  ? 'গল্পের বইয়ের খালি প্লেসহোল্ডার'
                                  : 'Empty storybook placeholder'
                              }
                              fallbackTitle={
                                slotIdx === 0
                                  ? language === 'bn'
                                    ? 'এখনো কোনো বই যোগ করা হয়নি'
                                    : 'No storybooks added yet'
                                  : undefined
                              }
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="mt-3 sm:mt-4 flex flex-col items-center gap-1.5 text-center">
                            <p className="text-sm sm:text-base font-bold text-[var(--zippy-text)]/80 dark:text-[#D4DEEF]">
                              {language === 'bn'
                                ? 'এখনো কোনো বই নেই'
                                : 'No storybooks yet'}
                            </p>
                            <p className="text-xs sm:text-sm text-[var(--zippy-text)]/60 dark:text-[#8FA2C4]">
                              {language === 'bn'
                                ? 'অ্যাডমিন প্যানেল থেকে নতুন বই যোগ করুন'
                                : 'Add storybooks from Admin'}
                            </p>
                          </div>
                        </div>
                        <span className="mt-3 sm:mt-5 inline-flex items-center justify-center self-center rounded-full border-2 border-dashed border-[#331103]/15 dark:border-[#40516C] px-4 py-1.5 text-xs sm:text-sm font-medium text-[var(--zippy-text)]/45 dark:text-[#8193B2]">
                          {language === 'bn' ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                        </span>
                      </div>
                    </article>
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Pastel Story Worlds + Story Topics Carousel */}
      {showSeriesBand && (
        <>
          <WaveDivider
            variant="gentle"
            fillClass="fill-[#EAF4FB] dark:fill-[#162038]"
            className="bg-[var(--zippy-page-bg)] dark:bg-[#10182B] -mb-px"
          />
          <section
            aria-labelledby="series-showcase-heading"
            className="bg-[#EAF4FB] dark:bg-[#162038] py-14 sm:py-16 transition-colors duration-300"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              {landing.seriesShowcase.visible && (
                <>
                  <div className="mx-auto max-w-[58ch] text-center">
                    <h2
                      id="series-showcase-heading"
                      className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl"
                    >
                      {landing.seriesShowcase.title[language] ||
                        sectionCopy.seriesTitle[language] ||
                        sectionCopy.seriesTitle.en}
                    </h2>
                    <p className="zippy-subtitle mt-2 text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                      {landing.seriesShowcase.subtitle[language] ||
                        sectionCopy.seriesSubtitle[language] ||
                        sectionCopy.seriesSubtitle.en}
                    </p>
                  </div>

                  {/* 3 Soft Pastel World Cards */}
                  <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                    {publishedSeries.length > 0
                      ? publishedSeries.map((series, idx) => {
                          const count = publishedBooks.filter((b) => b.seriesId === series.id).length;
                          const countText =
                            language === 'en'
                              ? count === 1
                                ? t.seriesShowcase.booksCountSingular
                                : `${count} ${t.seriesShowcase.booksCountPlural}`
                              : `${formatNum(count, 'bn')}${t.seriesShowcase.booksCountPlural}`;

                          return (
                            <a
                              key={series.id}
                              href={`/series?s=${series.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/series?s=${series.slug}`);
                              }}
                              className={`group flex flex-col justify-between rounded-[28px] border-2 border-white/80 dark:border-slate-700 p-6 shadow-[0_8px_0_0_rgba(51,17,3,0.06)] transition-all duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                                SERIES_PASTEL_THEMES[idx % SERIES_PASTEL_THEMES.length]
                              }`}
                            >
                              <div>
                                <div className="overflow-hidden rounded-[20px] bg-white shadow-sm">
                                  <SafeImage
                                    src={series.coverPreview}
                                    alt={series.name[language]}
                                    fallbackTitle={series.name[language]}
                                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                                  />
                                </div>
                                {count > 0 && (
                                  <div className="mt-4 flex items-center justify-center text-[15px] font-medium text-[#331103] dark:text-slate-200 tabular-nums">
                                    <span>{countText}</span>
                                  </div>
                                )}
                                <h3 className="mt-2 text-center text-lg sm:text-xl font-bold text-[#331103] dark:text-slate-50 group-hover:text-[var(--zippy-primary)] transition-colors">
                                  {series.name[language]}
                                </h3>
                                <p className="mt-2 text-center text-base font-normal text-[#331103] dark:text-slate-200 leading-[1.6]">
                                  {series.description[language]}
                                </p>
                              </div>

                              <span className="zippy-btn zippy-btn-secondary mt-5 inline-flex items-center justify-center gap-1.5 self-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-[15px] font-medium transition-colors group-hover:border-[var(--zippy-primary)] group-hover:text-[var(--zippy-primary)]">
                                <span>
                                  {landing.seriesShowcase.exploreSeriesBtn[language] ||
                                    landing.seriesShowcase.exploreSeriesBtn.en ||
                                    t.seriesShowcase.exploreSeries}
                                </span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </span>
                            </a>
                          );
                        })
                      : [0, 1, 2].map((idx) => (
                          <div
                            key={`empty-series-${idx}`}
                            className={`flex flex-col justify-between rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 p-6 ${
                              SERIES_PASTEL_THEMES[idx % SERIES_PASTEL_THEMES.length]
                            }`}
                          >
                            <div>
                              <div className="overflow-hidden rounded-[20px] bg-white dark:bg-slate-900">
                                <SafeImage
                                  src=""
                                  alt={
                                    language === 'bn'
                                      ? 'গল্পের সিরিজ প্লেসহোল্ডার'
                                      : 'Empty series placeholder'
                                  }
                                  fallbackTitle={
                                    idx === 0
                                      ? language === 'bn'
                                        ? 'এখনো কোনো সিরিজ যোগ করা হয়নি'
                                        : 'No story series added yet'
                                      : undefined
                                  }
                                  className="aspect-[4/3] w-full object-cover"
                                />
                              </div>
                              <h3 className="mt-4 text-center text-lg sm:text-xl font-bold text-[#331103]/80 dark:text-slate-100">
                                {language === 'bn' ? 'সিরিজ খালি রয়েছে' : 'No Series Yet'}
                              </h3>
                              <p className="mt-2 text-center text-sm sm:text-base font-normal text-[#331103]/65 dark:text-slate-300 leading-[1.6]">
                                {language === 'bn'
                                  ? 'অ্যাডমিন প্যানেল থেকে নতুন সিরিজ তৈরি করুন।'
                                  : 'Create a story series from Admin to feature it here.'}
                              </p>
                            </div>
                            <span className="mt-5 inline-flex items-center justify-center self-center rounded-full border-2 border-dashed border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-sm font-medium text-[#331103]/50 dark:text-slate-400">
                              {language === 'bn' ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                            </span>
                          </div>
                        ))}
                  </div>
                </>
              )}

              {/* Section 08: Story Topics */}
              {landing.storyTopics.visible && displayedTopics.length > 0 && (
                <div
                  className={
                    landing.seriesShowcase.visible
                      ? 'mt-20 sm:mt-24 pt-10 sm:pt-12 border-t border-[#331103]/10 dark:border-slate-700/60'
                      : ''
                  }
                >
                  <div>
                    <h2 className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl">
                      {landing.storyTopics.title[language] ||
                        sectionCopy.topicsTitle[language] ||
                        sectionCopy.topicsTitle.en}
                    </h2>
                    <p className="zippy-subtitle mt-1.5 max-w-[60ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                      {landing.storyTopics.subtitle[language] ||
                        sectionCopy.topicsSubtitle[language] ||
                        sectionCopy.topicsSubtitle.en}
                    </p>
                  </div>

                  {/* Capsule Topic Filter Pills */}
                  <div
                    role="tablist"
                    aria-label={landing.storyTopics.title[language] || t.storyTopics.title}
                    className="mt-6 flex items-center gap-2.5 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedTopicId === 'all'}
                      onClick={() => setSelectedTopicId('all')}
                      className={`rounded-full px-5 py-2 text-[15px] whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                        selectedTopicId === 'all'
                          ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] font-semibold text-[#331103] shadow-[0_3px_0_0_rgba(255,93,30,0.16)] dark:bg-[#2A1E1B] dark:text-slate-50'
                          : 'border border-[#331103]/12 bg-white/85 font-medium text-[#331103] hover:bg-white hover:border-[var(--zippy-primary)]/45 dark:border-slate-700 dark:bg-[#17223B]/90 dark:text-slate-200 dark:hover:bg-[#1E2B4A]'
                      }`}
                    >
                      {allTopicsLabel}
                    </button>

                    {displayedTopics.map((topic) => {
                      const isActive = selectedTopicId === topic.id;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setSelectedTopicId(topic.id)}
                          className={`rounded-full px-5 py-2 text-[15px] whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                            isActive
                              ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] font-semibold text-[#331103] shadow-[0_3px_0_0_rgba(255,93,30,0.16)] dark:bg-[#2A1E1B] dark:text-slate-50'
                              : 'border border-[#331103]/12 bg-white/85 font-medium text-[#331103] hover:bg-white hover:border-[var(--zippy-primary)]/45 dark:border-slate-700 dark:bg-[#17223B]/90 dark:text-slate-200 dark:hover:bg-[#1E2B4A]'
                          }`}
                        >
                          {resolveTopicLabel(topic.name, language)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative mt-6">
                    <button
                      type="button"
                      onClick={() => scrollTopicCarousel('left')}
                      disabled={!canScrollLeft}
                      aria-label={language === 'bn' ? 'আগের বই দেখুন' : 'Previous storybooks'}
                      className="hidden lg:inline-flex absolute -left-5 top-1/2 z-10 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full border-2 border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 shadow-md transition-all hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <div
                      ref={topicCarouselRef}
                      onScroll={updateCarouselArrows}
                      className="flex items-stretch gap-3 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pt-2 pb-4 px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {topicFilteredBooks.length > 0
                        ? topicFilteredBooks.map((book) => (
                            <div
                              key={book.id}
                              className="flex shrink-0 snap-start w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)] [&>article]:flex-1"
                            >
                              <BookCard book={book} />
                            </div>
                          ))
                        : [0, 1, 2].map((slotIdx) => (
                            <div
                              key={`empty-topic-book-${slotIdx}`}
                              className="flex shrink-0 snap-start w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
                            >
                              <article className="flex flex-1 flex-col justify-between rounded-[20px] sm:rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-3 sm:p-6">
                                <div className="min-w-0">
                                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[20px] bg-[var(--zippy-page-bg)]">
                                    <SafeImage
                                      src=""
                                      alt={
                                        language === 'bn'
                                          ? 'বিষয়ভিত্তিক গল্প প্লেসহোল্ডার'
                                          : 'Empty topic storybook placeholder'
                                      }
                                      fallbackTitle={
                                        slotIdx === 0
                                          ? language === 'bn'
                                            ? 'এই বিষয়ে এখনো কোনো গল্প নেই'
                                            : 'No stories in this topic yet'
                                          : undefined
                                      }
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <p className="mt-3 sm:mt-4 text-center text-sm sm:text-base font-bold text-[var(--zippy-text)]/80">
                                    {language === 'bn'
                                      ? 'এখনো কোনো গল্প নেই'
                                      : 'No stories yet'}
                                  </p>
                                  <p className="mt-1 text-center text-xs sm:text-sm text-[var(--zippy-text)]/60">
                                    {language === 'bn'
                                      ? 'শীঘ্রই নতুন গল্প যোগ করা হবে'
                                      : 'Stories added in Admin will appear here'}
                                  </p>
                                </div>
                                <span className="mt-3 sm:mt-5 inline-flex items-center justify-center self-center rounded-full border-2 border-dashed border-[#331103]/15 dark:border-slate-600 px-4 py-1.5 text-xs sm:text-sm font-medium text-[var(--zippy-text)]/45">
                                  {language === 'bn' ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                                </span>
                              </article>
                            </div>
                          ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollTopicCarousel('right')}
                      disabled={!canScrollRight}
                      aria-label={language === 'bn' ? 'পরের বই দেখুন' : 'Next storybooks'}
                      className="hidden lg:inline-flex absolute -right-5 top-1/2 z-10 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full border-2 border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 shadow-md transition-all hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>

                  {activeTopicObj && (
                    <div className="mt-6 flex justify-center sm:justify-start">
                      <a
                        href={`/books?topic=${encodeURIComponent(activeTopicObj.slug)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/books?topic=${encodeURIComponent(activeTopicObj.slug)}`);
                        }}
                        className={SECONDARY_BTN_CLASS}
                      >
                        <span>
                          {landing.storyTopics.categoryCtaBtn[language] ||
                            landing.storyTopics.categoryCtaBtn.en ||
                            t.storyTopics.categoryCta}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Section 09: Screen Time — Visually Distinctive Sage Green Benefits Showcase */}
      <ScreenTimeShowcase />

      {/* Section 10: Parenting & Reading Articles */}
      {landing.blogTeaser.visible && (
        <section
          aria-labelledby="blog-teaser-heading"
          className="bg-[var(--zippy-page-bg)] py-14 sm:py-16 transition-colors duration-300"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2
                  id="blog-teaser-heading"
                  className="text-2xl font-bold text-[var(--zippy-text)] sm:text-3xl"
                >
                  {landing.blogTeaser.title[language] ||
                    sectionCopy.blogTitle[language] ||
                    sectionCopy.blogTitle.en}
                </h2>
                <p className="zippy-subtitle mt-1.5 max-w-[60ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                  {landing.blogTeaser.subtitle[language] ||
                    sectionCopy.blogSubtitle[language] ||
                    sectionCopy.blogSubtitle.en}
                </p>
              </div>

              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/blog');
                }}
                className={`self-start sm:self-auto ${SECONDARY_BTN_CLASS}`}
              >
                <span>
                  {landing.blogTeaser.allArticlesBtn[language] ||
                    landing.blogTeaser.allArticlesBtn.en ||
                    t.blog.allArticles}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {activeArticleCategories.length > 0 && (
              <div
                role="group"
                aria-label={t.blog.title}
                className="mt-6 flex flex-wrap items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedArticleCatId('all')}
                  aria-pressed={selectedArticleCatId === 'all'}
                  className={`rounded-full px-4 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors ${
                    selectedArticleCatId === 'all'
                      ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] text-[#331103] font-semibold dark:bg-[#2A1E1B] dark:text-slate-50'
                      : 'border border-[#331103]/15 bg-white text-[#331103] hover:border-[var(--zippy-primary)] dark:border-slate-700 dark:bg-[#162038] dark:text-slate-200'
                  }`}
                >
                  {landing.blogTeaser.allCategoriesBadge[language] ||
                    landing.blogTeaser.allCategoriesBadge.en ||
                    t.blog.allCategories}
                </button>
                {activeArticleCategories.map((cat) => {
                  const isActive = selectedArticleCatId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedArticleCatId(cat.id)}
                      aria-pressed={isActive}
                      className={`rounded-full px-4 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'border-2 border-[var(--zippy-primary)] bg-[#FFE4D8] text-[#331103] font-semibold dark:bg-[#2A1E1B] dark:text-slate-50'
                          : 'border border-[#331103]/15 bg-white text-[#331103] hover:border-[var(--zippy-primary)] dark:border-slate-700 dark:bg-[#162038] dark:text-slate-200'
                      }`}
                    >
                      {cat.name[language]}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {visibleArticles.length > 0
                ? visibleArticles.map((post) => (
                    <article key={post.id} className="flex flex-col min-w-0">
                      <a
                        href={`/blog/${post.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/blog/${post.slug}`);
                        }}
                        className="group flex flex-1 flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5 shadow-[0_6px_0_0_rgba(51,17,3,0.06)] transition-all hover:-translate-y-0.5 hover:border-[var(--zippy-primary)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                      >
                        <div>
                          <div className="mb-4 aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#EAF4FB] dark:bg-slate-800">
                            <SafeImage
                              src={post.image || ''}
                              alt={post.title[language]}
                              fallbackTitle={post.title[language]}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[15px] text-[var(--zippy-text)]">
                            <span className="font-medium text-[var(--zippy-teal)]">
                              {post.category[language]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.publishedDate[language]}</span>
                          </div>
                          <h3 className="mt-2 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)] group-hover:text-[var(--zippy-primary)] transition-colors">
                            {post.title[language]}
                          </h3>
                          <p className="mt-2 text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
                            {post.excerpt[language]}
                          </p>
                        </div>

                        <span className="zippy-btn zippy-btn-secondary mt-5 inline-flex items-center gap-1.5 self-start rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-[15px] font-medium transition-colors group-hover:border-[var(--zippy-primary)] group-hover:text-[var(--zippy-primary)]">
                          <span>
                            {landing.blogTeaser.readArticleBtn[language] ||
                              landing.blogTeaser.readArticleBtn.en ||
                              t.blog.readArticle}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </a>
                    </article>
                  ))
                : [0, 1, 2].map((slotIdx) => (
                    <article key={`empty-article-${slotIdx}`} className="flex flex-col min-w-0">
                      <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-[28px] border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5">
                        <div>
                          <div className="mb-4 aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#EAF4FB] dark:bg-slate-800">
                            <SafeImage
                              src=""
                              alt={
                                language === 'bn'
                                  ? 'প্রবন্ধ প্লেসহোল্ডার'
                                  : 'Empty article placeholder'
                              }
                              fallbackTitle={
                                slotIdx === 0
                                  ? language === 'bn'
                                    ? 'এখনো কোনো প্রবন্ধ প্রকাশিত হয়নি'
                                    : 'No articles published yet'
                                  : undefined
                              }
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <h3 className="mt-2 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)]/80">
                            {language === 'bn'
                              ? 'এখনো কোনো প্রবন্ধ নেই'
                              : 'No articles yet'}
                          </h3>
                          <p className="mt-2 text-sm sm:text-base font-normal leading-[1.6] text-[var(--zippy-text)]/65">
                            {language === 'bn'
                              ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রবন্ধ প্রকাশ করুন।'
                              : 'Publish articles from Admin to display them here.'}
                          </p>
                        </div>
                        <span className="mt-5 inline-flex items-center self-start rounded-full border-2 border-dashed border-[#331103]/15 dark:border-slate-600 px-5 py-2 text-sm font-medium text-[var(--zippy-text)]/45">
                          {language === 'bn' ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                        </span>
                      </div>
                    </article>
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* Custom Admin-Added Landing Page Content Blocks */}
      {landing.customBlocks && landing.customBlocks.length > 0 && (
        <section className="bg-[var(--zippy-page-bg)] pb-14 sm:pb-16 transition-colors duration-300">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <CustomContentBlocks blocks={landing.customBlocks} />
          </div>
        </section>
      )}
    </div>
  );
}
