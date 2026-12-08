import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { CustomContentBlock } from '../types/siteConfig';

function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href);
}

function isSafeHref(href: string) {
  const trimmed = href.trim();
  return trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed);
}

interface CustomContentBlocksProps {
  blocks?: CustomContentBlock[];
  className?: string;
}

export function CustomContentBlocks({ blocks, className = '' }: CustomContentBlocksProps) {
  const { language } = useLanguage();
  const { navigate } = useRouter();

  if (!blocks || blocks.length === 0) return null;

  return (
    <div className={`space-y-4 ${className}`}>
      {blocks.map((block) => {
        const heading = block.heading?.[language] || block.heading?.en || '';
        const body = block.body?.[language] || block.body?.en || '';
        const badge = block.badge?.[language] || block.badge?.en || '';
        const ctaLabel = block.ctaLabel?.[language] || block.ctaLabel?.en || '';
        const ctaHref = block.ctaHref && isSafeHref(block.ctaHref) ? block.ctaHref.trim() : '';

        if (!heading && !body && !ctaLabel) return null;

        return (
          <section
            key={block.id}
            className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]"
          >
            {badge && (
              <p className="text-sm font-semibold text-[var(--zippy-teal)]">{badge}</p>
            )}
            {heading && (
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
                {heading}
              </h2>
            )}
            {body && (
              <p className="mt-2.5 max-w-[68ch] whitespace-pre-line text-base leading-[1.65] text-[var(--zippy-text)]/85">
                {body}
              </p>
            )}
            {ctaLabel && ctaHref && (
              <div className="mt-5">
                {isExternalHref(ctaHref) ? (
                  <a
                    href={ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  >
                    <span>{ctaLabel}</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(ctaHref)}
                    className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
