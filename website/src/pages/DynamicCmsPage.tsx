import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { DynamicCmsPage as DynamicCmsPageData } from '../types/siteConfig';
import { apiUrl } from '../utils/api';

export function DynamicCmsPage({ slug }: { slug: string }) {
  const { language, t, showToast } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();
  const isBn = language === 'bn';

  // Normalize slug (e.g. /page/about -> about, /about -> about)
  const cleanSlug = slug.replace(/^\/page\//, '').replace(/^\//, '');
  const [pageData, setPageData] = useState<DynamicCmsPageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    const controller = new AbortController();
    setPageData(null);
    setIsLoading(true);
    fetch(apiUrl(`/api/cms/pages/${encodeURIComponent(cleanSlug)}`), {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const payload = (await res.json()) as
          | DynamicCmsPageData
          | { page?: DynamicCmsPageData };
        return 'page' in payload ? payload.page || null : payload;
      })
      .then((page) => {
        if (!controller.signal.aborted) setPageData(page);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPageData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [cleanSlug]);

  // Contact form state if contact page
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError(isBn ? 'অনুগ্রহ করে আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setFormError(
        isBn ? 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন।' : 'Please enter a valid email address.'
      );
      return;
    }
    if (message.trim().length < 10) {
      setFormError(
        isBn
          ? 'অনুগ্রহ করে অন্তত ১০ অক্ষরের বিস্তারিত বার্তা লিখুন।'
          : 'Please write a message of at least 10 characters.'
      );
      return;
    }

    setSubmitted(true);
    showToast(
      isBn
        ? 'আপনার বার্তা সফলভাবে পাঠানো হয়েছে! আমরা শীঘ্রই উত্তর দেব।'
        : 'Thank you! Your message has been sent to our editorial team.'
    );
  };

  const homeLink = effectiveSiteConfig.navigation.headerLinks.find((l) => l.href === '/');
  const homeLabel = homeLink?.label[language] || homeLink?.label.en || t.nav.home;

  if (isLoading) return null;

  if (!pageData) {
    return (
      <div className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-lg rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 sm:p-12 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF3EB] dark:bg-slate-800 text-[var(--zippy-primary)]">
            <BookOpen className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[var(--zippy-text)]">
            {isBn ? 'পাতাটি খুঁজে পাওয়া যায়নি' : 'Page Not Found'}
          </h1>
          <p className="mt-2 text-base text-[var(--zippy-text)]/75">
            {isBn
              ? 'আপনি যে পাতাটি খুঁজছেন তা মুছে ফেলা হয়েছে অথবা এর ঠিকানা পরিবর্তন হয়েছে।'
              : 'The page you are looking for does not exist or may have been removed.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="zippy-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{homeLabel}</span>
          </button>
        </div>
      </div>
    );
  }

  const titleText = pageData.title[language] || pageData.title.en;
  const subtitleText = pageData.subtitle ? (pageData.subtitle[language] || pageData.subtitle.en) : '';
  const fullContentText = pageData.fullContent
    ? (pageData.fullContent[language] || pageData.fullContent.en || '').trim()
    : '';
  const hasStructuredSections = Array.isArray(pageData.sections) && pageData.sections.length > 0;

  return (
    <div lang={language} className="py-10 sm:py-14 transition-colors duration-300">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="zippy-btn zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{homeLabel}</span>
        </a>

        <article className="mt-6 rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-10 lg:p-12 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
          <header className="border-b border-[#331103]/10 dark:border-slate-700/80 pb-6">
            <h1 className="text-3xl sm:text-4xl font-bold text-balance text-[var(--zippy-text)]">
              {titleText}
            </h1>
            {subtitleText && (
              <p className="mt-3 max-w-[65ch] text-lg font-normal leading-[1.65] text-[var(--zippy-text)]/80">
                {subtitleText}
              </p>
            )}
            {pageData.lastUpdated && (
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFF3EB] dark:bg-slate-800 px-3.5 py-1 text-xs font-semibold text-[var(--zippy-primary)] tabular-nums">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{pageData.lastUpdated}</span>
              </div>
            )}
          </header>

          <div className="mt-8 space-y-8">
            {fullContentText && (
              <div className="space-y-4 text-base sm:text-[1.09375rem] leading-[1.75] text-[var(--zippy-text)]/90">
                {fullContentText
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p key={`full-${idx}`} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
              </div>
            )}

            {!hasStructuredSections && !fullContentText && cleanSlug !== 'contact' && (
              <div className="rounded-2xl border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[var(--zippy-primary)]/70" aria-hidden="true" />
                <p className="mt-3 text-base font-semibold text-[var(--zippy-text)]">
                  {isBn ? 'এই পাতায় এখনো কোনো তথ্য যুক্ত করা হয়নি' : 'No content added to this page yet'}
                </p>
                <p className="mt-1.5 text-sm text-[var(--zippy-text)]/70">
                  {isBn
                    ? 'অ্যাডমিন প্যানেলের "ফুটার ও তথ্য পাতা" থেকে যেকোনো সময় লেখা ও সেকশন যুক্ত করুন।'
                    : 'Add paragraphs or structured sections from Admin → Footer Pages.'}
                </p>
              </div>
            )}

            {pageData.sections.map((sec: any) => {
              const secHeading = sec.heading ? (sec.heading[language] || sec.heading.en) : '';
              const secBody = sec.body ? (sec.body[language] || sec.body.en) : '';

              if (sec.type === 'paragraph') {
                return (
                  <section key={sec.id} className="space-y-3">
                    {secHeading && (
                      <h2 className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
                        {secHeading}
                      </h2>
                    )}
                    {secBody && (
                      <p className="text-base sm:text-[1.09375rem] leading-[1.75] text-[var(--zippy-text)]/90">
                        {secBody}
                      </p>
                    )}
                  </section>
                );
              }

              if (sec.type === 'bullet_list') {
                return (
                  <section key={sec.id} className="space-y-3">
                    {secHeading && (
                      <h2 className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
                        {secHeading}
                      </h2>
                    )}
                    {secBody && (
                      <p className="text-base leading-[1.7] text-[var(--zippy-text)]/85">
                        {secBody}
                      </p>
                    )}
                    {sec.items && sec.items.length > 0 && (
                      <ul className="mt-3 space-y-2.5 text-base leading-[1.65] text-[var(--zippy-text)]/90">
                        {sec.items.map((item: any, i: number) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--zippy-primary)]" />
                            <span>{item[language] || item.en}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              }

              if (sec.type === 'faq_qa') {
                return (
                  <section
                    key={sec.id}
                    className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-5 sm:p-6"
                  >
                    <div className="flex items-start gap-3">
                      <HelpCircle className="h-5 w-5 shrink-0 text-[var(--zippy-teal)] mt-1" />
                      <div>
                        <h2 className="text-lg sm:text-xl font-bold text-[var(--zippy-text)]">
                          {secHeading}
                        </h2>
                        {secBody && (
                          <p className="mt-2 text-base leading-[1.65] text-[var(--zippy-text)]/85">
                            {secBody}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>
                );
              }

              if (sec.type === 'callout') {
                return (
                  <section
                    key={sec.id}
                    className="rounded-2xl border-2 border-[var(--zippy-primary)]/30 bg-[#FFF8F2] dark:bg-[#1D2845] p-6 sm:p-8"
                  >
                    <div className="flex items-center gap-2 text-lg font-bold text-[var(--zippy-text)] dark:text-slate-50">
                      <Mail className="h-5 w-5 text-[var(--zippy-primary)]" />
                      <h2>{secHeading}</h2>
                    </div>
                    {secBody && (
                      <p className="mt-3 text-base sm:text-lg leading-[1.65] text-[var(--zippy-text)]/90 dark:text-slate-200">
                        {secBody}
                      </p>
                    )}
                  </section>
                );
              }

              return (
                <section key={sec.id} className="space-y-3">
                  {secHeading && (
                    <h2 className="text-xl sm:text-2xl font-bold text-[var(--zippy-text)]">
                      {secHeading}
                    </h2>
                  )}
                  {secBody && (
                    <p className="text-base sm:text-[1.09375rem] leading-[1.75] text-[var(--zippy-text)]/90">
                      {secBody}
                    </p>
                  )}
                </section>
              );
            })}

            {cleanSlug === 'contact' && (
              <div className="mt-8 rounded-3xl border border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-6 sm:p-8">
                <h3 className="text-xl font-bold text-[var(--zippy-text)]">
                  {isBn ? 'আমাদের সরাসরি বার্তা পাঠান' : 'Send us a Message'}
                </h3>
                {submitted ? (
                  <div className="mt-4 rounded-2xl bg-[#E6F4F3] dark:bg-teal-950/80 p-6 text-center">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--zippy-teal)]" />
                    <p className="mt-2 text-base font-bold text-[#0D6E66] dark:text-teal-300">
                      {isBn ? 'বার্তা সফলভাবে পাঠানো হয়েছে!' : 'Message Sent Successfully!'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="zippy-btn-primary mt-4 rounded-full px-5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {isBn ? 'আরেকটি বার্তা পাঠান' : 'Send Another'}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="mt-4 space-y-4">
                    {formError && (
                      <div className="rounded-xl bg-red-50 dark:bg-red-950/50 p-3 text-sm font-medium text-red-600 dark:text-red-300">
                        {formError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-[var(--zippy-text)]/80">
                          {isBn ? 'আপনার নাম' : 'Your Name'}
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={isBn ? 'যেমন: রাফি আহমেদ' : 'e.g. Sarah Ahmed'}
                          className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-[var(--zippy-text)] dark:text-white focus:border-[var(--zippy-primary)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[var(--zippy-text)]/80">
                          {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-[var(--zippy-text)] dark:text-white focus:border-[var(--zippy-primary)] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--zippy-text)]/80">
                        {isBn ? 'বিষয়' : 'Subject'}
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder={isBn ? 'মতামত বা প্রশ্ন...' : 'Feedback or question...'}
                        className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-[var(--zippy-text)] dark:text-white focus:border-[var(--zippy-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--zippy-text)]/80">
                        {isBn ? 'আপনার বার্তা' : 'Message'}
                      </label>
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={isBn ? 'আপনার বার্তা এখানে লিখুন...' : 'Write your message here...'}
                        className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-[var(--zippy-text)] dark:text-white focus:border-[var(--zippy-primary)] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-sm cursor-pointer"
                    >
                      <Mail className="h-4 w-4" />
                      <span>{isBn ? 'বার্তা পাঠান' : 'Send Message'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
