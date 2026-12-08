import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Pause,
  Play,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { PdfPageCanvas } from '../components/PdfPageCanvas';
import { ReaderWatermarkOverlay } from '../components/ReaderWatermarkOverlay';
import { SafeImage } from '../components/SafeImage';
import { ZippyMascot } from '../components/ZippyMascot';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { UI_COPY, formatNum } from '../data/translations';
import { useBookPages } from '../hooks/useBookPages';
import {
  ReaderAccessGate,
  StoryCompletionView,
  evaluateBookAccess,
  getEndOfBookRecommendations,
} from '../modules/reader';
import { Language } from '../types/book';
import { trackAnalyticsEvent } from '../modules/analytics/analyticsService';

interface StoryReaderPageProps {
  slug: string;
}

type ReaderViewMode = 'normal' | 'fit' | 'fullscreen';

export function StoryReaderPage({ slug }: StoryReaderPageProps) {
  const {
    language,
    bedtimeMode,
    toggleBedtimeMode,
    t,
    user,
    isAuthenticated,
    authModalOpen,
    loginUser,
    signupUser,
    readingProgress,
    updateReadingPage,
    toggleShelfBook,
    isOnShelf,
  } = useLanguage();
  const { publishedBooks, publishedSeries } = useContent();
  const { search, navigate } = useRouter();

  const book = publishedBooks.find((b) => b.slug === slug);
  const accessEvaluation = evaluateBookAccess(book, user, isAuthenticated);

  const queryLang = new URLSearchParams(search).get('lang');
  const savedProgress = readingProgress.find((p) => p.bookSlug === slug);

  const hasPresetLang = queryLang === 'en' || queryLang === 'bn';
  const [hasSelectedLanguage, setHasSelectedLanguage] = useState<boolean>(hasPresetLang);
  const [storyLang, setStoryLang] = useState<Language>(() => {
    if (queryLang === 'en' || queryLang === 'bn') return queryLang;
    if (savedProgress?.language) return savedProgress.language;
    return language;
  });

  const { pages: backendResolvedPages } = useBookPages(
    book?.slug || '',
    storyLang,
    book?.pages || []
  );

  const [currentPageIndex, setCurrentPageIndex] = useState<number>(() => {
    if (savedProgress && book) {
      const initLang =
        queryLang === 'en' || queryLang === 'bn' ? queryLang : savedProgress.language || language;
      const initTotal = Math.max(
        1,
        book.pdfPageCounts?.[initLang] || book.pageCount || book.pages.length || 1
      );
      const maxInitialIndex = accessEvaluation.getUnlockedPageCount(initTotal) - 1;
      return Math.max(0, Math.min(savedProgress.currentPage - 1, maxInitialIndex));
    }
    return 0;
  });

  const [previewGateOpen, setPreviewGateOpen] = useState(false);
  const [isPlayingNarration, setIsPlayingNarration] = useState(false);
  const [narrationProgress, setNarrationProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<ReaderViewMode>('normal');
  const [detectedPdfTotalPages, setDetectedPdfTotalPages] = useState<number | null>(null);
  const [watermarkRenderTick, setWatermarkRenderTick] = useState<number>(0);
  const [isBookCompleted, setIsBookCompleted] = useState(false);
  const [autoSlideEnabled, setAutoSlideEnabled] = useState(false);
  const [autoSlideIntervalSec, setAutoSlideIntervalSec] = useState<number>(30);

  const activePdfUrl = book?.pdfUrls?.[storyLang] || '';
  const activeAudioUrl = book?.audioUrls?.[storyLang] || book?.audioUrl || '';
  const bookHasAudio = Boolean(activeAudioUrl.trim()) || Boolean(book?.hasAudio);

  const readTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pendingUnlockPageIndexRef = useRef<number | null>(null);
  const readerSectionRef = useRef<HTMLElement | null>(null);
  const viewModeRef = useRef<ReaderViewMode>('normal');
  const ignoreNextFullscreenExitRef = useRef(false);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    if (book) {
      trackAnalyticsEvent('book_open', {
        bookSlug: book.slug,
        bookTitle: book.title.en,
        isFree: book.isFree ?? true,
        language: storyLang,
      });
    }
  }, [book?.slug, storyLang]);

  useEffect(() => {
    if (book && hasSelectedLanguage && !isBookCompleted && !previewGateOpen) {
      trackAnalyticsEvent('page_view', {
        bookSlug: book.slug,
        bookTitle: book.title.en,
        language: storyLang,
        details: { pageIndex: currentPageIndex },
      });
    }
  }, [currentPageIndex, book?.slug, storyLang, hasSelectedLanguage, isBookCompleted, previewGateOpen]);

  useEffect(() => {
    if (previewGateOpen && book) {
      trackAnalyticsEvent('guest_gate_hit', {
        bookSlug: book.slug,
        bookTitle: book.title.en,
        language: storyLang,
      });
    }
  }, [previewGateOpen, book?.slug, storyLang]);

  useEffect(() => {
    if (isBookCompleted && book) {
      trackAnalyticsEvent('book_complete', {
        bookSlug: book.slug,
        bookTitle: book.title.en,
        isFree: book.isFree ?? true,
        language: storyLang,
      });
    }
  }, [isBookCompleted, book?.slug, storyLang]);

  useEffect(() => {
    trackAnalyticsEvent('auto_slide_toggle', {
      bookSlug: book?.slug,
      language: storyLang,
      details: { enabled: autoSlideEnabled, intervalSec: autoSlideIntervalSec },
    });
  }, [autoSlideEnabled, autoSlideIntervalSec]);

  useEffect(() => {
    trackAnalyticsEvent('mode_toggle', {
      language: storyLang,
      details: { mode: viewMode },
    });
  }, [viewMode]);

  useEffect(() => {
    if (queryLang === 'en' || queryLang === 'bn') {
      setStoryLang(queryLang);
      setHasSelectedLanguage(true);
    } else {
      setHasSelectedLanguage(false);
    }
  }, [queryLang, slug]);

  useEffect(() => {
    setDetectedPdfTotalPages(null);
    setWatermarkRenderTick((tick) => tick + 1);
    setIsBookCompleted(false);
  }, [slug, storyLang, activePdfUrl]);

  useEffect(() => {
    const progressForBook = readingProgress.find((p) => p.bookSlug === slug);
    const pdfCountHint = storyLang === 'bn' ? book?.pdfPageCounts?.bn : book?.pdfPageCounts?.en;
    const total = Math.max(
      1,
      (activePdfUrl ? detectedPdfTotalPages ?? pdfCountHint ?? book?.pageCount : undefined) ??
        (book ? book.pages.length : 1)
    );
    const maxAllowedIndex = accessEvaluation.getUnlockedPageCount(total) - 1;
    setCurrentPageIndex(
      progressForBook ? Math.max(0, Math.min(progressForBook.currentPage - 1, maxAllowedIndex)) : 0
    );
    setPreviewGateOpen(false);
    setIsBookCompleted(false);
    pendingUnlockPageIndexRef.current = null;
    setIsPlayingNarration(false);
    setNarrationProgress(0);
  }, [slug]);

  useEffect(() => {
    const fallbackCount = backendResolvedPages.length > 0 ? backendResolvedPages.length : 1;
    const pdfCountHint = storyLang === 'bn' ? book?.pdfPageCounts?.bn : book?.pdfPageCounts?.en;
    const total = activePdfUrl
      ? Math.max(1, detectedPdfTotalPages ?? pdfCountHint ?? book?.pageCount ?? fallbackCount)
      : fallbackCount;
    const maxAllowedIndex = accessEvaluation.getUnlockedPageCount(total) - 1;

    if (accessEvaluation.isFullAccessGranted) {
      setPreviewGateOpen(false);
      if (pendingUnlockPageIndexRef.current !== null && book) {
        const targetIndex = Math.max(
          0,
          Math.min(pendingUnlockPageIndexRef.current, total - 1)
        );
        pendingUnlockPageIndexRef.current = null;
        setCurrentPageIndex(targetIndex);
        updateReadingPage(book.slug, storyLang, targetIndex + 1);
      }
    } else {
      setCurrentPageIndex((prev) => Math.min(prev, Math.max(0, maxAllowedIndex)));
    }
  }, [
    accessEvaluation.isFullAccessGranted,
    book,
    backendResolvedPages.length,
    storyLang,
    activePdfUrl,
    detectedPdfTotalPages,
  ]);

  const stopNarration = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore audio cleanup quirks
      }
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation quirks
      }
    }
    if (readTimerRef.current !== null) {
      window.clearInterval(readTimerRef.current);
      readTimerRef.current = null;
    }
    setIsPlayingNarration(false);
  }, []);

  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, [stopNarration]);

  const exitNativeFullscreenIfNeeded = useCallback((preserveOverlayMode = false) => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      if (preserveOverlayMode) {
        ignoreNextFullscreenExitRef.current = true;
      }
      try {
        void document.exitFullscreen().catch(() => {
          ignoreNextFullscreenExitRef.current = false;
        });
      } catch {
        ignoreNextFullscreenExitRef.current = false;
      }
    }
  }, []);

  const exitExpandedView = useCallback(() => {
    exitNativeFullscreenIfNeeded(false);
    setViewMode('normal');
  }, [exitNativeFullscreenIfNeeded]);

  const toggleFitToScreen = useCallback(() => {
    if (viewModeRef.current === 'fit') {
      exitExpandedView();
      return;
    }
    exitNativeFullscreenIfNeeded(true);
    setViewMode('fit');
  }, [exitExpandedView, exitNativeFullscreenIfNeeded]);

  const toggleFullScreen = useCallback(() => {
    if (viewModeRef.current === 'fullscreen') {
      exitExpandedView();
      return;
    }
    setViewMode('fullscreen');
    const el = readerSectionRef.current;
    if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
      try {
        void el.requestFullscreen().catch(() => {
          // Keep full-viewport CSS overlay active even if iframe blocks native Fullscreen API
        });
      } catch {
        // Keep full-viewport CSS overlay active
      }
    }
  }, [exitExpandedView]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        if (ignoreNextFullscreenExitRef.current) {
          ignoreNextFullscreenExitRef.current = false;
          return;
        }
        if (viewModeRef.current === 'fullscreen') {
          setViewMode('normal');
        }
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (viewMode === 'normal') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [viewMode]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        try {
          void document.exitFullscreen().catch(() => {});
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const startNarrationForPage = useCallback(
    (textToRead: string, lang: Language, audioUrl?: string) => {
      stopNarration();
      setIsPlayingNarration(true);
      setNarrationProgress(4);

      if (audioUrl && audioUrl.trim()) {
        try {
          const audio = new Audio(audioUrl);
          audioRef.current = audio;
          audio.ontimeupdate = () => {
            if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
              setNarrationProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
            }
          };
          audio.onended = () => {
            setNarrationProgress(100);
            setIsPlayingNarration(false);
            audioRef.current = null;
          };
          audio.onerror = () => {
            setIsPlayingNarration(false);
            audioRef.current = null;
          };
          void audio.play().catch(() => {
            setIsPlayingNarration(false);
            audioRef.current = null;
          });
          return;
        } catch {
          // Fall through to speech synthesis if Audio object fails
        }
      }

      const startTime = Date.now();
      const estimatedMs = Math.max(4500, textToRead.length * 65);
      readTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(98, Math.round((elapsed / estimatedMs) * 100));
        setNarrationProgress(pct);
        if (elapsed >= estimatedMs) {
          if (readTimerRef.current !== null) {
            window.clearInterval(readTimerRef.current);
            readTimerRef.current = null;
          }
          setNarrationProgress(100);
          setIsPlayingNarration(false);
        }
      }, 150);

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utterance = new SpeechSynthesisUtterance(textToRead);
          utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
          utterance.rate = 0.9;
          utterance.pitch = 1.05;
          utterance.onend = () => {
            if (readTimerRef.current !== null) {
              window.clearInterval(readTimerRef.current);
              readTimerRef.current = null;
            }
            setNarrationProgress(100);
            setIsPlayingNarration(false);
          };
          utterance.onerror = () => {
            // Visual progress bar continues smoothly if voice pack isn't installed
          };
          window.speechSynthesis.speak(utterance);
        } catch {
          // Visual progress bar continues smoothly
        }
      }
    },
    [stopNarration]
  );

  const fallbackTotalPages = backendResolvedPages.length > 0 ? backendResolvedPages.length : 1;
  const pdfTotalHint =
    (storyLang === 'bn' ? book?.pdfPageCounts?.bn : book?.pdfPageCounts?.en) ||
    book?.pageCount ||
    fallbackTotalPages;
  const totalPages = activePdfUrl
    ? Math.max(1, detectedPdfTotalPages ?? pdfTotalHint)
    : fallbackTotalPages;
  const unlockedPageCount = accessEvaluation.getUnlockedPageCount(totalPages);
  const hasPreviewLimit = !accessEvaluation.isFullAccessGranted && totalPages > unlockedPageCount;
  const safePageIndex = Math.min(currentPageIndex, Math.max(0, unlockedPageCount - 1));
  const isLastPage = safePageIndex >= totalPages - 1;

  const goToPage = useCallback(
    (nextIndex: number) => {
      if (!book) return;
      const clamped = Math.max(0, Math.min(nextIndex, totalPages - 1));
      if (hasPreviewLimit && clamped >= unlockedPageCount) {
        stopNarration();
        setNarrationProgress(0);
        setIsBookCompleted(false);
        setCurrentPageIndex(unlockedPageCount - 1);
        pendingUnlockPageIndexRef.current = clamped;
        setPreviewGateOpen(true);
        return;
      }
      stopNarration();
      setNarrationProgress(0);
      setPreviewGateOpen(false);
      setIsBookCompleted(false);
      pendingUnlockPageIndexRef.current = null;
      setCurrentPageIndex(clamped);
      setWatermarkRenderTick((tick) => tick + 1);
      updateReadingPage(book.slug, storyLang, clamped + 1);
    },
    [book, totalPages, hasPreviewLimit, unlockedPageCount, stopNarration, updateReadingPage, storyLang]
  );

  const handleNextOrComplete = useCallback(() => {
    if (!book || isBookCompleted) return;
    if (isLastPage) {
      if (hasPreviewLimit) {
        goToPage(unlockedPageCount);
        return;
      }
      stopNarration();
      setNarrationProgress(0);
      setPreviewGateOpen(false);
      setIsBookCompleted(true);
      updateReadingPage(book.slug, storyLang, totalPages);
      return;
    }
    goToPage(safePageIndex + 1);
  }, [
    book,
    isBookCompleted,
    isLastPage,
    hasPreviewLimit,
    unlockedPageCount,
    goToPage,
    stopNarration,
    updateReadingPage,
    storyLang,
    totalPages,
    safePageIndex,
  ]);

  useEffect(() => {
    if (previewGateOpen || isBookCompleted) {
      setAutoSlideEnabled(false);
    }
  }, [previewGateOpen, isBookCompleted]);

  useEffect(() => {
    if (!autoSlideEnabled || isBookCompleted || previewGateOpen || !hasSelectedLanguage) {
      return;
    }

    const timer = window.setInterval(() => {
      if (safePageIndex < totalPages - 1) {
        handleNextOrComplete();
      } else {
        setAutoSlideEnabled(false);
      }
    }, autoSlideIntervalSec * 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    autoSlideEnabled,
    autoSlideIntervalSec,
    safePageIndex,
    totalPages,
    isBookCompleted,
    previewGateOpen,
    hasSelectedLanguage,
    handleNextOrComplete,
  ]);

  // Keyboard ArrowLeft / ArrowRight + Escape support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (authModalOpen || !hasSelectedLanguage) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (previewGateOpen) {
        if (e.key === 'Escape') {
          setPreviewGateOpen(false);
        }
        return;
      }

      if (e.key === 'Escape' && viewModeRef.current !== 'normal') {
        e.preventDefault();
        exitExpandedView();
        return;
      }

      if (e.key === 'ArrowRight') {
        if (isBookCompleted) return;
        e.preventDefault();
        handleNextOrComplete();
      } else if (e.key === 'ArrowLeft') {
        if (isBookCompleted) {
          e.preventDefault();
          setIsBookCompleted(false);
          return;
        }
        if (safePageIndex > 0) {
          e.preventDefault();
          goToPage(safePageIndex - 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    authModalOpen,
    hasSelectedLanguage,
    previewGateOpen,
    isBookCompleted,
    safePageIndex,
    goToPage,
    handleNextOrComplete,
    exitExpandedView,
  ]);

  if (!book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto w-28 rounded-3xl bg-white p-2">
          <ZippyMascot pose="left" variant="full" alt="Zippy searching" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#331103] dark:text-slate-100">
          {t.catalog.emptyTitle}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/books')}
          className="mt-6 rounded-2xl bg-[#FF5D1E] px-6 py-3 text-base font-medium text-[#331103] hover:bg-[#E54E12]"
        >
          {t.reader.backToBooks}
        </button>
      </div>
    );
  }

  const saved = isOnShelf(book.slug, storyLang);
  const pages = backendResolvedPages;
  const activePage = pages[safePageIndex] || pages[0];
  const activePageNumber = activePdfUrl ? safePageIndex + 1 : activePage?.pageNumber || safePageIndex + 1;
  const readerCopy = UI_COPY[storyLang].reader;
  const watermarkText = isAuthenticated && user?.email ? user.email : 'Guest Preview';

  const handleToggleNarration = () => {
    if (isPlayingNarration) {
      stopNarration();
    } else {
      updateReadingPage(book.slug, storyLang, safePageIndex + 1);
      const narrationText =
        activePage?.text?.[storyLang] ||
        book.description?.[storyLang] ||
        book.title[storyLang];
      startNarrationForPage(narrationText, storyLang, activeAudioUrl);
    }
  };

  const handleSelectInitialLanguage = (chosenLang: Language) => {
    setStoryLang(chosenLang);
    setHasSelectedLanguage(true);
    updateReadingPage(book.slug, chosenLang, safePageIndex + 1);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/books/${book.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleGateLogin = (
    email: string,
    name?: string,
    provider: 'email' | 'google' = 'email',
    password?: string
  ) => {
    if (pendingUnlockPageIndexRef.current === null) {
      pendingUnlockPageIndexRef.current = accessEvaluation.previewPageLimit;
    }
    loginUser(email, name, provider, password);
  };

  const handleGateSignup = (name: string, email: string, password?: string) => {
    if (pendingUnlockPageIndexRef.current === null) {
      pendingUnlockPageIndexRef.current = accessEvaluation.previewPageLimit;
    }
    signupUser(name, email, password);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && !isBookCompleted) {
        handleNextOrComplete();
      } else if (dx > 0) {
        if (isBookCompleted) {
          setIsBookCompleted(false);
        } else if (safePageIndex > 0) {
          goToPage(safePageIndex - 1);
        }
      }
    }
  };

  const readingProgressPercent = isBookCompleted
    ? 100
    : Math.round(((safePageIndex + 1) / totalPages) * 100);
  const endRecommendations = getEndOfBookRecommendations(
    book,
    publishedBooks,
    publishedSeries,
    3
  );

  return (
    <div className="py-5 sm:py-8 transition-colors duration-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Reader Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href={`/books/${book.slug}`}
            onClick={(e) => {
              e.preventDefault();
              stopNarration();
              navigate(`/books/${book.slug}`);
            }}
            className="zippy-btn inline-flex items-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-[#1E293B] px-4 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.reader.backToBookDetail}</span>
          </a>

          <div className="flex flex-wrap items-center gap-2">

            {/* In-Reader Audio Play/Pause OR Subtle Illustrated Story Indicator (once book opens) */}
            {hasSelectedLanguage && (bookHasAudio ? (
              <button
                type="button"
                lang={storyLang}
                onClick={handleToggleNarration}
                aria-pressed={isPlayingNarration}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-medium shadow-xs transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isPlayingNarration
                    ? 'bg-[#0D6E66] text-white hover:bg-[#09544E] focus-visible:outline-[#0D6E66]'
                    : 'bg-[#FF5D1E] text-[#331103] hover:bg-[#E54E12] focus-visible:outline-[#FF5D1E]'
                }`}
              >
                {isPlayingNarration ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
                <span>
                  {isPlayingNarration ? readerCopy.pauseNarration : readerCopy.playNarration}
                </span>
              </button>
            ) : (
              <span
                lang={storyLang}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0D6E66]/25 bg-[#E6F4F3] dark:bg-slate-800 dark:border-teal-400/30 px-3.5 py-2 text-[14px] font-medium text-[#0D6E66] dark:text-teal-300 whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{readerCopy.calmPictureRead}</span>
              </span>
            ))}

            {/* Auto Slide Toggle & Interval Selector */}
            {hasSelectedLanguage && (
              <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-[#1E293B] px-3.5 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 whitespace-nowrap shrink-0">
                <button
                  type="button"
                  lang={storyLang}
                  onClick={() => setAutoSlideEnabled((prev) => !prev)}
                  aria-pressed={autoSlideEnabled}
                  className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    autoSlideEnabled
                      ? 'text-[#FF5D1E] font-semibold'
                      : 'hover:text-[#FF5D1E]'
                  }`}
                >
                  <Play className={`h-4 w-4 shrink-0 ${autoSlideEnabled ? 'fill-current animate-pulse' : ''}`} aria-hidden="true" />
                  <span>
                    {storyLang === 'bn'
                      ? autoSlideEnabled
                        ? 'অটো স্লাইড: চালু'
                        : 'অটো স্লাইড'
                      : autoSlideEnabled
                        ? 'Auto Slide: On'
                        : 'Auto Slide'}
                  </span>
                </button>

                {autoSlideEnabled && (
                  <select
                    value={autoSlideIntervalSec}
                    onChange={(e) => setAutoSlideIntervalSec(Number(e.target.value))}
                    aria-label={storyLang === 'bn' ? 'স্লাইড পরিবর্তনের সময়কাল' : 'Slide interval'}
                    className="ml-1 rounded-lg border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 px-2 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <option value={20}>{storyLang === 'bn' ? '২০ সেকেন্ড' : '20s'}</option>
                    <option value={30}>{storyLang === 'bn' ? '৩০ সেকেন্ড' : '30s'}</option>
                    <option value={40}>{storyLang === 'bn' ? '৪০ সেকেন্ড' : '40s'}</option>
                    <option value={50}>{storyLang === 'bn' ? '৫০ সেকেন্ড' : '50s'}</option>
                    <option value={60}>{storyLang === 'bn' ? '১ মিনিট' : '1m'}</option>
                  </select>
                )}
              </div>
            )}

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleBedtimeMode}
              aria-pressed={bedtimeMode}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                bedtimeMode
                  ? 'border-amber-300/50 bg-slate-800 text-amber-300 hover:bg-slate-700'
                  : 'border-[#331103]/20 bg-white text-[#331103] hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
              }`}
            >
              {bedtimeMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{bedtimeMode ? t.reader.bedtimeOn : t.reader.bedtimeOff}</span>
            </button>

            {/* Add to My Shelf Button */}
            <button
              type="button"
              onClick={() => toggleShelfBook(book.slug, storyLang)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                saved
                  ? 'border-[#0D6E66]/40 bg-[#E6F4F3] dark:bg-teal-950/60 text-[#0D6E66] dark:text-teal-300'
                  : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-[#1E293B] text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E]'
              }`}
            >
              {saved ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saved ? t.bookDetail.savedToShelfBtn : t.bookDetail.addToShelfBtn}</span>
            </button>

            {/* Share Button */}
            <button
              type="button"
              onClick={handleShare}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-[#1E293B] px-3.5 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
                  <span className="text-[#0D6E66] dark:text-teal-300">{t.reader.copied}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.reader.shareLink}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Distraction-Free Picture Storybook Canvas */}
        <section
          ref={readerSectionRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onContextMenu={(e) => e.preventDefault()}
          className={
            !hasSelectedLanguage || viewMode === 'normal'
              ? 'relative mt-5 select-none rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-4 sm:p-6 lg:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]'
              : viewMode === 'fit'
                ? 'fixed inset-0 z-[60] flex h-[100dvh] w-screen select-none flex-col justify-between overflow-hidden bg-[#FAF7EE] dark:bg-[#0F172A] pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-4 [@media(max-height:520px)]:py-1.5'
                : 'fixed inset-0 z-[60] flex h-[100dvh] w-screen select-none flex-col justify-between overflow-hidden bg-[#121622] text-slate-100 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:p-3.5 [@media(max-height:520px)]:py-1.5'
          }
        >
          {!hasSelectedLanguage ? (
            <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center">
              <h1
                lang={language}
                className="text-xl sm:text-2xl font-bold text-balance text-[#331103] dark:text-slate-50"
              >
                {language === 'bn'
                  ? 'কোন ভাষায় বই পড়তে চান?'
                  : 'Which language would you like to read in?'}
              </h1>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  lang={language}
                  onClick={() => handleSelectInitialLanguage('bn')}
                  className="inline-flex items-center justify-center rounded-full bg-[#0D6E66] px-6 py-3 text-[15px] sm:text-base font-semibold text-white shadow-[0_3px_0_0_#074843] transition-all hover:-translate-y-0.5 hover:bg-[#09544E] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E66]"
                >
                  {language === 'bn' ? 'বাংলায় পড়ুন' : 'Read in Bangla'}
                </button>

                <button
                  type="button"
                  lang={language}
                  onClick={() => handleSelectInitialLanguage('en')}
                  className="inline-flex items-center justify-center rounded-full bg-[#FF5D1E] px-6 py-3 text-[15px] sm:text-base font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] transition-all hover:-translate-y-0.5 hover:bg-[#E54E12] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                >
                  {language === 'bn' ? 'ইংরেজিতে পড়ুন' : 'Read in English'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Compact Book Header & Feature Controls Row */}
              <div
                className={`shrink-0 flex flex-wrap items-center justify-between gap-2 border-b ${
                  viewMode === 'normal'
                    ? 'pb-3 border-[#331103]/10 dark:border-slate-700'
                    : viewMode === 'fullscreen'
                      ? 'pb-2 [@media(max-height:520px)]:pb-1.5 border-white/15 px-0.5'
                      : 'pb-2 [@media(max-height:520px)]:pb-1.5 border-[#331103]/10 dark:border-slate-700'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <h1
                    lang={storyLang}
                    className={`truncate font-bold ${
                      viewMode === 'normal'
                        ? 'text-xl sm:text-2xl text-[#331103] dark:text-slate-50'
                        : viewMode === 'fit'
                          ? 'text-sm sm:text-lg text-[#331103] dark:text-slate-50'
                          : 'text-sm sm:text-lg text-slate-50'
                    }`}
                  >
                    {book.title[storyLang]}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                  <span
                    lang={storyLang}
                    className={`text-[13px] sm:text-[15px] font-semibold tabular-nums whitespace-nowrap ${
                      viewMode === 'fullscreen'
                        ? 'text-slate-200'
                        : 'text-[#331103] dark:text-slate-200'
                    }`}
                  >
                    {isBookCompleted
                      ? storyLang === 'bn'
                        ? 'গল্প শেষ'
                        : 'Completed'
                      : `${readerCopy.pageIndicator} ${formatNum(activePageNumber, storyLang)} ${readerCopy.ofText} ${formatNum(totalPages, storyLang)}`}
                  </span>

                  {/* Quick Audio, Dark Mode & My Shelf inside Expanded Views */}
                  {viewMode !== 'normal' && bookHasAudio && (
                    <button
                      type="button"
                      lang={storyLang}
                      onClick={handleToggleNarration}
                      aria-pressed={isPlayingNarration}
                      aria-label={
                        isPlayingNarration ? readerCopy.pauseNarration : readerCopy.playNarration
                      }
                      title={
                        isPlayingNarration ? readerCopy.pauseNarration : readerCopy.playNarration
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                        isPlayingNarration
                          ? 'bg-[#0D6E66] text-white hover:bg-[#09544E]'
                          : 'bg-[#FF5D1E] text-[#331103] hover:bg-[#E54E12]'
                      }`}
                    >
                      {isPlayingNarration ? (
                        <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      )}
                      <span className="hidden md:inline [@media(max-height:520px)]:hidden">
                        {isPlayingNarration ? readerCopy.pauseNarration : readerCopy.playNarration}
                      </span>
                    </button>
                  )}

                  {viewMode === 'fit' && (
                    <button
                      type="button"
                      onClick={toggleBedtimeMode}
                      aria-pressed={bedtimeMode}
                      aria-label={bedtimeMode ? t.reader.bedtimeOn : t.reader.bedtimeOff}
                      title={bedtimeMode ? t.reader.bedtimeOn : t.reader.bedtimeOff}
                      className={`inline-flex items-center justify-center rounded-full border px-2.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                        bedtimeMode
                          ? 'border-amber-300/50 bg-slate-800 text-amber-300 hover:bg-slate-700'
                          : 'border-[#331103]/20 bg-white text-[#331103] hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
                      }`}
                    >
                      {bedtimeMode ? (
                        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}

                  {viewMode !== 'normal' && (
                    <button
                      type="button"
                      onClick={() => toggleShelfBook(book.slug, storyLang)}
                      aria-pressed={saved}
                      aria-label={saved ? t.bookDetail.savedToShelfBtn : t.bookDetail.addToShelfBtn}
                      title={saved ? t.bookDetail.savedToShelfBtn : t.bookDetail.addToShelfBtn}
                      className={`inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                        saved
                          ? viewMode === 'fullscreen'
                            ? 'border-teal-400/50 bg-teal-950/80 text-teal-300'
                            : 'border-[#0D6E66]/40 bg-[#E6F4F3] dark:bg-teal-950/60 text-[#0D6E66] dark:text-teal-300'
                          : viewMode === 'fullscreen'
                            ? 'border-white/25 bg-white/10 text-slate-100 hover:border-[#FF8E5E] hover:text-[#FF8E5E]'
                            : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden lg:inline">
                        {saved ? t.bookDetail.savedToShelfBtn : t.bookDetail.addToShelfBtn}
                      </span>
                    </button>
                  )}

                  {/* Auto Slide inside Expanded Views */}
                  <div
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'fullscreen'
                        ? autoSlideEnabled
                          ? 'border-[#FF5D1E] bg-[#FF5D1E] text-[#331103]'
                          : 'border-white/25 bg-white/10 text-slate-100 hover:border-[#FF8E5E]'
                        : autoSlideEnabled
                          ? 'border-[#FF5D1E] bg-[#FF5D1E] text-[#331103]'
                          : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]'
                    }`}
                  >
                    <button
                      type="button"
                      lang={storyLang}
                      onClick={() => setAutoSlideEnabled((prev) => !prev)}
                      aria-pressed={autoSlideEnabled}
                      className="inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play
                        className={`h-3.5 w-3.5 shrink-0 ${
                          autoSlideEnabled ? 'fill-current animate-pulse' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {storyLang === 'bn'
                          ? autoSlideEnabled
                            ? 'অটো: চালু'
                            : 'অটো স্লাইড'
                          : autoSlideEnabled
                            ? 'Auto: On'
                            : 'Auto Slide'}
                      </span>
                    </button>

                    {autoSlideEnabled && (
                      <select
                        value={autoSlideIntervalSec}
                        onChange={(e) => setAutoSlideIntervalSec(Number(e.target.value))}
                        aria-label={storyLang === 'bn' ? 'স্লাইড পরিবর্তনের সময়কাল' : 'Slide interval'}
                        className={`ml-0.5 rounded border px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                          viewMode === 'fullscreen'
                            ? 'border-white/30 bg-slate-900 text-slate-100'
                            : 'border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-700 text-[#331103] dark:text-slate-100'
                        }`}
                      >
                        <option value={20}>{storyLang === 'bn' ? '২০ সে' : '20s'}</option>
                        <option value={30}>{storyLang === 'bn' ? '৩০ সে' : '30s'}</option>
                        <option value={40}>{storyLang === 'bn' ? '৪০ সে' : '40s'}</option>
                        <option value={50}>{storyLang === 'bn' ? '৫০ সে' : '50s'}</option>
                        <option value={60}>{storyLang === 'bn' ? '১ মি' : '1m'}</option>
                      </select>
                    )}
                  </div>

                  {/* Fit to Screen Button */}
                  <button
                    type="button"
                    lang={storyLang}
                    onClick={toggleFitToScreen}
                    aria-pressed={viewMode === 'fit'}
                    title={storyLang === 'bn' ? 'ফিট টু স্ক্রিন' : 'Fit to Screen'}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                      viewMode === 'fit'
                        ? 'border-[#0D6E66] bg-[#0D6E66] text-white hover:bg-[#09544E]'
                        : viewMode === 'fullscreen'
                          ? 'border-white/25 bg-white/10 text-slate-100 hover:border-[#FF8E5E] hover:text-[#FF8E5E]'
                          : 'border-[#331103]/20 dark:border-slate-500 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{storyLang === 'bn' ? 'ফিট টু স্ক্রিন' : 'Fit to Screen'}</span>
                  </button>

                  {/* Full Screen Button */}
                  <button
                    type="button"
                    lang={storyLang}
                    onClick={toggleFullScreen}
                    aria-pressed={viewMode === 'fullscreen'}
                    title={storyLang === 'bn' ? 'ফুল স্ক্রিন' : 'Full Screen'}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                      viewMode === 'fullscreen'
                        ? 'border-[#FF5D1E] bg-[#FF5D1E] text-[#331103] hover:bg-[#E54E12]'
                        : 'border-[#331103]/20 dark:border-slate-500 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
                    }`}
                  >
                    {viewMode === 'fullscreen' ? (
                      <Minimize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{storyLang === 'bn' ? 'ফুল স্ক্রিন' : 'Full Screen'}</span>
                  </button>

                  {viewMode !== 'normal' && (
                    <button
                      type="button"
                      lang={storyLang}
                      onClick={exitExpandedView}
                      aria-label={storyLang === 'bn' ? 'স্বাভাবিক ভিউতে ফিরুন' : 'Exit expanded view'}
                      title={storyLang === 'bn' ? 'বের হন' : 'Exit'}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                        viewMode === 'fullscreen'
                          ? 'border-white/25 bg-white/10 text-slate-100 hover:bg-white/20'
                          : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
                      }`}
                    >
                      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline [@media(max-height:520px)]:hidden">
                        {storyLang === 'bn' ? 'বের হন' : 'Exit'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {isBookCompleted ? (
                <div
                  className={
                    viewMode === 'normal'
                      ? 'mt-4'
                      : 'min-h-0 flex-1 overflow-y-auto px-1 sm:px-3'
                  }
                >
                  <StoryCompletionView
                    book={book}
                    storyLang={storyLang}
                    isSavedToShelf={saved}
                    recommendations={endRecommendations}
                    isFullscreenDark={viewMode === 'fullscreen'}
                    onReadAgain={() => {
                      setIsBookCompleted(false);
                      goToPage(0);
                    }}
                    onBackToLastPage={() => setIsBookCompleted(false)}
                    onToggleShelf={() => toggleShelfBook(book.slug, storyLang)}
                    onReadRecommended={(recBook) => {
                      stopNarration();
                      if (viewModeRef.current !== 'normal') {
                        exitExpandedView();
                      }
                      navigate(`/books/${recBook.slug}/read?lang=${storyLang}`);
                    }}
                    onViewRecommended={(recBook) => {
                      stopNarration();
                      if (viewModeRef.current !== 'normal') {
                        exitExpandedView();
                      }
                      navigate(`/books/${recBook.slug}`);
                    }}
                  />
                </div>
              ) : (
                <>
                  {/* 1500x1014 Full-Page Story Preview Canvas */}
                  <div
                    className={
                      viewMode === 'normal'
                        ? 'mt-5 mx-auto w-full max-w-[960px]'
                        : 'relative my-1.5 sm:my-2 [@media(max-height:520px)]:my-1 flex min-h-0 flex-1 w-full items-center justify-center sm:px-14 [@media(orientation:landscape)]:px-14'
                    }
                  >
                    {/* Floating Previous Button (Visible in Fit/Full Screen on sm+ / landscape margins) */}
                    {viewMode !== 'normal' && (
                      <button
                        type="button"
                        lang={storyLang}
                        onClick={() => goToPage(safePageIndex - 1)}
                        disabled={safePageIndex === 0}
                        aria-label={`${readerCopy.prevPage} (←)`}
                        title={`${readerCopy.prevPage} (←)`}
                        className={`hidden sm:inline-flex [@media(orientation:landscape)]:inline-flex absolute left-1.5 sm:left-2 top-1/2 z-20 -translate-y-1/2 h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 shadow-lg backdrop-blur-sm transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                          viewMode === 'fullscreen'
                            ? 'border-white/25 bg-slate-900/85 text-white hover:border-[#FF5D1E] hover:bg-[#FF5D1E] hover:text-[#331103]'
                            : 'border-[#331103]/20 dark:border-slate-500 bg-white/95 dark:bg-slate-800/95 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:bg-[#FF5D1E] hover:text-[#331103]'
                        }`}
                      >
                        <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                      </button>
                    )}

                    <div
                      className={
                        viewMode === 'normal'
                          ? 'w-full'
                          : 'flex h-full w-full items-center justify-center [container-type:size]'
                      }
                    >
                      <div
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        style={
                          viewMode === 'normal'
                            ? { containerType: 'inline-size' }
                            : {
                                containerType: 'inline-size',
                                width: 'min(100cqw, calc(100cqh * 1500 / 1014))',
                                height: 'min(100cqh, calc(100cqw * 1014 / 1500))',
                              }
                        }
                        className={
                          viewMode === 'normal'
                            ? 'relative aspect-[1500/1014] w-full select-none overflow-hidden rounded-[22px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm'
                            : viewMode === 'fullscreen'
                              ? 'relative aspect-[1500/1014] max-h-full max-w-full select-none overflow-hidden rounded-xl sm:rounded-[20px] border border-white/15 bg-black shadow-2xl'
                              : 'relative aspect-[1500/1014] max-h-full max-w-full select-none overflow-hidden rounded-xl sm:rounded-[20px] border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl'
                        }
                      >
                        {activePdfUrl ? (
                          <PdfPageCanvas
                            pdfUrl={activePdfUrl}
                            pageNumber={activePageNumber}
                            title={book.title[storyLang]}
                            onDocumentLoaded={(numPages) => {
                              setDetectedPdfTotalPages(numPages);
                            }}
                            onPageRendered={() => {
                              setWatermarkRenderTick((tick) => tick + 1);
                            }}
                          />
                        ) : (
                          <SafeImage
                            src={activePage?.illustration || book.covers[storyLang]}
                            alt={`${book.title[storyLang]} — ${readerCopy.pageIndicator} ${activePageNumber}`}
                            fallbackTitle={book.title[storyLang]}
                            draggable={false}
                            className="h-full w-full select-none pointer-events-none object-contain transition-opacity duration-300"
                          />
                        )}
                        <ReaderWatermarkOverlay
                          text={watermarkText}
                          triggerKey={`${book.slug}:${storyLang}:${activePageNumber}:${watermarkRenderTick}`}
                        />
                      </div>
                    </div>

                    {/* Floating Next / Finish Story Button (Visible in Fit/Full Screen on sm+ / landscape margins) */}
                    {viewMode !== 'normal' && (
                      <button
                        type="button"
                        lang={storyLang}
                        onClick={handleNextOrComplete}
                        aria-label={
                          isLastPage && !hasPreviewLimit
                            ? storyLang === 'bn'
                              ? 'গল্প শেষ করুন'
                              : 'Finish Story'
                            : `${readerCopy.nextPage} (→)`
                        }
                        title={
                          isLastPage && !hasPreviewLimit
                            ? storyLang === 'bn'
                              ? 'গল্প শেষ করুন'
                              : 'Finish Story'
                            : `${readerCopy.nextPage} (→)`
                        }
                        className={`hidden sm:inline-flex [@media(orientation:landscape)]:inline-flex absolute right-1.5 sm:right-2 top-1/2 z-20 -translate-y-1/2 h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 shadow-lg backdrop-blur-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                          isLastPage && !hasPreviewLimit
                            ? 'border-[#0D6E66] bg-[#0D6E66] text-white hover:bg-[#09544E]'
                            : 'border-[#FF5D1E] bg-[#FF5D1E]/95 text-[#331103] hover:bg-[#E54E12]'
                        }`}
                      >
                        {isLastPage && !hasPreviewLimit ? (
                          <Check className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                        )}
                      </button>
                    )}

                    {viewMode === 'normal' && bookHasAudio && (isPlayingNarration || narrationProgress > 0) && (
                      <div className="mt-3">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className={`h-full rounded-full transition-all duration-150 ${
                              isPlayingNarration ? 'bg-[#FF5D1E]' : 'bg-[#0D6E66]'
                            }`}
                            style={{ width: `${narrationProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Keyboard Arrow Key Instruction (Desktop/Tablet; hidden on phones/short landscape so canvas maximizes) */}
                  <div
                    lang={storyLang}
                    className={`shrink-0 flex-wrap items-center justify-center gap-2 text-center text-[13px] ${
                      viewMode === 'normal'
                        ? 'flex mt-4 text-[#331103]/75 dark:text-slate-300'
                        : viewMode === 'fit'
                          ? 'hidden md:flex [@media(max-height:540px)]:hidden pb-1 text-[#331103]/80 dark:text-slate-300'
                          : 'hidden md:flex [@media(max-height:540px)]:hidden pb-0.5 text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <kbd
                        className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-mono text-xs font-semibold ${
                          viewMode === 'fullscreen'
                            ? 'border-white/25 bg-white/10 text-white'
                            : 'border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100'
                        }`}
                      >
                        ←
                      </kbd>
                      <kbd
                        className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-mono text-xs font-semibold ${
                          viewMode === 'fullscreen'
                            ? 'border-white/25 bg-white/10 text-white'
                            : 'border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100'
                        }`}
                      >
                        →
                      </kbd>
                    </span>
                    <span>
                      {storyLang === 'bn'
                        ? 'কী-বোর্ডের অ্যারো বাটন চেপে আগের ও পরের পৃষ্ঠায় যাওয়া যাবে'
                        : 'Use keyboard Left & Right arrow keys for Previous / Next page'}
                    </span>
                    {viewMode !== 'normal' && (
                      <span className="inline-flex items-center gap-1 opacity-85">
                        <span aria-hidden="true">•</span>
                        <kbd
                          className={`inline-flex h-6 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold ${
                            viewMode === 'fullscreen'
                              ? 'border-white/25 bg-white/10 text-white'
                              : 'border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100'
                          }`}
                        >
                          Esc
                        </kbd>
                        <span>{storyLang === 'bn' ? 'বের হতে' : 'to exit'}</span>
                      </span>
                    )}
                  </div>

                  {/* Clean Progress Bar & Previous / Next Navigation Controls (No Page Number Pills) */}
                  <div
                    className={`shrink-0 flex items-center justify-between gap-2.5 sm:gap-4 border-t ${
                      viewMode === 'normal'
                        ? 'mt-4 border-[#331103]/10 dark:border-slate-700 pt-4 sm:pt-5'
                        : viewMode === 'fit'
                          ? 'mt-1 border-[#331103]/10 dark:border-slate-700 pt-2 [@media(max-height:520px)]:pt-1.5'
                          : 'mt-1 border-white/15 pt-2 [@media(max-height:520px)]:pt-1.5'
                    }`}
                  >
                    <button
                      type="button"
                      lang={storyLang}
                      onClick={() => goToPage(safePageIndex - 1)}
                      disabled={safePageIndex === 0}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-2xl border-2 px-3 sm:px-4 py-1.5 sm:py-2 text-[13px] sm:text-[15px] font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer ${
                        viewMode === 'fullscreen'
                          ? 'border-white/25 bg-white/10 text-white hover:border-[#FF5D1E] hover:text-[#FF8E5E]'
                          : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E]'
                      }`}
                    >
                      <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{readerCopy.prevPage}</span>
                    </button>

                    <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:px-2">
                      <div
                        role="progressbar"
                        aria-valuenow={readingProgressPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${book.title[storyLang]} reading progress`}
                        className={`h-2 sm:h-2.5 w-full overflow-hidden rounded-full ${
                          viewMode === 'fullscreen'
                            ? 'bg-white/15'
                            : 'border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800'
                        }`}
                      >
                        <div
                          className="h-full rounded-full bg-[#FF5D1E] transition-all duration-300"
                          style={{ width: `${readingProgressPercent}%` }}
                        />
                      </div>
                      <span
                        className={`hidden sm:inline shrink-0 text-xs font-semibold tabular-nums ${
                          viewMode === 'fullscreen'
                            ? 'text-slate-300'
                            : 'text-[#331103]/70 dark:text-slate-300'
                        }`}
                      >
                        {formatNum(readingProgressPercent, storyLang)}%
                      </span>
                    </div>

                    <button
                      type="button"
                      lang={storyLang}
                      onClick={handleNextOrComplete}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 text-[13px] sm:text-[15px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isLastPage && !hasPreviewLimit
                          ? 'bg-[#0D6E66] text-white shadow-[0_3px_0_0_#074843] hover:bg-[#09544E]'
                          : 'bg-[#FF5D1E] text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12]'
                      }`}
                    >
                      <span>
                        {isLastPage && !hasPreviewLimit
                          ? storyLang === 'bn'
                            ? 'গল্প শেষ করুন'
                            : 'Finish Story'
                          : readerCopy.nextPage}
                      </span>
                      {isLastPage && !hasPreviewLimit ? (
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </>
              )}

              {/* Reusable 3-Tier Reader Access Gate (Guest Auth / Free Member / Paid Purchase) */}
              <ReaderAccessGate
                isOpen={hasPreviewLimit && previewGateOpen}
                gateMode={accessEvaluation.gateMode}
                book={book}
                storyLang={storyLang}
                onClose={() => setPreviewGateOpen(false)}
                onLogin={handleGateLogin}
                onSignup={handleGateSignup}
                cancelLabel={t.modal.cancel}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
