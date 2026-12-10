import React, { useState } from 'react';
import { X, BookOpen, Layers, FileText, Globe } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { AuthModal } from '../../components/AuthModal';
import { ReaderAccessGate } from '../../components/ReaderAccessGate';

interface AdminLivePreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function AdminLivePreviewModal({ open, onClose }: AdminLivePreviewModalProps) {
  const { draftConfig, publishedConfig, books, series, articles } = useContent();
  const { lang } = useLanguage();

  const [source, setSource] = useState<'draft' | 'published'>('draft');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);

  if (!open) return null;

  const config = source === 'draft' ? draftConfig : publishedConfig;
  const activeCmsPage = activeSlug ? config.dynamicPages[activeSlug] : null;
  const publishedBooks = books.filter((b) => b.status === 'published');
  const publishedSeries = series.filter((s) => s.status === 'published');
  const publishedArticles = articles.filter((a) => a.status === 'published');

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] overflow-hidden flex flex-col">
        {/* Modal Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)]">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'লাইভ সাইট প্রিভিউ' : 'Live Site Manager Preview'}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--zippy-card-bg)] border border-[var(--zippy-border)]">
              <button
                type="button"
                onClick={() => setSource('draft')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  source === 'draft'
                    ? 'bg-[#FF5D1E] text-white'
                    : 'text-[var(--zippy-text-muted)]'
                }`}
              >
                Draft
              </button>
              <button
                type="button"
                onClick={() => setSource('published')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  source === 'published'
                    ? 'bg-[#FF5D1E] text-white'
                    : 'text-[var(--zippy-text-muted)]'
                }`}
              >
                Published
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[var(--zippy-border)] text-[var(--zippy-text)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simulated Browser Viewport */}
        <div className="flex-1 overflow-y-auto bg-[var(--zippy-page-bg)]">
          {/* Simulated Browser Head */}
          <div className="px-4 py-2 bg-[var(--zippy-surface-bg)] border-b border-[var(--zippy-border)] flex items-center gap-2 text-xs text-[var(--zippy-text-muted)]">
            {config.branding.faviconUrl ? (
              <img
                src={config.branding.faviconUrl}
                alt="Favicon"
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-xs object-contain"
              />
            ) : (
              <Globe className="w-3.5 h-3.5 text-[#FF5D1E]" />
            )}
            <span className="font-medium text-[var(--zippy-text)] truncate">
              {config.branding.browserTitle[lang] || config.branding.browserTitle.en}
            </span>
          </div>

          {/* Configured Site Header */}
          <header className="px-6 py-4 border-b border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => setActiveSlug(null)}
              className="flex items-center gap-2.5 text-left"
            >
              {config.branding.logoUrl ? (
                <img
                  src={config.branding.logoUrl}
                  alt={config.branding.siteName[lang]}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto max-w-[140px] object-contain"
                />
              ) : (
                <span className="w-8 h-8 rounded-lg bg-[#FF5D1E] text-white font-bold flex items-center justify-center text-sm">
                  {(config.branding.siteName[lang] || 'Z').slice(0, 1)}
                </span>
              )}
              <span className="font-bold text-lg text-[var(--zippy-text)]">
                {config.branding.siteName[lang] || config.branding.siteName.en}
              </span>
            </button>

            <nav className="flex flex-wrap items-center gap-5 text-sm font-medium text-[var(--zippy-text)]">
              {config.navigation.headerLinks
                .filter((l) => l.visible)
                .map((link) => {
                  const cleanSlug = link.href.replace(/^\//, '');
                  const isDynamic = Boolean(config.dynamicPages[cleanSlug]);
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setActiveSlug(isDynamic ? cleanSlug : null)}
                      className="hover:text-[#FF5D1E] transition-colors"
                    >
                      {link.label[lang] || link.label.en}
                    </button>
                  );
                })}
            </nav>
          </header>

          {/* Body: Either Dynamic CMS Page or Hero + Content Summary */}
          {activeCmsPage ? (
            <div className="max-w-3xl mx-auto py-10 px-6 space-y-6">
              <button
                type="button"
                onClick={() => setActiveSlug(null)}
                className="text-xs font-semibold text-[#FF5D1E]"
              >
                ← {lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home Preview'}
              </button>
              <div>
                <h1 className="text-2xl font-bold text-[var(--zippy-text)]">
                  {activeCmsPage.title[lang] || activeCmsPage.title.en || `/${activeCmsPage.slug}`}
                </h1>
                <p className="text-sm text-[var(--zippy-text-muted)] mt-1">
                  {activeCmsPage.subtitle[lang] || activeCmsPage.subtitle.en}
                </p>
              </div>
              <div className="p-6 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] text-sm whitespace-pre-wrap leading-relaxed">
                {activeCmsPage.fullContent[lang] ||
                  activeCmsPage.fullContent.en ||
                  (lang === 'bn'
                    ? 'এই পেজে এখনো কোনো কন্টেন্ট লেখা হয়নি।'
                    : 'No body content has been added to this page yet.')}
              </div>
              {activeCmsPage.sections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-5 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] space-y-2"
                >
                  <h3 className="font-bold text-base text-[var(--zippy-text)]">
                    {sec.heading[lang] || sec.heading.en}
                  </h3>
                  <p className="text-sm text-[var(--zippy-text-muted)] whitespace-pre-wrap">
                    {sec.body[lang] || sec.body.en}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 space-y-8">
              {/* Hero Banner */}
              {config.branding.heroBannerUrl ? (
                <div className="rounded-2xl overflow-hidden border border-[var(--zippy-border)]">
                  <img
                    src={config.branding.heroBannerUrl}
                    alt="Hero Banner"
                    referrerPolicy="no-referrer"
                    className="w-full h-64 object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)] p-10 text-center text-sm text-[var(--zippy-text-muted)]">
                  {lang === 'bn'
                    ? 'হিরো ব্যানার ইমেজ আপলোড করা হলে এখানে প্রদর্শিত হবে'
                    : 'Upload a Hero Banner image in Site Manager → Hero & Media to preview it here'}
                </div>
              )}

              {/* Live Published Catalog Snapshot (Zero Demo Data) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                  <div className="flex items-center gap-2 text-xs text-[var(--zippy-text-muted)]">
                    <BookOpen className="w-4 h-4 text-[#FF5D1E]" />
                    <span>{lang === 'bn' ? 'পাবলিশড বই' : 'Published Books'}</span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1">
                    {publishedBooks.length}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                  <div className="flex items-center gap-2 text-xs text-[var(--zippy-text-muted)]">
                    <Layers className="w-4 h-4 text-[#FF5D1E]" />
                    <span>{lang === 'bn' ? 'পাবলিশড সিরিজ' : 'Published Series'}</span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1">
                    {publishedSeries.length}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                  <div className="flex items-center gap-2 text-xs text-[var(--zippy-text-muted)]">
                    <FileText className="w-4 h-4 text-[#FF5D1E]" />
                    <span>{lang === 'bn' ? 'পাবলিশড আর্টিকেল' : 'Published Articles'}</span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1">
                    {publishedArticles.length}
                  </div>
                </div>
              </div>

              {/* Reader Page-7 Access Gate Preview */}
              <ReaderAccessGate
                source={source}
                onOpenAuthModal={(nextMode) => setAuthModalMode(nextMode)}
              />
            </div>
          )}

          {/* Configured Site Footer */}
          <footer className="px-6 py-8 bg-[#FF5D1E] text-[#331103] mt-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="space-y-3 md:col-span-5">
                <div className="flex items-center gap-2.5">
                  {config.branding.footerLogoUrl ? (
                    <img
                      src={config.branding.footerLogoUrl}
                      alt="Footer Logo"
                      referrerPolicy="no-referrer"
                      className="h-8 w-auto max-w-[120px] object-contain"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-lg bg-[#FF5D1E] text-white font-bold flex items-center justify-center text-sm">
                      {(config.branding.siteName[lang] || 'Z').slice(0, 1)}
                    </span>
                  )}
                  <span className="font-bold text-base">
                    {config.branding.siteName[lang] || config.branding.siteName.en}
                  </span>
                </div>
                {config.social.officialEmail && (
                  <p className="text-xs opacity-80">{config.social.officialEmail}</p>
                )}
              </div>

              {config.navigation.footerColumns.slice(0, 2).map((col, index) => (
                <div key={col.id} className={`space-y-2 ${index === 0 ? 'md:col-span-2' : 'md:col-span-2'}`}>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                    {col.heading[lang] || col.heading.en}
                  </div>
                  <div className="flex flex-col gap-1.5 items-start">
                    {col.links
                      .filter((l) => l.visible)
                      .map((l) => {
                        const slug = l.href.replace(/^\//, '');
                        const hasPage = Boolean(config.dynamicPages[slug]);
                        return (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => hasPage && setActiveSlug(slug)}
                            className="text-xs opacity-90 hover:text-[#FF5D1E] transition-colors"
                          >
                            {l.label[lang] || l.label.en}
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}
              <div className="space-y-2 md:col-span-3">
                <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                  {config.social.communityHeading?.[lang] || config.social.communityHeading?.en || 'Watch & Follow'}
                </div>
                <div className="flex flex-col gap-1.5 text-xs opacity-90">
                  {Boolean(config.social.youtube) && (
                    <span>YouTube Channel</span>
                  )}
                  {Boolean(config.social.facebook) && (
                    <span>Facebook Page</span>
                  )}
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <AuthModal
        isOpen={authModalMode !== null}
        onClose={() => setAuthModalMode(null)}
        initialMode={authModalMode || 'login'}
        source={source}
      />
    </div>
  );
}
