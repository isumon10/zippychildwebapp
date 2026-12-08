import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';

interface CoverCarouselProps {
  englishCover: string;
  banglaCover: string;
  bookTitle: string;
}

export function CoverCarousel({
  englishCover,
  banglaCover,
  bookTitle,
}: CoverCarouselProps) {
  const { language, t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = [
    {
      id: 'en',
      src: englishCover,
      label: language === 'bn' ? 'ইংরেজি প্রচ্ছদ' : 'English Cover',
      alt: `${bookTitle} — English Cover`,
    },
    {
      id: 'bn',
      src: banglaCover,
      label: language === 'bn' ? 'বাংলা প্রচ্ছদ' : 'বাংলা প্রচ্ছদ (Bangla)',
      alt: `${bookTitle} — Bangla Cover`,
    },
  ];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  return (
    <div
      className="select-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={bookTitle}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border-2 border-slate-900/10 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xs">
        <div
          className="flex h-full w-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide) => (
            <div key={slide.id} className="h-full w-full shrink-0">
              <SafeImage
                src={slide.src}
                alt={slide.alt}
                fallbackTitle={bookTitle}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        {/* Current Cover Label */}
        <span className="absolute left-3.5 top-3.5 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white/95 dark:bg-slate-900/95 px-3 py-1 text-[15px] font-medium text-[#331103] dark:text-slate-100 shadow-xs">
          {slides[activeIndex].label}
        </span>

        {/* Previous / Next Arrows (No Autoplay) */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label={t.reader.prevPage}
          className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-900/90 text-[#331103] dark:text-slate-100 shadow-sm transition-colors hover:bg-[#FF5D1E] hover:border-[#FF5D1E] hover:text-[#331103] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label={t.reader.nextPage}
          className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-900/90 text-[#331103] dark:text-slate-100 shadow-sm transition-colors hover:bg-[#FF5D1E] hover:border-[#FF5D1E] hover:text-[#331103] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={slide.label}
              aria-current={isCurrent ? 'true' : 'false'}
              className={`inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E] ${
                isCurrent
                  ? 'border-[#FF5D1E] bg-[#FFF3EB] dark:bg-slate-800 text-[#FF5D1E] dark:text-[#FF8E5E]'
                  : 'border-[#331103]/20 dark:border-slate-500 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E] hover:text-[#FF5D1E]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isCurrent ? 'bg-[#FF5D1E] dark:bg-[#FF8E5E]' : 'bg-[#331103]/40 dark:bg-slate-500'
                }`}
              />
              <span>{slide.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
