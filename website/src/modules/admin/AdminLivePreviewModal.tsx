import React, { useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  HelpCircle,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { PdfPageCanvas } from '../../components/PdfPageCanvas';
import { sortBooksBySeriesOrder } from '../../context/ContentContext';
import { formatNum } from '../../data/translations';
import { BlogPost, Book, Language, Series } from '../../types/book';
import { SiteConfig } from '../../types/siteConfig';
import { getWorkflowStatusLabel } from './rbac';

export type PreviewTarget =
  | { kind: 'book'; data: Book }
  | { kind: 'series'; data: Series }
  | { kind: 'article'; data: BlogPost }
  | { kind: 'site'; data: SiteConfig }
  | null;

interface AdminLivePreviewModalProps {
  target: PreviewTarget;
  allBooks: Book[];
  language: Language;
  onClose: () => void;
}

export function AdminLivePreviewModal({
  target,
  allBooks,
  language,
  onClose,
}: AdminLivePreviewModalProps) {
  const [previewLang, setPreviewLang] = useState<Language>(language);
  const [pageIdx, setPageIdx] = useState(0);

  if (!target) return null;

  const isBn = previewLang === 'bn';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-[#FF5D1E]/15 px-3 py-1 text-xs font-semibold text-[#FF5D1E]">
              {target.kind === 'book'
                ? isBn
                  ? 'বই প্রিভিউ'
                  : 'Storybook Preview'
                : target.kind === 'series'
                  ? isBn
                    ? 'সিরিজ প্রিভিউ'
                    : 'Series Preview'
                  : target.kind === 'site'
                    ? isBn
                      ? 'সাইট ও থিম প্রিভিউ'
                      : 'Site & Theme Preview'
                    : isBn
                      ? 'আর্টিকেল প্রিভিউ'
                      : 'Article Preview'}
            </span>
            <span className="text-xs font-medium text-[#331103]/65 dark:text-slate-400">
              {getWorkflowStatusLabel(target.data.status, previewLang)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPreviewLang('en')}
                className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${
                  previewLang === 'en'
                    ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                    : 'text-[#331103]/70 dark:text-slate-300'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('bn')}
                className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${
                  previewLang === 'bn'
                    ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                    : 'text-[#331103]/70 dark:text-slate-300'
                }`}
              >
                বাংলা
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close preview'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {target.kind === 'book' && (() => {
            const book = target.data;
            const activePdfUrl = book.pdfUrls?.[previewLang] || '';
            const activeAudioUrl = book.audioUrls?.[previewLang] || book.audioUrl || '';
            const pages = book.pages || [];
            const totalPdfOrPages = activePdfUrl
              ? Math.max(1, book.pdfPageCounts?.[previewLang] || book.pageCount || pages.length || 1)
              : Math.max(1, pages.length);
            const safeIdx = Math.min(pageIdx, Math.max(0, totalPdfOrPages - 1));
            const currentPage = pages[safeIdx];
            const hasRealAudio = Boolean(activeAudioUrl || book.hasAudio);

            return (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-[180px_1fr]">
                  <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white">
                    <img
                      src={book.covers?.[previewLang] || book.covers?.en}
                      alt={book.title[previewLang] || book.title.en}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          hasRealAudio
                            ? 'bg-[#0D6E66]/12 text-[#0D6E66] dark:bg-teal-900/40 dark:text-teal-300'
                            : 'bg-[#FF5D1E]/12 text-[#FF5D1E]'
                        }`}
                      >
                        {hasRealAudio ? (
                          <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {hasRealAudio
                            ? isBn
                              ? 'অডিওসহ'
                              : 'Audio Included'
                            : isBn
                              ? 'সচিত্র গল্প'
                              : 'Illustrated Story'}
                        </span>
                      </span>
                      <span className="rounded-full bg-[#331103]/8 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-[#331103]/75 dark:text-slate-300">
                        {isBn ? `বয়স ${book.ageGroup}` : `Ages ${book.ageGroup}`}
                      </span>
                    </div>

                    <h2
                      className={`text-2xl font-bold text-[#331103] dark:text-slate-100 ${
                        isBn ? 'font-bangla' : ''
                      }`}
                    >
                      {book.title[previewLang] || book.title.en}
                    </h2>
                    <p
                      className={`text-sm font-medium text-[#FF5D1E] ${
                        isBn ? 'font-bangla' : ''
                      }`}
                    >
                      {book.subtitle[previewLang] || book.subtitle.en}
                    </p>
                    <p
                      className={`text-sm leading-relaxed text-[#331103]/80 dark:text-slate-300 ${
                        isBn ? 'font-bangla' : ''
                      }`}
                    >
                      {book.description[previewLang] || book.description.en}
                    </p>

                    {activeAudioUrl && (
                      <div className="rounded-xl border border-[#0D6E66]/20 bg-white dark:bg-slate-800 p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0D6E66] dark:text-teal-300">
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isBn ? 'অডিও ফাইল প্রিভিউ' : 'Uploaded Audio Narration Preview'}
                          </span>
                        </div>
                        <audio controls src={activeAudioUrl} className="w-full h-9" />
                      </div>
                    )}
                  </div>
                </div>

                {(activePdfUrl || (pages.length > 0 && currentPage)) && (
                  <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#331103]/65 dark:text-slate-400 tabular-nums">
                        {isBn
                          ? `পৃষ্ঠা ${formatNum(safeIdx + 1, 'bn')} / ${formatNum(totalPdfOrPages, 'bn')}`
                          : `Page ${safeIdx + 1} of ${totalPdfOrPages}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeIdx <= 0}
                          onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#331103]/15 dark:border-slate-600 disabled:opacity-40"
                          aria-label="Previous page"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={safeIdx >= totalPdfOrPages - 1}
                          onClick={() => setPageIdx((p) => Math.min(totalPdfOrPages - 1, p + 1))}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#331103]/15 dark:border-slate-600 disabled:opacity-40"
                          aria-label="Next page"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="aspect-[1500/1014] w-full overflow-hidden rounded-xl bg-[#FAF7EE] dark:bg-slate-900">
                      {activePdfUrl ? (
                        <PdfPageCanvas
                          pdfUrl={activePdfUrl}
                          pageNumber={safeIdx + 1}
                          title={book.title[previewLang] || book.title.en}
                        />
                      ) : (
                        <img
                          src={currentPage?.illustration || book.covers.en}
                          alt={`Page ${safeIdx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {target.kind === 'series' && (() => {
            const series = target.data;
            const seriesBooks = sortBooksBySeriesOrder(
              allBooks.filter((b) => b.seriesId === series.id || series.bookOrder?.includes(b.id)),
              series
            );
            return (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-[200px_1fr]">
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white">
                    <img
                      src={series.coverPreview}
                      alt={series.name[previewLang] || series.name.en}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-flex rounded-full bg-[#0D6E66]/12 px-3 py-1 text-xs font-semibold text-[#0D6E66] dark:text-teal-300">
                      {isBn ? `বয়স ${series.ageRange}` : `Ages ${series.ageRange}`}
                    </span>
                    <h2
                      className={`text-2xl font-bold text-[#331103] dark:text-slate-100 ${
                        isBn ? 'font-bangla' : ''
                      }`}
                    >
                      {series.name[previewLang] || series.name.en}
                    </h2>
                    <p
                      className={`text-sm leading-relaxed text-[#331103]/80 dark:text-slate-300 ${
                        isBn ? 'font-bangla' : ''
                      }`}
                    >
                      {series.description[previewLang] || series.description.en}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#331103]/70 dark:text-slate-400">
                    {isBn
                      ? `ক্রম অনুযায়ী বইসমূহ (${formatNum(seriesBooks.length, 'bn')}টি)`
                      : `Ordered Storybooks (${seriesBooks.length})`}
                  </h3>
                  {seriesBooks.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#331103]/20 dark:border-slate-700 p-4 text-sm text-[#331103]/60 dark:text-slate-400">
                      {isBn ? 'এই সিরিজে এখনো কোনো বই যুক্ত করা হয়নি।' : 'No books assigned to this series yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {seriesBooks.map((book, idx) => (
                        <div
                          key={book.id}
                          className="flex items-center gap-3 rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-3"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF5D1E]/15 text-xs font-bold text-[#FF5D1E] tabular-nums">
                            {idx + 1}
                          </span>
                          <img
                            src={book.covers[previewLang] || book.covers.en}
                            alt={book.title[previewLang] || book.title.en}
                            className="h-14 w-11 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#331103] dark:text-slate-100">
                              {book.title[previewLang] || book.title.en}
                            </p>
                            <p className="text-xs text-[#331103]/65 dark:text-slate-400">
                              {book.hasAudio || book.audioUrl
                                ? isBn
                                  ? 'অডিওসহ'
                                  : 'Audio Included'
                                : isBn
                                  ? 'সচিত্র গল্প'
                                  : 'Illustrated Story'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {target.kind === 'article' && (() => {
            const article = target.data;
            const summaryList = article.summary90s?.[previewLang] || [];
            const linkedBooks = allBooks.filter((b) =>
              article.recommendedBookSlugs?.includes(b.slug)
            );
            return (
              <div className="space-y-6">
                {article.image && (
                  <div className="aspect-[16/9] max-h-[260px] w-full overflow-hidden rounded-2xl border border-[#331103]/12 dark:border-slate-700">
                    <img
                      src={article.image}
                      alt={article.title[previewLang] || article.title.en}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#331103]/65 dark:text-slate-400">
                    <span className="rounded-full bg-[#FF5D1E]/12 px-2.5 py-0.5 font-semibold text-[#FF5D1E]">
                      {article.category[previewLang] || article.category.en}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {article.readTime[previewLang] || article.readTime.en}
                    </span>
                    <span>{article.publishedDate[previewLang] || article.publishedDate.en}</span>
                  </div>
                  <h2
                    className={`text-2xl font-bold text-[#331103] dark:text-slate-100 ${
                      isBn ? 'font-bangla' : ''
                    }`}
                  >
                    {article.title[previewLang] || article.title.en}
                  </h2>
                  <p
                    className={`text-sm leading-relaxed text-[#331103]/80 dark:text-slate-300 ${
                      isBn ? 'font-bangla' : ''
                    }`}
                  >
                    {article.excerpt[previewLang] || article.excerpt.en}
                  </p>
                </div>

                {summaryList.length > 0 && (
                  <div className="rounded-2xl border border-[#0D6E66]/20 bg-[#E3F5F3]/70 dark:bg-teal-950/30 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#0D6E66] dark:text-teal-300">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{isBn ? '৯০ সেকেন্ডে সারকথা' : '90-Second Summary'}</span>
                    </div>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#331103]/85 dark:text-slate-200">
                      {summaryList.map((point, idx) => (
                        <li key={idx} className={isBn ? 'font-bangla' : ''}>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.sections && article.sections.length > 0 ? (
                  <div className="space-y-4">
                    {article.sections.map((sec, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <h3
                          className={`text-lg font-bold text-[#331103] dark:text-slate-100 ${
                            isBn ? 'font-bangla' : ''
                          }`}
                        >
                          {sec.heading[previewLang] || sec.heading.en}
                        </h3>
                        {sec.paragraphs.map((p, pIdx) => (
                          <p
                            key={pIdx}
                            className={`text-sm leading-relaxed text-[#331103]/80 dark:text-slate-300 ${
                              isBn ? 'font-bangla' : ''
                            }`}
                          >
                            {p[previewLang] || p.en}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    className={`text-sm leading-relaxed text-[#331103]/80 dark:text-slate-300 whitespace-pre-line ${
                      isBn ? 'font-bangla' : ''
                    }`}
                  >
                    {article.content[previewLang] || article.content.en}
                  </p>
                )}

                {linkedBooks.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#331103]/70 dark:text-slate-400">
                      {isBn ? 'প্রস্তাবিত গল্পের বই' : 'Linked Recommended Books'}
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {linkedBooks.map((book) => (
                        <div
                          key={book.id}
                          className="flex items-center gap-3 rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-3"
                        >
                          <img
                            src={book.covers[previewLang] || book.covers.en}
                            alt={book.title[previewLang] || book.title.en}
                            className="h-14 w-11 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#331103] dark:text-slate-100">
                              {book.title[previewLang] || book.title.en}
                            </p>
                            <p className="truncate text-xs text-[#331103]/65 dark:text-slate-400">
                              {book.subtitle[previewLang] || book.subtitle.en}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {article.faqs && article.faqs.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#331103] dark:text-slate-100">
                      <HelpCircle className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
                      <span>{isBn ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions'}</span>
                    </h4>
                    <div className="space-y-2">
                      {article.faqs.map((faq, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5"
                        >
                          <p className="text-sm font-bold text-[#331103] dark:text-slate-100">
                            {faq.question[previewLang] || faq.question.en}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#331103]/75 dark:text-slate-300">
                            {faq.answer[previewLang] || faq.answer.en}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {target.kind === 'site' && (() => {
            const cfg = target.data;
            const pal = cfg.theme.light;
            const darkPal = cfg.theme.dark;
            const slides = cfg.heroSlides || [];
            const lp = cfg.pageSections?.landing;
            const visibilityItems: { label: string; visible: boolean }[] = lp
              ? [
                  { label: isBn ? 'হিরো ব্যানার' : 'Hero Banner', visible: lp.hero.visible },
                  { label: isBn ? 'পড়া চালিয়ে যান' : 'Continue Reading', visible: lp.continueReading.visible },
                  { label: isBn ? 'মাই শেলফ প্রোমো' : 'My Shelf Promo', visible: lp.myShelfPromo.visible },
                  { label: isBn ? 'ফিচার সমূহ' : 'Features', visible: lp.features.visible },
                  { label: isBn ? 'অফলাইন ধাপ' : 'Offline Steps', visible: lp.offline.visible },
                  { label: isBn ? 'বইয়ের তালিকা' : 'Latest Books', visible: lp.latestBooks.visible },
                  { label: isBn ? 'গল্পের সিরিজ' : 'Story Series', visible: lp.seriesShowcase.visible },
                  { label: isBn ? 'টপিকস' : 'Topics', visible: lp.storyTopics.visible },
                  { label: isBn ? 'স্ক্রিন টাইম' : 'Screen Time', visible: lp.screenTime.visible },
                  { label: isBn ? 'আর্টিকেল' : 'Blog Teaser', visible: lp.blogTeaser.visible },
                  { label: isBn ? 'ফুটার' : 'Footer', visible: lp.footer.visible },
                ]
              : [];

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={cfg.branding.logoUrl}
                      alt={cfg.branding.siteName[previewLang] || cfg.branding.siteName.en}
                      className="h-8 w-auto object-contain"
                    />
                    <span className="text-sm font-bold text-[#331103] dark:text-slate-100">
                      {cfg.branding.siteName[previewLang] || cfg.branding.siteName.en}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {cfg.navigation.headerLinks.map((lnk) => (
                      <span
                        key={lnk.id}
                        className="rounded-full bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-200"
                      >
                        {lnk.label[previewLang] || lnk.label.en} ({lnk.href})
                      </span>
                    ))}
                  </div>
                </div>

                {/* Hero Banner Slides Summary */}
                {slides.length > 0 && (
                  <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#331103]/70 dark:text-slate-300">
                        {isBn
                          ? `হিরো ব্যানার স্লাইড (${slides.length}টি)`
                          : `Hero Banner Slides (${slides.length})`}
                      </p>
                      <span className="text-[11px] font-semibold text-[#0D6E66] dark:text-teal-300">
                        {slides.filter((s) => s.visible).length}{' '}
                        {isBn ? 'টি দৃশ্যমান' : 'visible'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {slides.map((slide, idx) => (
                        <div
                          key={slide.id}
                          className={`flex items-center gap-3 rounded-xl border p-2.5 ${
                            slide.visible
                              ? 'border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/70 dark:bg-slate-900/60'
                              : 'border-dashed border-amber-400/60 bg-amber-50/40 dark:bg-amber-950/20 opacity-75'
                          }`}
                        >
                          <img
                            src={slide.imageUrl}
                            alt={slide.alt[previewLang] || slide.alt.en || 'Hero slide'}
                            className="h-14 w-20 shrink-0 rounded-lg object-cover bg-[#FF5D1E]/10"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase text-[#FF5D1E]">
                                #{idx + 1}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  slide.visible
                                    ? 'bg-[#0D6E66]/15 text-[#0D6E66] dark:text-teal-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {slide.visible
                                  ? isBn
                                    ? 'দৃশ্যমান'
                                    : 'Visible'
                                  : isBn
                                    ? 'লুকানো'
                                    : 'Hidden'}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-bold text-[#331103] dark:text-slate-100">
                              {slide.heading[previewLang] || slide.heading.en}
                            </p>
                            <p className="truncate text-[11px] text-[#331103]/65 dark:text-slate-400">
                              {slide.primaryCtaText[previewLang] || slide.primaryCtaText.en} →{' '}
                              {slide.primaryCtaHref}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Landing Section Visibility Summary */}
                {visibilityItems.length > 0 && (
                  <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#331103]/70 dark:text-slate-300">
                      {isBn ? 'হোমপেজ সেকশন ভিজিবিলিটি' : 'Landing Page Section Visibility'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {visibilityItems.map((sec) => (
                        <span
                          key={sec.label}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                            sec.visible
                              ? 'bg-[#0D6E66]/12 text-[#0D6E66] dark:text-teal-300'
                              : 'bg-slate-200/80 text-slate-600 line-through dark:bg-slate-700 dark:text-slate-400'
                          }`}
                        >
                          {sec.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    { title: isBn ? 'লাইট মোড প্যালেট' : 'Light Mode Palette', p: pal },
                    { title: isBn ? 'ডার্ক মোড প্যালেট' : 'Dark Mode Palette', p: darkPal },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border p-4 space-y-3"
                      style={{
                        backgroundColor: item.p.pageBg,
                        color: item.p.text,
                        borderColor: `${item.p.text}25`,
                      }}
                    >
                      <p className="text-xs font-bold uppercase tracking-wide">{item.title}</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { label: 'Primary', color: item.p.primary },
                          { label: 'Text', color: item.p.text },
                          { label: 'Section', color: item.p.sectionBg },
                          { label: 'Card', color: item.p.cardBg },
                          { label: 'Footer', color: item.p.footerBg },
                        ].map((sw) => (
                          <span
                            key={sw.label}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono font-semibold"
                            style={{ backgroundColor: item.p.cardBg, borderColor: `${item.p.text}20` }}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-black/15"
                              style={{ backgroundColor: sw.color }}
                            />
                            {sw.label} {sw.color}
                          </span>
                        ))}
                      </div>
                      <p
                        className="text-base font-bold"
                        style={{
                          fontFamily: isBn
                            ? `"${cfg.theme.typography.bnFont}", sans-serif`
                            : `"${cfg.theme.typography.enDisplayFont}", sans-serif`,
                        }}
                      >
                        {cfg.copy.hero.title[previewLang] || cfg.copy.hero.title.en}
                      </p>
                      <span
                        className="inline-block rounded-full px-4 py-1.5 text-xs font-bold"
                        style={{ backgroundColor: item.p.buttonBg, color: item.p.buttonText }}
                      >
                        {cfg.copy.hero.primaryCta[previewLang] || cfg.copy.hero.primaryCta.en}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
