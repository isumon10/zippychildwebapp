import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';

export type StaticPageType = 'about' | 'privacy' | 'terms' | 'contact';

const PILLAR_ICONS = [BookOpen, Sparkles, WifiOff];

export function StaticPage({ type }: { type: StaticPageType }) {
  const { language, t, showToast } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();
  const isBn = language === 'bn';
  const { pages, hero } = effectiveSiteConfig.copy;
  const { social, pageSections } = effectiveSiteConfig;
  const staticCfg = pageSections.staticPages;

  // Contact form state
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
    if (subject.trim().length < 3) {
      setFormError(isBn ? 'অনুগ্রহ করে বার্তার বিষয় লিখুন।' : 'Please enter a subject.');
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

  const resetContactForm = () => {
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setFormError(null);
    setSubmitted(false);
  };

  const currentPageVisible = staticCfg[type]?.visible !== false;

  const pageTitle =
    type === 'about'
      ? staticCfg.about.title[language] || pages.aboutTitle[language] || pages.aboutTitle.en
      : type === 'privacy'
        ? staticCfg.privacy.title[language] || pages.privacyTitle[language] || pages.privacyTitle.en
        : type === 'terms'
          ? staticCfg.terms.title[language] || pages.termsTitle[language] || pages.termsTitle.en
          : staticCfg.contact.title[language] || pages.contactTitle[language] || pages.contactTitle.en;

  const homeLink = effectiveSiteConfig.navigation.headerLinks.find((l) => l.href === '/');
  const homeLabel = homeLink?.label[language] || homeLink?.label.en || t.nav.home;

  const aboutParagraphs = Array.isArray(staticCfg.about.paragraphs)
    ? staticCfg.about.paragraphs
    : [pages.aboutP1, pages.aboutP2];

  return (
    <div lang={language} className="py-10 sm:py-14 transition-colors duration-300">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="zippy-btn zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{homeLabel}</span>
        </a>

        {!currentPageVisible && (
          <section className="mt-6 rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 text-center shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <h1 className="text-2xl font-bold text-[var(--zippy-text)]">{pageTitle}</h1>
            <p className="mt-2 text-base text-[var(--zippy-text)]/75">
              {isBn
                ? 'এই পাতাটি সাময়িকভাবে বন্ধ রাখা হয়েছে।'
                : 'This page is currently hidden from public view.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="zippy-btn-primary mt-5 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              {homeLabel}
            </button>
          </section>
        )}

        {/* ABOUT US PAGE */}
        {currentPageVisible && type === 'about' && (
          <div className="mt-6 space-y-8">
            <section className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-10 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
              <p className="text-sm font-semibold text-[var(--zippy-teal)]">
                {staticCfg.about.eyebrow[language] ||
                  pages.aboutEyebrow[language] ||
                  pages.aboutEyebrow.en}
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-balance text-[var(--zippy-text)]">
                {pageTitle}
              </h1>
              <div className="mt-5 max-w-[65ch] space-y-4 text-base sm:text-[1.09375rem] leading-[1.7] text-[var(--zippy-text)]/90">
                {aboutParagraphs.filter((para) => Boolean((para[language] || para.en || '').trim())).length > 0 ? (
                  aboutParagraphs.map((para, idx) => (
                    <p key={idx}>{para[language] || para.en}</p>
                  ))
                ) : (
                  <p className="rounded-2xl border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-6 text-center text-sm font-medium text-[var(--zippy-text)]/70">
                    {isBn
                      ? 'এই পাতায় এখনো কোনো বিবরণ যুক্ত করা হয়নি। অ্যাডমিন প্যানেল থেকে তথ্য যোগ করুন।'
                      : 'No content added to this page yet. Add details from the Admin panel.'}
                  </p>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/books')}
                  className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.22)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {staticCfg.about.primaryCta[language] ||
                      hero.primaryCta[language] ||
                      hero.primaryCta.en}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/blog')}
                  className="zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-6 py-3 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {staticCfg.about.secondaryCta[language] ||
                      hero.secondaryCta[language] ||
                      hero.secondaryCta.en}
                  </span>
                </button>
              </div>
            </section>

            {staticCfg.about.pillars.length > 0 && (
              <section
                aria-label={isBn ? 'জিপির মূল বৈশিষ্ট্য' : 'Our Core Pillars'}
                className="grid grid-cols-1 gap-5 md:grid-cols-3"
              >
                {staticCfg.about.pillars.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <div
                      key={pillar.id}
                      className="rounded-[26px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]"
                    >
                      <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3EB] dark:bg-slate-800 text-[var(--zippy-primary)]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h2 className="mt-4 text-lg sm:text-xl font-bold text-[var(--zippy-text)]">
                        {pillar.title[language] || pillar.title.en}
                      </h2>
                      <p className="mt-2 text-sm sm:text-base leading-[1.6] text-[var(--zippy-text)]/80">
                        {pillar.description[language] || pillar.description.en}
                      </p>
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {/* CONTACT US PAGE */}
        {currentPageVisible && type === 'contact' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Contact Form */}
            <section
              aria-labelledby="contact-form-heading"
              className="lg:col-span-7 rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]"
            >
              <h1
                id="contact-form-heading"
                className="text-3xl sm:text-4xl font-bold text-[var(--zippy-text)]"
              >
                {pageTitle}
              </h1>
              <p className="zippy-subtitle mt-2 text-base leading-[1.6] text-[var(--zippy-text)]/80">
                {staticCfg.contact.subtitle[language] ||
                  pages.contactSubtitle[language] ||
                  pages.contactSubtitle.en}
              </p>

              {submitted ? (
                <div className="mt-7 rounded-[24px] border-2 border-[#0D6E66]/25 dark:border-teal-500/35 bg-[#E6F4F3]/75 dark:bg-teal-950/40 p-6 sm:p-8 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#0D6E66] text-white">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-xl sm:text-2xl font-bold text-[#331103] dark:text-slate-50">
                    {isBn ? 'আপনার বার্তা পাঠানো হয়েছে!' : 'Message Sent!'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-[44ch] text-base leading-[1.6] text-[#331103]/85 dark:text-slate-200">
                    {isBn
                      ? `ধন্যবাদ, ${name}! আমাদের সম্পাদকীয় দল আপনার বার্তাটি পেয়েছে এবং শীঘ্রই ${email} ঠিকানায় উত্তর পাঠাবে।`
                      : `Thank you, ${name}! Our editorial team has received your note and will reply to ${email} soon.`}
                  </p>
                  <button
                    type="button"
                    onClick={resetContactForm}
                    className="zippy-btn-secondary mt-6 inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-500 px-5 py-2.5 text-[15px] font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer"
                  >
                    <span>{isBn ? 'আরেকটি বার্তা পাঠান' : 'Send Another Message'}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="mt-6 space-y-4" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-semibold text-[var(--zippy-text)]"
                      >
                        {isBn ? 'আপনার নাম' : 'Name'}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={isBn ? 'যেমন: ফারহানা আহমেদ' : 'e.g. Farhana Ahmed'}
                        className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-2.5 text-base text-[#331103] dark:text-slate-100 focus:border-[var(--zippy-primary)] focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-semibold text-[var(--zippy-text)]"
                      >
                        {isBn ? 'ইমেইল' : 'Email'}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-2.5 text-base text-[#331103] dark:text-slate-100 focus:border-[var(--zippy-primary)] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-sm font-semibold text-[var(--zippy-text)]"
                    >
                      {isBn ? 'বিষয়' : 'Subject'}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={
                        isBn
                          ? 'যেমন: গল্পের বই বা স্কুল লাইব্রেরি প্রসঙ্গে'
                          : 'e.g. Story suggestion or school inquiry'
                      }
                      className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-2.5 text-base text-[#331103] dark:text-slate-100 focus:border-[var(--zippy-primary)] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-semibold text-[var(--zippy-text)]"
                    >
                      {isBn ? 'আপনার বার্তা' : 'Message'}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        isBn
                          ? 'আপনার কথা বা প্রশ্নটি এখানে লিখুন...'
                          : 'Write your message or question here...'
                      }
                      className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-3 text-base text-[#331103] dark:text-slate-100 focus:border-[var(--zippy-primary)] focus:outline-none transition-colors"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-200"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-base font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.22)] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {staticCfg.contact.sendMessageBtn[language] ||
                          staticCfg.contact.sendMessageBtn.en}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Right: Official Email & Community Channels */}
            <aside className="lg:col-span-5 space-y-5">
              <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F4F3] dark:bg-teal-950/70 text-[var(--zippy-teal)]">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-[var(--zippy-text)]">
                  {staticCfg.contact.officialEmailHeading[language] ||
                    staticCfg.contact.officialEmailHeading.en}
                </h2>
                <p className="mt-1.5 text-sm sm:text-base leading-[1.6] text-[var(--zippy-text)]/80">
                  {staticCfg.contact.officialEmailDesc[language] ||
                    staticCfg.contact.officialEmailDesc.en}
                </p>
                <a
                  href={`mailto:${social.officialEmail || 'hello@zippystorybooks.com'}`}
                  className="mt-3 inline-block text-base font-bold text-[var(--zippy-primary)] underline-offset-4 hover:underline break-all"
                >
                  {social.officialEmail || 'hello@zippystorybooks.com'}
                </a>
              </div>

              <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]">
                <h2 className="text-xl font-bold text-[var(--zippy-text)]">
                  {social.communityHeading[language] || social.communityHeading.en}
                </h2>
                <p className="mt-1.5 text-sm sm:text-base leading-[1.6] text-[var(--zippy-text)]/80">
                  {staticCfg.contact.communityDesc[language] ||
                    staticCfg.contact.communityDesc.en}
                </p>
                <div className="mt-4 space-y-3">
                  {social.youtube.enabled && social.youtube.url && (
                    <a
                      href={social.youtube.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-2xl border border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] px-4 py-3 text-base font-semibold text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors"
                    >
                      <span>{social.youtube.label[language] || social.youtube.label.en}</span>
                      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                  {social.facebook.enabled && social.facebook.url && (
                    <a
                      href={social.facebook.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-2xl border border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] px-4 py-3 text-base font-semibold text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors"
                    >
                      <span>{social.facebook.label[language] || social.facebook.label.en}</span>
                      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                  {social.extraLinks
                    .filter((item) => item.enabled !== false && item.url)
                    .map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-2xl border border-[#331103]/15 dark:border-slate-600 bg-[var(--zippy-page-bg)] px-4 py-3 text-base font-semibold text-[var(--zippy-text)] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors"
                      >
                        <span>{item.label[language] || item.label.en || item.url}</span>
                        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* PRIVACY POLICY & TERMS OF USE */}
        {currentPageVisible && (type === 'privacy' || type === 'terms') && (
          <section className="mt-6 rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-6 sm:p-10 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--zippy-teal)]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {(type === 'privacy'
                  ? staticCfg.privacy.lastUpdatedBadge
                  : staticCfg.terms.lastUpdatedBadge)[language] ||
                  (type === 'privacy'
                    ? staticCfg.privacy.lastUpdatedBadge.en
                    : staticCfg.terms.lastUpdatedBadge.en)}
              </span>
            </div>

            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-[var(--zippy-text)]">
              {pageTitle}
            </h1>

            <div className="mt-7 max-w-[68ch] space-y-8 text-base sm:text-[1.0625rem] leading-[1.7] text-[var(--zippy-text)]/90">
              {(type === 'privacy'
                ? staticCfg.privacy.sections
                : staticCfg.terms.sections
              ).length > 0 ? (
                (type === 'privacy'
                  ? staticCfg.privacy.sections
                  : staticCfg.terms.sections
                ).map((sec) => (
                  <section key={sec.id} className="space-y-2.5">
                    <h2 className="text-xl font-bold text-[var(--zippy-text)]">
                      {sec.heading[language] || sec.heading.en}
                    </h2>
                    {sec.paragraphs.map((para, pIdx) => (
                      <p key={pIdx}>{para[language] || para.en}</p>
                    ))}
                  </section>
                ))
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[#331103]/15 dark:border-slate-700 bg-[var(--zippy-page-bg)] p-8 text-center">
                  <p className="text-base font-semibold text-[var(--zippy-text)]">
                    {isBn ? 'এই পাতায় এখনো কোনো তথ্য যুক্ত করা হয়নি' : 'No content added to this page yet'}
                  </p>
                  <p className="mt-1 text-sm text-[var(--zippy-text)]/70">
                    {isBn
                      ? 'অ্যাডমিন প্যানেল থেকে অনুচ্ছেদ ও নীতিমালা যুক্ত করুন।'
                      : 'Add policy sections from the Admin panel.'}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
