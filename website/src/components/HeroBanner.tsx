import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Moon,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { HeroBannerSlide } from '../types/siteConfig';
import { SafeImage } from './SafeImage';
import { WaveDivider } from './WaveDivider';

function isExternalUrl(href: string) {
  return /^https?:\/\//i.test(href);
}

export function HeroBanner() {
  const { language, bedtimeMode, toggleBedtimeMode } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();

  const heroSection = effectiveSiteConfig.pageSections?.landing?.hero;
  const isVisible = heroSection ? heroSection.visible !== false : true;
  const heroCopy = effectiveSiteConfig.copy.hero;

  const slides: HeroBannerSlide[] = useMemo(() => {
    const configured = (effectiveSiteConfig.heroSlides || []).filter(
      (s) => s && s.visible !== false
    );
    if (configured.length > 0) return configured;
    return [
      {
        id: 'hero-slide-fallback',
        visible: true,
        imageUrl: (effectiveSiteConfig.branding.heroBannerUrl || '').trim(),
        alt: {
          en: 'Zippy reading a storybook outdoors in a sunny meadow',
          bn: 'রোদঝলমল মাঠে বসে গল্পের বই পড়ছে জিপি',
        },
        subtitle: heroCopy.eyebrow,
        heading: heroCopy.title,
        paragraph: heroCopy.subtitle,
        primaryCtaText: heroCopy.primaryCta,
        primaryCtaHref: '/books',
        secondaryCtaText: heroCopy.secondaryCta,
        secondaryCtaHref: '/blog',
      },
    ];
  }, [effectiveSiteConfig.heroSlides, effectiveSiteConfig.branding.heroBannerUrl, heroCopy]);

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIdx = slides.length > 0 ? activeSlideIdx % slides.length : 0;
  const activeSlide = slides[safeIdx];

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  if (!isVisible || !activeSlide) return null;

  const badgeIllustrated =
    heroSection?.badgeIllustrated?.[language] ||
    heroSection?.badgeIllustrated?.en ||
    heroCopy.badgeIllustrated[language] ||
    heroCopy.badgeIllustrated.en;
  const badgeSound =
    heroSection?.badgeSound?.[language] ||
    heroSection?.badgeSound?.en ||
    heroCopy.badgeSound[language] ||
    heroCopy.badgeSound.en;
  const badgeBedtime =
    heroSection?.badgeBedtime?.[language] ||
    heroSection?.badgeBedtime?.en ||
    heroCopy.badgeBedtime[language] ||
    heroCopy.badgeBedtime.en;

  const heroBannerSrc = (activeSlide.imageUrl || '').trim();
  const eyebrowText = activeSlide.subtitle?.[language] || activeSlide.subtitle?.en || '';
  const headingText = activeSlide.heading?.[language] || activeSlide.heading?.en || '';
  const paragraphText = activeSlide.paragraph?.[language] || activeSlide.paragraph?.en || '';
  const primaryLabel =
    activeSlide.primaryCtaText?.[language] || activeSlide.primaryCtaText?.en || '';
  const primaryHref = activeSlide.primaryCtaHref || '/books';
  const secondaryLabel =
    activeSlide.secondaryCtaText?.[language] || activeSlide.secondaryCtaText?.en || '';
  const secondaryHref = activeSlide.secondaryCtaHref || '/blog';
  const altText =
    activeSlide.alt?.[language] ||
    activeSlide.alt?.en ||
    'Zippy reading a storybook outdoors in a sunny meadow';

  const handleActionNav = (href: string) => {
    if (isExternalUrl(href)) {
      window.open(href, '_blank', 'noopener,noreferrer');
    } else {
      navigate(href || '/books');
    }
  };

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden bg-gradient-to-b from-[#CBE8FB] via-[#E4F4FE] to-[var(--zippy-page-bg)] dark:from-[#0B1325] dark:via-[#111C33] dark:to-[var(--zippy-page-bg)] transition-colors duration-300"
    >
      {/* Desktop / Tablet Full-Bleed Hero Banner Image */}
      <div className="hidden md:block absolute inset-0 pointer-events-none">
        <SafeImage
          key={activeSlide.id}
          src={heroBannerSrc}
          alt={altText}
          className="h-full w-full object-cover object-[72%_center] lg:object-right transition-opacity duration-500"
        />
        {/* Soft Left Readability Scrim Leaving Zippy on the Right Crisp and Unobstructed */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-colors duration-300 ${
            bedtimeMode
              ? 'bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/82 via-48% to-[#0F172A]/25'
              : 'bg-gradient-to-r from-[var(--zippy-page-bg)]/94 via-[#F2F8FD]/78 via-48% to-transparent'
          }`}
        />
      </div>

      {/* Live Dynamic HTML/React Hero Copy Overlaid in Open Left Space */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-4 sm:px-6 md:py-16 lg:px-8 lg:py-20">
        <div className="max-w-xl md:max-w-[56%] lg:max-w-[54%]">
          {eyebrowText && (
            <p className="text-[15px] sm:text-base font-medium text-[var(--zippy-teal)]">
              {eyebrowText}
            </p>
          )}

          {headingText && (
            <h1 className="mt-2.5 text-3xl font-bold leading-[1.22] text-[var(--zippy-text)] sm:text-4xl lg:text-[3.15rem]">
              {headingText}
            </h1>
          )}

          {paragraphText && (
            <p className="zippy-subtitle mt-4 max-w-[56ch] text-base sm:text-lg font-normal leading-[1.6] text-[var(--zippy-text)]">
              {paragraphText}
            </p>
          )}

          {/* Primary & Secondary Action Buttons */}
          {(primaryLabel || secondaryLabel) && (
            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              {primaryLabel && (
                <button
                  type="button"
                  onClick={() => handleActionNav(primaryHref)}
                  className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-base font-semibold transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              {secondaryLabel && (
                <button
                  type="button"
                  onClick={() => handleActionNav(secondaryHref)}
                  className="zippy-btn-secondary inline-flex items-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-6 py-3.5 text-base font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                >
                  {secondaryLabel}
                </button>
              )}
            </div>
          )}

          {/* Dynamic Feature Badges */}
          <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3 text-[15px] font-medium text-[var(--zippy-text)]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-slate-800/95 px-3.5 py-1.5 shadow-xs backdrop-blur-xs whitespace-nowrap">
              <BookOpen className="h-4 w-4 text-[var(--zippy-teal)]" aria-hidden="true" />
              <span>{badgeIllustrated}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-slate-800/95 px-3.5 py-1.5 shadow-xs backdrop-blur-xs whitespace-nowrap">
              <Check className="h-4 w-4 text-[var(--zippy-primary)]" aria-hidden="true" />
              <span>{badgeSound}</span>
            </span>

            <button
              type="button"
              onClick={toggleBedtimeMode}
              aria-pressed={bedtimeMode}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-medium shadow-xs backdrop-blur-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                bedtimeMode
                  ? 'bg-slate-800/95 text-amber-300 border border-amber-300/40'
                  : 'bg-white/95 text-[#331103] hover:bg-white hover:text-[var(--zippy-primary)]'
              }`}
            >
              <Moon
                className={`h-4 w-4 ${
                  bedtimeMode
                    ? 'text-amber-300 fill-amber-300'
                    : 'text-[var(--zippy-primary)]'
                }`}
                aria-hidden="true"
              />
              <span>{badgeBedtime}</span>
            </button>
          </div>

          {/* Multi-Slide Controls (Only shown when admin adds 2+ active Hero slides) */}
          {slides.length > 1 && (
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label={language === 'bn' ? 'আগের ব্যানার' : 'Previous banner'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white/90 dark:bg-slate-800/90 text-[#331103] dark:text-slate-100 hover:border-[var(--zippy-primary)]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    aria-label={
                      language === 'bn' ? `ব্যানার ${idx + 1}` : `Banner slide ${idx + 1}`
                    }
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIdx
                        ? 'w-7 bg-[var(--zippy-primary)]'
                        : 'w-2.5 bg-[#331103]/25 dark:bg-white/30 hover:bg-[var(--zippy-primary)]/60'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                aria-label={language === 'bn' ? 'পরের ব্যানার' : 'Next banner'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white/90 dark:bg-slate-800/90 text-[#331103] dark:text-slate-100 hover:border-[var(--zippy-primary)]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Hero Banner Visual Stacked Cleanly Below Text So Character Is Never Blocked */}
      <div className="relative md:hidden mt-2">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-12 z-10 ${
            bedtimeMode
              ? 'bg-gradient-to-b from-[#111C33] to-transparent'
              : 'bg-gradient-to-b from-[#E4F4FE] to-transparent'
          }`}
        />
        <SafeImage
          src={heroBannerSrc}
          alt={altText}
          className="aspect-[16/10] w-full object-cover object-right"
        />
      </div>

      {/* Airy Scalloped Cloud Wave Transition Directly into Main Content */}
      <WaveDivider
        variant="cloud"
        fillClass="fill-[var(--zippy-section-bg)]"
        className="relative z-10 -mb-px"
      />
    </section>
  );
}
