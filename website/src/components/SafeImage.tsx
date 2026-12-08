import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  width?: number;
  height?: number;
  draggable?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  width,
  height,
  draggable,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF3EB] via-[#FAF8F4] to-[#F2EFE9] dark:from-[#1A382B] dark:via-[#173327] dark:to-[#12291F] p-6 text-center text-[#331103] dark:text-slate-100 ${className}`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E6E1D6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[#FF5D1E] dark:text-[#5EEAD4]">
          <BookOpen className="h-6 w-6" aria-hidden="true" />
        </div>
        {fallbackTitle && (
          <p className="max-w-[18ch] text-base font-medium leading-snug text-[#331103] dark:text-slate-100">
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      draggable={draggable}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
