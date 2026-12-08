import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  ShieldCheck,
  Trash2,
  UserCircle2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { SafeImage } from '../components/SafeImage';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { getShelfCapacitySummary } from '../modules/shelf';
import { Language } from '../types/book';
import { getOfflineLicenseInfo, getShelfPairKey } from '../utils/offlineStorage';

interface RemoveConfirmTarget {
  bookSlug: string;
  language: Language;
  title: string;
}

export function MyShelfPage() {
  const {
    language,
    t,
    user,
    isAuthenticated,
    openAuthModal,
    shelf,
    purchasedBookIds,
    removeFromShelf,
    readingProgress,
    isOnline,
    lastOnlineVerifiedAt,
    cachedBookRecords,
    cachingProgressByKey,
    saveBookToDevice,
  } = useLanguage();
  const { publishedBooks, effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();
  const isBn = language === 'bn';

  const shelfProfileCfg = effectiveSiteConfig.pageSections.shelfProfile;
  const shelfCfg = shelfProfileCfg.myShelf;

  const [removeTarget, setRemoveTarget] = useState<RemoveConfirmTarget | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!removeTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !removing) {
        setRemoveTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [removeTarget, removing]);

  const exploreLabel =
    shelfCfg.exploreBooksBtn[language] ||
    shelfCfg.exploreBooksBtn.en ||
    (isBn ? 'আরও বই খুঁজুন' : 'Explore Books');

  if (!shelfCfg.visible) {
    return (
      <div className="py-12 sm:py-16 transition-colors duration-300">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
          <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 text-center">
            <p className="text-base text-[var(--zippy-text)]/80">
              {isBn ? 'এই সেকশনটি সাময়িকভাবে বন্ধ আছে।' : 'This section is currently hidden.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/books')}
              className="zippy-btn-primary mt-4 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              {exploreLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="py-12 sm:py-16 transition-colors duration-300">
        <div className="mx-auto max-w-2xl space-y-6 px-4 sm:px-6 lg:px-8">
          <section className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 sm:p-10 text-center shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 text-[var(--zippy-teal)]">
              <Bookmark className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-[var(--zippy-text)]">
              {shelfCfg.loggedOutTitle[language] || shelfCfg.loggedOutTitle.en}
            </h1>
            <p className="mx-auto mt-2.5 max-w-[46ch] text-base leading-[1.6] text-[var(--zippy-text)]/75">
              {shelfCfg.loggedOutBody[language] || shelfCfg.loggedOutBody.en}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('login', t.bookDetail.shelfAuthNotice)}
                className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-base font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] transition-all cursor-pointer whitespace-nowrap"
              >
                <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.login}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/books')}
                className="zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-6 py-3 text-base font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{exploreLabel}</span>
              </button>
            </div>
          </section>
          <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
        </div>
      </div>
    );
  }

  const validShelfEntries = shelf.filter((item) =>
    publishedBooks.some((b) => b.slug === item.bookSlug)
  );
  const shelfCapacity = getShelfCapacitySummary(validShelfEntries, purchasedBookIds);
  const savedCount = shelfCapacity.freeShelfCount;
  const maxFreeShelf = shelfCapacity.freeShelfLimit;
  const capacityPercent = Math.min(100, Math.round((savedCount / maxFreeShelf) * 100));
  const licenseInfo = getOfflineLicenseInfo(lastOnlineVerifiedAt, language);

  const handleConfirmRemove = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      await removeFromShelf(removeTarget.bookSlug, removeTarget.language);
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="py-8 sm:py-12 transition-colors duration-300">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Top Header & Capacity Card */}
        <section
          aria-labelledby="my-shelf-page-heading"
          className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3EB] dark:bg-[#2A1E1B] text-[var(--zippy-primary)]">
                <Bookmark className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1
                  id="my-shelf-page-heading"
                  className="text-2xl sm:text-3xl font-bold text-[var(--zippy-text)]"
                >
                  {shelfCfg.title[language] || shelfCfg.title.en}
                </h1>
                <p className="mt-1 text-base font-semibold text-[var(--zippy-teal)] tabular-nums">
                  {isBn
                    ? `${formatNum(savedCount, 'bn')} / ${formatNum(maxFreeShelf, 'bn')} টি বই সংরক্ষিত`
                    : `${savedCount} / ${maxFreeShelf} Books Saved`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => navigate('/books')}
                className="zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-5 py-2 text-sm font-semibold hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{exploreLabel}</span>
              </button>
            </div>
          </div>

          <div className="mt-5">
            <div
              role="progressbar"
              aria-valuenow={savedCount}
              aria-valuemin={0}
              aria-valuemax={maxFreeShelf}
              aria-label={isBn ? 'মাই শেলফ ধারণক্ষমতা' : 'My Shelf storage capacity'}
              className="h-3 w-full overflow-hidden rounded-full bg-[#FAF7EE] dark:bg-slate-800"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  shelfCapacity.isFreeShelfFull
                    ? 'bg-[var(--zippy-primary)]'
                    : 'bg-[var(--zippy-teal)]'
                }`}
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#0D6E66]/15 dark:border-teal-500/20 bg-[#E6F4F3]/70 dark:bg-teal-950/35 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--zippy-text)]/90">
              {isOnline ? (
                <ShieldCheck
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--zippy-teal)]"
                  aria-hidden="true"
                />
              ) : (
                <WifiOff
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--zippy-primary)]"
                  aria-hidden="true"
                />
              )}
              <span>{shelfCfg.offlineGuideText[language] || shelfCfg.offlineGuideText.en}</span>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 self-start sm:self-center rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                licenseInfo.isValid
                  ? 'bg-white dark:bg-slate-900/75 text-[var(--zippy-teal)] border border-[#0D6E66]/20 dark:border-teal-500/30'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300/60'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{licenseInfo.bannerLabel}</span>
            </span>
          </div>
        </section>

        {/* Saved Books Grid OR Empty State */}
        {savedCount > 0 ? (
          <section aria-label={isBn ? 'সংরক্ষিত বইসমূহ' : 'Saved books'}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {validShelfEntries.map((item) => {
                const book = publishedBooks.find((b) => b.slug === item.bookSlug);
                if (!book) return null;

                const pairKey = getShelfPairKey(book.slug, item.language);
                const cachedRecord = cachedBookRecords[pairKey];
                const cachingPercent = cachingProgressByKey[pairKey];
                const isCaching = cachingPercent !== undefined;
                const isCached = Boolean(cachedRecord);

                const totalPages = Math.max(
                  1,
                  book.pdfPageCounts?.[item.language] ||
                    book.pageCount ||
                    cachedRecord?.pages.length ||
                    book.pages.length ||
                    1
                );

                const matchedProgress =
                  readingProgress.find(
                    (p) => p.bookSlug === book.slug && p.language === item.language
                  ) || readingProgress.find((p) => p.bookSlug === book.slug);

                const currentPage = matchedProgress
                  ? Math.max(1, Math.min(matchedProgress.currentPage, totalPages))
                  : 1;
                const progressPercent = Math.round((currentPage / totalPages) * 100);

                const editionLabel = item.language === 'bn' ? 'বাংলা' : 'English';
                const itemLicense = getOfflineLicenseInfo(
                  cachedRecord?.lastVerifiedAt || lastOnlineVerifiedAt,
                  language
                );

                return (
                  <article
                    key={pairKey}
                    className="flex flex-col justify-between gap-4 rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-5 shadow-[0_6px_0_0_rgba(51,17,3,0.06)] transition-all"
                  >
                    <div className="flex flex-col sm:flex-row items-stretch gap-4 sm:gap-5">
                      <a
                        href={`/books/${book.slug}/read?lang=${item.language}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/books/${book.slug}/read?lang=${item.language}`);
                        }}
                        className="w-full sm:w-44 shrink-0 overflow-hidden rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                      >
                        <SafeImage
                          src={book.covers[item.language]}
                          alt={book.title[item.language]}
                          fallbackTitle={book.title[item.language]}
                          className="aspect-[4/3] w-full h-full object-cover"
                        />
                      </a>

                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              lang={item.language}
                              className="inline-flex items-center rounded-full border border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] px-3 py-0.5 text-xs font-semibold text-[var(--zippy-text)] whitespace-nowrap"
                            >
                              {editionLabel}
                            </span>

                            {book.hasAudio ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3 py-0.5 text-xs font-semibold text-[var(--zippy-teal)] whitespace-nowrap">
                                <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{isBn ? 'অডিওসহ' : 'Audio'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EB] dark:bg-[#2A1E1B] px-3 py-0.5 text-xs font-semibold text-[#A83408] dark:text-[#FF8E5E] whitespace-nowrap">
                                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{isBn ? 'সচিত্র গল্প' : 'Illustrated Story'}</span>
                              </span>
                            )}
                          </div>

                          <h2
                            lang={item.language}
                            className="mt-2.5 text-lg sm:text-xl font-bold leading-snug text-[var(--zippy-text)]"
                          >
                            <a
                              href={`/books/${book.slug}/read?lang=${item.language}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/books/${book.slug}/read?lang=${item.language}`);
                              }}
                              className="hover:text-[var(--zippy-primary)] transition-colors"
                            >
                              {book.title[item.language]}
                            </a>
                          </h2>

                          <div className="mt-3">
                            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-medium text-[var(--zippy-text)]/80 tabular-nums">
                              <span>
                                {isBn
                                  ? `পৃষ্ঠা ${formatNum(currentPage, 'bn')} / ${formatNum(totalPages, 'bn')}`
                                  : `Page ${currentPage} of ${totalPages}`}
                              </span>
                              <span>{formatNum(progressPercent, language)}%</span>
                            </div>
                            <div
                              role="progressbar"
                              aria-valuenow={progressPercent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${book.title[item.language]} progress`}
                              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#FAF7EE] dark:bg-slate-800"
                            >
                              <div
                                className="h-full rounded-full bg-[var(--zippy-primary)] transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5">
                          {isCached ? (
                            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-[#E6F4F3] dark:bg-teal-950/75 px-3 py-1 text-xs font-semibold text-[var(--zippy-teal)]">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {shelfCfg.readyOfflineBadge[language] ||
                                  shelfCfg.readyOfflineBadge.en}
                              </span>
                              <span className="opacity-75">•</span>
                              <span className="font-medium">{itemLicense.shortVerifiedLabel}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isCaching}
                              onClick={() => void saveBookToDevice(book.slug, item.language)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#0D6E66]/35 dark:border-teal-400/40 bg-[#E6F4F3]/70 dark:bg-teal-950/40 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--zippy-teal)] hover:bg-[#0D6E66] hover:text-white dark:hover:bg-teal-600 dark:hover:text-white transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-80 whitespace-nowrap"
                            >
                              {isCaching ? (
                                <>
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="tabular-nums">
                                    {isBn
                                      ? `সংরক্ষণ হচ্ছে... ${formatNum(cachingPercent, 'bn')}%`
                                      : `Saving... ${cachingPercent}%`}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    {shelfCfg.saveToDeviceBtn[language] ||
                                      shelfCfg.saveToDeviceBtn.en}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#331103]/10 dark:border-slate-700/80 pt-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRemoveTarget({
                            bookSlug: book.slug,
                            language: item.language,
                            title: book.title[item.language],
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium text-[var(--zippy-text)]/70 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{isBn ? 'শেলফ থেকে সরান' : 'Remove'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/books/${book.slug}/read?lang=${item.language}`)
                        }
                        className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>{isBn ? 'পড়ুন' : 'Read'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 sm:p-12 text-center shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF3EB] dark:bg-slate-800 text-[var(--zippy-primary)]">
              <Bookmark className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
              {shelfCfg.emptyTitle[language] || shelfCfg.emptyTitle.en}
            </h2>
            <p className="mx-auto mt-2 max-w-[48ch] text-base leading-[1.6] text-[var(--zippy-text)]/75">
              {shelfCfg.emptyBody[language] || shelfCfg.emptyBody.en}
            </p>
            <button
              type="button"
              onClick={() => navigate('/books')}
              className="zippy-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-base font-semibold shadow-[0_4px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{exploreLabel}</span>
            </button>
          </section>
        )}

        <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
      </div>

      {/* Quick Remove Confirmation Modal */}
      {removeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-shelf-confirm-title"
          onClick={() => !removing && setRemoveTarget(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              disabled={removing}
              onClick={() => setRemoveTarget(null)}
              aria-label={isBn ? 'বাতিল' : 'Cancel'}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--zippy-text)]/65 hover:bg-[#FAF7EE] dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>

            <h2
              id="remove-shelf-confirm-title"
              className="mt-4 text-xl font-bold text-[var(--zippy-text)]"
            >
              {isBn ? 'শেলফ থেকে বইটি সরাবেন?' : 'Remove book from My Shelf?'}
            </h2>

            <p className="mt-2 text-base leading-[1.6] text-[var(--zippy-text)]/80">
              {isBn
                ? `"${removeTarget.title}" (${removeTarget.language === 'bn' ? 'বাংলা' : 'English'}) আপনার শেলফ এবং ডিভাইসের অফলাইন স্টোরেজ থেকে সরানো হবে।`
                : `"${removeTarget.title}" (${removeTarget.language === 'bn' ? 'বাংলা' : 'English'}) will be removed from My Shelf and cleared from your device's offline storage.`}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={removing}
                onClick={() => setRemoveTarget(null)}
                className="zippy-btn-secondary rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-5 py-2.5 text-[15px] font-medium hover:border-[var(--zippy-primary)] transition-colors cursor-pointer"
              >
                {isBn ? 'থাকুক' : 'Cancel'}
              </button>

              <button
                type="button"
                disabled={removing}
                onClick={() => void handleConfirmRemove()}
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {removing
                    ? isBn
                      ? 'সরানো হচ্ছে...'
                      : 'Removing...'
                    : isBn
                      ? 'হ্যাঁ, সরিয়ে ফেলুন'
                      : 'Yes, Remove'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
