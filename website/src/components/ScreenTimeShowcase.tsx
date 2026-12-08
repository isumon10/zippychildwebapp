import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNum } from '../data/translations';
import { useScreenTimeBenefits } from '../hooks/useScreenTimeBenefits';
import { CustomContentBlocks } from './CustomContentBlocks';
import { SafeImage } from './SafeImage';

const SLIDE_DURATION_MS = 5000;

export function ScreenTimeShowcase() {
  const { language } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { headline, subtitle, benefits, isLoading } = useScreenTimeBenefits(language);
  const screenTimeCfg = effectiveSiteConfig.pageSections?.landing?.screenTime;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const pressStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const totalSlides = benefits.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  // Respect user's reduced-motion OS preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Preload dynamic backend illustration assets once retrieved
  useEffect(() => {
    if (typeof window === 'undefined') return;
    benefits.forEach((item) => {
      if (!item.image) return;
      const img = new window.Image();
      img.src = item.image;
    });
  }, [benefits]);

  // Mandatory 5-second automatic slide timer; resets on manual navigation or hold release
  useEffect(() => {
    if (isHolding || prefersReducedMotion || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [safeIndex, isHolding, prefersReducedMotion, totalSlides]);

  const handleStep = useCallback(
    (direction: -1 | 1) => {
      if (totalSlides <= 1) return;
      setActiveIndex((prev) => (prev + direction + totalSlides) % totalSlides);
    },
    [totalSlides]
  );

  // Release press-and-hold cleanly even if pointer leaves element, cancels, or window blurs
  useEffect(() => {
    if (!isHolding) return;

    const releaseHold = (clientX?: number) => {
      const start = pressStartRef.current;
      pressStartRef.current = null;
      setIsHolding(false);

      // Allow quick horizontal swipes on touch without triggering slide jumps after a hold
      if (start && typeof clientX === 'number') {
        const elapsed = Date.now() - start.time;
        const deltaX = clientX - start.x;
        if (elapsed < 380 && Math.abs(deltaX) > 48) {
          handleStep(deltaX < 0 ? 1 : -1);
        }
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => releaseHold(e.clientX);
    const handleWindowPointerCancel = () => releaseHold();
    const handleWindowBlur = () => releaseHold();

    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerCancel);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerCancel);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isHolding, handleStep]);

  const handleHoldStart = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pressStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setIsHolding(true);
  };

  const activeSlide = benefits[safeIndex];
  if (!activeSlide || screenTimeCfg?.visible === false) return null;

  const displayHeadline =
    screenTimeCfg?.heading?.[language] || screenTimeCfg?.heading?.en || headline;
  const displaySubtitle =
    screenTimeCfg?.subtitle?.[language] || screenTimeCfg?.subtitle?.en || subtitle;

  const totalFormatted = formatNum(String(totalSlides).padStart(2, '0'), language);
  const activeNumFormatted = formatNum(activeSlide.order, language);
  const pauseClass = isHolding ? 'story-paused' : '';

  return (
    <section
      aria-labelledby="screen-time-heading"
      className="w-full border-y border-[#331103]/10 dark:border-slate-800 bg-[#E5F1E4] dark:bg-[#10261D] py-10 sm:py-12 lg:py-14 transition-colors duration-300"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:grid-rows-[auto_1fr] md:items-stretch md:gap-x-10 md:gap-y-5 lg:gap-x-14">
          {/* Left Top (Desktop/Tablet) & First (Mobile): Main Section Heading & Subtitle */}
          <div className="order-1 md:col-start-1 md:col-span-6 md:row-start-1">
            <h2
              id="screen-time-heading"
              className="text-2xl font-bold leading-[1.22] text-[var(--zippy-text)] sm:text-3xl lg:text-[2.15rem]"
            >
              {displayHeadline}
            </h2>
            <p className="zippy-subtitle mt-2.5 max-w-[48ch] text-base font-normal leading-[1.6] text-[var(--zippy-text)]">
              {displaySubtitle}
            </p>
          </div>

          {/* Right Column (Desktop/Tablet) & Second (Mobile): Backend-Driven Illustration (Press & Hold to Pause) */}
          <div className="order-2 md:col-start-7 md:col-span-6 md:row-start-1 md:row-span-2 flex justify-center md:justify-end md:h-full">
            <div
              onPointerDown={handleHoldStart}
              onContextMenu={(e) => {
                if (isHolding) e.preventDefault();
              }}
              aria-label={
                language === 'bn'
                  ? `${activeSlide.title} — ধরে রাখলে অ্যানিমেশন থামবে`
                  : `${activeSlide.title} — press and hold to pause`
              }
              className="flex w-full max-w-[460px] md:max-w-[520px] aspect-[6/5] md:aspect-auto md:h-full md:min-h-[360px] lg:min-h-[395px] select-none touch-pan-y items-center justify-center overflow-hidden rounded-[28px] border border-[#331103]/10 dark:border-slate-700/80 bg-[#FAF7EE] dark:bg-[#173327] p-3 sm:p-4 cursor-pointer"
            >
              {isLoading && !activeSlide.image ? (
                <div
                  aria-hidden="true"
                  className="h-full w-full rounded-[20px] bg-[#EFE9D8] dark:bg-[#1E3D30] animate-pulse"
                />
              ) : (
                <div
                  key={activeSlide.id}
                  className={`flex h-full w-full items-center justify-center ${
                    prefersReducedMotion ? '' : `animate-[storyScaleIn_600ms_ease-out] ${pauseClass}`
                  }`}
                >
                  <SafeImage
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    fallbackTitle={activeSlide.title}
                    width={activeSlide.imageWidth}
                    height={activeSlide.imageHeight}
                    draggable={false}
                    className={`h-full w-full rounded-[20px] object-contain ${
                      prefersReducedMotion
                        ? ''
                        : `animate-[storyGentleFloat_6s_ease-in-out_infinite] ${pauseClass}`
                    }`}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Left Bottom (Desktop/Tablet) & Third (Mobile): Benefit Content (Press & Hold to Pause) + Inline Arrow Controls */}
          <div className="order-3 md:col-start-1 md:col-span-6 md:row-start-2 flex flex-col justify-start pt-4 md:pt-5 border-t border-[#331103]/12 dark:border-slate-700/70">
            <div
              onPointerDown={handleHoldStart}
              onContextMenu={(e) => {
                if (isHolding) e.preventDefault();
              }}
              className="select-none touch-pan-y cursor-pointer"
            >
              <div
                key={activeSlide.id}
                className={
                  prefersReducedMotion ? '' : `animate-[storyFadeUp_450ms_ease-out] ${pauseClass}`
                }
              >
                <p className="text-sm font-semibold tabular-nums text-[#0D6E66] dark:text-[#5EEAD4]">
                  {`${activeNumFormatted} / ${totalFormatted}`}
                </p>

                <h3 className="mt-1.5 text-xl font-bold leading-snug text-[#331103] dark:text-slate-50 sm:text-2xl">
                  {activeSlide.title}
                </h3>

                <p className="mt-2 max-w-[46ch] text-base font-normal leading-[1.6] text-[#331103] dark:text-slate-200 sm:text-[17px]">
                  {activeSlide.description}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={language === 'bn' ? 'আগের সুবিধা' : 'Previous benefit'}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100 transition-all duration-200 hover:border-[#FF5D1E] hover:bg-white hover:text-[#FF5D1E] dark:hover:bg-slate-700 dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={language === 'bn' ? 'পরের সুবিধা' : 'Next benefit'}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 text-[#331103] dark:text-slate-100 transition-all duration-200 hover:border-[#FF5D1E] hover:bg-white hover:text-[#FF5D1E] dark:hover:bg-slate-700 dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        {screenTimeCfg?.customBlocks && screenTimeCfg.customBlocks.length > 0 && (
          <CustomContentBlocks blocks={screenTimeCfg.customBlocks} className="mt-8" />
        )}
      </div>
    </section>
  );
}
