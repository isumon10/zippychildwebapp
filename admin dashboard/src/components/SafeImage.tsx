import React, { useState, useEffect } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
}

export function sanitizeSafeImageUrl(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) {
    return '';
  }
  if (lower.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed) ? trimmed : '';
  }
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallback = null,
  referrerPolicy = 'no-referrer',
}: SafeImageProps) {
  const safeSrc = sanitizeSafeImageUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [safeSrc]);

  if (!safeSrc || hasError) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy={referrerPolicy}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
