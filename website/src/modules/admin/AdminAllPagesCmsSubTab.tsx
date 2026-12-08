import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  FileEdit,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Language, LocalizedText } from '../../types/book';
import {
  CmsPageKey,
  CustomContentBlock,
  FeatureCardBlock,
  OfflineStepBlock,
  PolicySectionBlock,
  SiteConfig,
  SitePageSectionsConfig,
} from '../../types/siteConfig';

interface AdminAllPagesCmsSubTabProps {
  language: Language;
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  canWrite: boolean;
}

function makeBlockId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const PAGE_SELECTOR_OPTIONS: {
  key: CmsPageKey;
  label: LocalizedText;
  routeHint: string;
}[] = [
  {
    key: 'landing',
    label: { en: 'Landing Page (All Sections & Footer)', bn: 'ল্যান্ডিং পেজ (সব সেকশন ও ফুটার)' },
    routeHint: '/',
  },
  {
    key: 'catalog',
    label: { en: 'Explore Books Page', bn: 'গল্পের বই পেজ (Catalog)' },
    routeHint: '/books',
  },
  {
    key: 'series',
    label: { en: 'Story Series Page', bn: 'গল্পের সিরিজ পেজ' },
    routeHint: '/series',
  },
  {
    key: 'bookDetail',
    label: { en: 'Book Detail Page', bn: 'বইয়ের বিস্তারিত পেজ' },
    routeHint: '/books/:slug',
  },
  {
    key: 'blog',
    label: { en: 'Articles / Blog Page', bn: 'আর্টিকেল ও ব্লগ পেজ' },
    routeHint: '/blog',
  },
  {
    key: 'shelfProfile',
    label: { en: 'My Shelf & User Profile Pages', bn: 'মাই শেলফ ও প্রোফাইল পেজ' },
    routeHint: '/my-shelf, /profile',
  },
  {
    key: 'staticPages',
    label: {
      en: 'Static Pages (About, Contact, Privacy, Terms)',
      bn: 'স্ট্যাটিক পেজ (আমাদের সম্পর্কে, যোগাযোগ, নীতি ও শর্তাবলি)',
    },
    routeHint: '/about, /contact, /privacy, /terms',
  },
];

export function AdminAllPagesCmsSubTab({
  language,
  draft,
  setDraft,
  canWrite,
}: AdminAllPagesCmsSubTabProps) {
  const isBn = language === 'bn';
  const [selectedPage, setSelectedPage] = useState<CmsPageKey>('landing');
  const ps = draft.pageSections;

  const updatePageSections = (updater: (prev: SitePageSectionsConfig) => SitePageSectionsConfig) => {
    setDraft((prev) => ({
      ...prev,
      pageSections: updater(prev.pageSections),
    }));
  };

  const renderField = (
    label: string,
    value: LocalizedText,
    onChange: (next: LocalizedText) => void,
    multiline = false
  ) => (
    <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/55 dark:bg-slate-900/50 p-3 space-y-2">
      <p className="text-xs font-bold text-[#331103] dark:text-slate-100">{label}</p>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
            English
          </label>
          {multiline ? (
            <textarea
              rows={3}
              disabled={!canWrite}
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
            />
          ) : (
            <input
              type="text"
              disabled={!canWrite}
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
            />
          )}
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
            বাংলা (Bangla)
          </label>
          {multiline ? (
            <textarea
              rows={3}
              disabled={!canWrite}
              value={value.bn}
              onChange={(e) => onChange({ ...value, bn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
            />
          ) : (
            <input
              type="text"
              disabled={!canWrite}
              value={value.bn}
              onChange={(e) => onChange({ ...value, bn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
            />
          )}
        </div>
      </div>
    </div>
  );

  const renderSectionCard = (
    title: string,
    visible: boolean | undefined,
    onToggleVisible: ((next: boolean) => void) | null,
    children: React.ReactNode
  ) => (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-colors ${
        visible === false
          ? 'border-dashed border-[#331103]/25 dark:border-slate-600 bg-slate-50/75 dark:bg-slate-900/50 opacity-85'
          : 'border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#331103]/10 dark:border-slate-700 pb-2.5">
        <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">{title}</h4>
        {onToggleVisible && typeof visible === 'boolean' && (
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => onToggleVisible(!visible)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold whitespace-nowrap ${
              visible
                ? 'border-[#0D6E66]/30 bg-[#E6F4F3] text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-300'
                : 'border-slate-300 bg-slate-200 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {visible ? (
              <Eye className="h-3 w-3" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3 w-3" aria-hidden="true" />
            )}
            <span>
              {visible ? (isBn ? 'দৃশ্যমান (Show)' : 'Visible (Show)') : isBn ? 'লুকানো (Hide)' : 'Hidden'}
            </span>
          </button>
        )}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );

  const renderCustomBlocksEditor = (
    title: string,
    blocks: CustomContentBlock[],
    onChange: (next: CustomContentBlock[]) => void
  ) => (
    <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">{title}</h4>
          <p className="text-[11px] text-[#331103]/65 dark:text-slate-400">
            {isBn
              ? 'যেকোনো নতুন অনুচ্ছেদ, ঘোষণা বা বাটনসহ কন্টেন্ট কার্ড যোগ বা ডিলিট করুন।'
              : 'Add or delete extra bilingual content cards, announcements, or CTA blocks on this page.'}
          </p>
        </div>
        <button
          type="button"
          disabled={!canWrite}
          onClick={() =>
            onChange([
              ...blocks,
              {
                id: makeBlockId('blk'),
                badge: { en: 'Parent Note', bn: 'অভিভাবকদের জন্য' },
                heading: { en: 'New Section Heading', bn: 'নতুন সেকশন শিরোনাম' },
                body: {
                  en: 'Write a warm, helpful bilingual paragraph for families.',
                  bn: 'অভিভাবক ও শিশুদের জন্য দরকারি বাংলা অনুচ্ছেদ এখানে লিখুন।',
                },
                ctaLabel: { en: 'Explore Books', bn: 'গল্পের বই দেখুন' },
                ctaHref: '/books',
              },
            ])
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isBn ? 'কন্টেন্ট ব্লক যোগ' : 'Add Content Block'}</span>
        </button>
      </div>

      {blocks.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#331103]/20 dark:border-slate-700 p-3 text-xs text-[#331103]/65 dark:text-slate-400">
          {isBn
            ? 'এখনো কোনো অতিরিক্ত কন্টেন্ট ব্লক যুক্ত করা হয়নি।'
            : 'No custom content blocks added yet.'}
        </p>
      ) : (
        <div className="space-y-3">
          {blocks.map((block, idx) => (
            <div
              key={block.id}
              className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#FF5D1E]">
                  {isBn ? `ব্লক #${idx + 1}` : `Block #${idx + 1}`}
                </span>
                <button
                  type="button"
                  disabled={!canWrite}
                  onClick={() => onChange(blocks.filter((_, i) => i !== idx))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>{isBn ? 'মুছুন' : 'Delete'}</span>
                </button>
              </div>
              {renderField(
                isBn ? 'ব্যাজ / আইব্রো (ঐচ্ছিক)' : 'Badge / Eyebrow (Optional)',
                block.badge || { en: '', bn: '' },
                (next) => {
                  const copy = [...blocks];
                  copy[idx] = { ...copy[idx], badge: next };
                  onChange(copy);
                }
              )}
              {renderField(isBn ? 'শিরোনাম' : 'Heading', block.heading, (next) => {
                const copy = [...blocks];
                copy[idx] = { ...copy[idx], heading: next };
                onChange(copy);
              })}
              {renderField(
                isBn ? 'মূল অনুচ্ছেদ' : 'Paragraph Body',
                block.body,
                (next) => {
                  const copy = [...blocks];
                  copy[idx] = { ...copy[idx], body: next };
                  onChange(copy);
                },
                true
              )}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                <input
                  type="text"
                  disabled={!canWrite}
                  value={block.ctaLabel?.en || ''}
                  onChange={(e) => {
                    const copy = [...blocks];
                    copy[idx] = {
                      ...copy[idx],
                      ctaLabel: {
                        en: e.target.value,
                        bn: copy[idx].ctaLabel?.bn || '',
                      },
                    };
                    onChange(copy);
                  }}
                  placeholder="Button Label (EN)"
                  className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                />
                <input
                  type="text"
                  disabled={!canWrite}
                  value={block.ctaLabel?.bn || ''}
                  onChange={(e) => {
                    const copy = [...blocks];
                    copy[idx] = {
                      ...copy[idx],
                      ctaLabel: {
                        en: copy[idx].ctaLabel?.en || '',
                        bn: e.target.value,
                      },
                    };
                    onChange(copy);
                  }}
                  placeholder="বাটন লেখা (BN)"
                  className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                />
                <input
                  type="text"
                  disabled={!canWrite}
                  value={block.ctaHref || ''}
                  onChange={(e) => {
                    const copy = [...blocks];
                    copy[idx] = { ...copy[idx], ctaHref: e.target.value };
                    onChange(copy);
                  }}
                  placeholder="/books or https://..."
                  className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const selectedMeta = PAGE_SELECTOR_OPTIONS.find((p) => p.key === selectedPage)!;

  return (
    <div className="space-y-6">
      {/* Page Selector Dropdown + Quick Segmented Selector */}
      <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
              <FileEdit className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
              <span>
                {isBn
                  ? 'সব পেজ ও সেকশন এডিটর (Dynamic CMS)'
                  : 'All-Pages Section & Text Editor'}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-[#331103]/70 dark:text-slate-400">
              {isBn
                ? 'পেজ নির্বাচন করে যেকোনো সেকশনের হেডিং, অনুচ্ছেদ, ব্যাজ, বাটন ও দৃশ্যমানতা (Show/Hide) পরিবর্তন করুন।'
                : 'Select any frontend page to edit headings, subtitles, paragraphs, badges, buttons, add/delete blocks, or toggle section visibility.'}
            </p>
          </div>

          <div className="flex items-center gap-2 min-w-[260px]">
            <label htmlFor="cms-page-selector" className="sr-only">
              Select Page
            </label>
            <select
              id="cms-page-selector"
              value={selectedPage}
              onChange={(e) => setSelectedPage(e.target.value as CmsPageKey)}
              className="w-full rounded-xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:outline-none"
            >
              {PAGE_SELECTOR_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label[language] || opt.label.en}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#331103]/10 dark:border-slate-700 pt-2.5 text-[11px] text-[#331103]/70 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#0D6E66] dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {isBn
              ? 'পরিবর্তন করার সাথে সাথেই লাইভ সাইটে প্রিভিউ আপডেট হয়; স্থায়ী করতে Save/Publish করুন।'
              : 'Changes preview live immediately across customer routes; Save Draft or Publish to persist.'}
          </span>
          <span className="font-mono font-semibold text-[#331103]/75 dark:text-slate-300">
            Route: {selectedMeta.routeHint}
          </span>
        </div>
      </div>

      {/* 1. LANDING PAGE */}
      {selectedPage === 'landing' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. হিরো ব্যানার ব্যাজ ও দৃশ্যমানতা' : '1. Hero Section Visibility & Feature Badges',
            ps.landing.hero.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: { ...prev.landing, hero: { ...prev.landing.hero, visible: vis } },
              })),
            <>
              <p className="text-[11px] text-[#331103]/65 dark:text-slate-400">
                {isBn
                  ? 'হিরো ছবি, স্লাইড, মূল শিরোনাম ও বাটন এডিট করতে "৩. হিরো ব্যানার ও মিডিয়া" ট্যাব ব্যবহার করুন।'
                  : 'Edit hero images, carousel slides, headings, and CTAs in Tab 3 (Hero Banner & Media).'}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {renderField(
                  isBn ? 'ব্যাজ ১ (গল্পের ছবি)' : 'Badge 1 (Illustrations)',
                  ps.landing.hero.badgeIllustrated,
                  (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, hero: { ...prev.copy.hero, badgeIllustrated: next } },
                      pageSections: {
                        ...prev.pageSections,
                        landing: {
                          ...prev.pageSections.landing,
                          hero: { ...prev.pageSections.landing.hero, badgeIllustrated: next },
                        },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'ব্যাজ ২ (গল্পের অডিও)' : 'Badge 2 (Story Audio)',
                  ps.landing.hero.badgeSound,
                  (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, hero: { ...prev.copy.hero, badgeSound: next } },
                      pageSections: {
                        ...prev.pageSections,
                        landing: {
                          ...prev.pageSections.landing,
                          hero: { ...prev.pageSections.landing.hero, badgeSound: next },
                        },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'ব্যাজ ৩ (ডার্ক মোড)' : 'Badge 3 (Dark Mode)',
                  ps.landing.hero.badgeBedtime,
                  (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, hero: { ...prev.copy.hero, badgeBedtime: next } },
                      pageSections: {
                        ...prev.pageSections,
                        landing: {
                          ...prev.pageSections.landing,
                          hero: { ...prev.pageSections.landing.hero, badgeBedtime: next },
                        },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn
              ? '২. Continue Reading সেকশন (লগইনকৃত ইউজারের জন্য)'
              : '2. Continue Reading Section (Signed-in Readers)',
            ps.landing.continueReading.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  continueReading: { ...prev.landing.continueReading, visible: vis },
                },
              })),
            <>
              {renderField(
                isBn ? 'স্বাগতম বাক্য' : 'Cheerful Greeting Prefix',
                ps.landing.continueReading.cheerfulGreeting,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      continueReading: { ...prev.landing.continueReading, cheerfulGreeting: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সেকশন শিরোনাম' : 'Section Title',
                ps.landing.continueReading.title,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      continueReading: { ...prev.landing.continueReading, title: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.landing.continueReading.subtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      continueReading: { ...prev.landing.continueReading, subtitle: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'বাটন লেখা' : 'Resume Button Label',
                ps.landing.continueReading.resumeBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      continueReading: { ...prev.landing.continueReading, resumeBtn: next },
                    },
                  }))
              )}
            </>
          )}

          {renderSectionCard(
            isBn
              ? '৩. মাই শেলফ প্রোমো ব্যানার (ঐচ্ছিক সেকশন)'
              : '3. My Shelf Promo Banner (Optional Spotlight)',
            ps.landing.myShelfPromo.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  myShelfPromo: { ...prev.landing.myShelfPromo, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'আইব্রো ব্যাজ' : 'Eyebrow', ps.landing.myShelfPromo.eyebrow, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  landing: {
                    ...prev.landing,
                    myShelfPromo: { ...prev.landing.myShelfPromo, eyebrow: next },
                  },
                }))
              )}
              {renderField(isBn ? 'শিরোনাম' : 'Heading', ps.landing.myShelfPromo.title, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  landing: {
                    ...prev.landing,
                    myShelfPromo: { ...prev.landing.myShelfPromo, title: next },
                  },
                }))
              )}
              {renderField(
                isBn ? 'বিবরণ' : 'Subtitle',
                ps.landing.myShelfPromo.subtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      myShelfPromo: { ...prev.landing.myShelfPromo, subtitle: next },
                    },
                  })),
                true
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'প্রাইমারি বাটন' : 'Primary CTA',
                  ps.landing.myShelfPromo.primaryCta,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        myShelfPromo: { ...prev.landing.myShelfPromo, primaryCta: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'সেকেন্ডারি বাটন' : 'Secondary CTA',
                  ps.landing.myShelfPromo.secondaryCta,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        myShelfPromo: { ...prev.landing.myShelfPromo, secondaryCta: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '৪. ফিচার কার্ড সেকশন' : '4. Features Section & Dynamic Cards',
            ps.landing.features.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: { ...prev.landing, features: { ...prev.landing.features, visible: vis } },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Section Title', ps.landing.features.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, featureTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      features: { ...prev.pageSections.landing.features, title: next },
                    },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Section Subtitle',
                ps.landing.features.subtitle,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: {
                      ...prev.copy,
                      sections: { ...prev.copy.sections, featureSubtitle: next },
                    },
                    pageSections: {
                      ...prev.pageSections,
                      landing: {
                        ...prev.pageSections.landing,
                        features: { ...prev.pageSections.landing.features, subtitle: next },
                      },
                    },
                  })),
                true
              )}
              {renderField(
                isBn ? 'সব গল্প বাটন' : 'View All Button',
                ps.landing.features.viewAllBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      features: { ...prev.landing.features, viewAllBtn: next },
                    },
                  }))
              )}

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                    {isBn
                      ? `ফিচার কার্ডসমূহ (${ps.landing.features.cards.length}টি)`
                      : `Feature Cards (${ps.landing.features.cards.length})`}
                  </p>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      updatePageSections((prev) => ({
                        ...prev,
                        landing: {
                          ...prev.landing,
                          features: {
                            ...prev.landing.features,
                            cards: [
                              ...prev.landing.features.cards,
                              {
                                id: makeBlockId('feat'),
                                title: { en: 'New Feature Card', bn: 'নতুন ফিচার কার্ড' },
                                description: {
                                  en: 'Describe how parents and children enjoy this feature.',
                                  bn: 'অভিভাবক ও শিশুরা কীভাবে এটি ব্যবহার করবে তা লিখুন।',
                                },
                                buttonLabel: { en: 'Explore', bn: 'ঘুরে দেখুন' },
                                action: 'link',
                                href: '/books',
                              },
                            ],
                          },
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'ফিচার কার্ড যোগ' : 'Add Feature Card'}</span>
                  </button>
                </div>

                {ps.landing.features.cards.map((card: FeatureCardBlock, idx: number) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#FF5D1E]">
                        {isBn ? `কার্ড #${idx + 1}` : `Card #${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          disabled={!canWrite}
                          value={card.action}
                          onChange={(e) => {
                            const copy = [...ps.landing.features.cards];
                            copy[idx] = {
                              ...copy[idx],
                              action: e.target.value as FeatureCardBlock['action'],
                            };
                            updatePageSections((prev) => ({
                              ...prev,
                              landing: {
                                ...prev.landing,
                                features: { ...prev.landing.features, cards: copy },
                              },
                            }));
                          }}
                          className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-[11px]"
                        >
                          <option value="books">Action: Explore Books</option>
                          <option value="reader">Action: Open Story</option>
                          <option value="bedtime">Action: Toggle Dark Mode</option>
                          <option value="link">Action: Custom Route</option>
                        </select>
                        <button
                          type="button"
                          disabled={!canWrite || ps.landing.features.cards.length <= 1}
                          onClick={() =>
                            updatePageSections((prev) => ({
                              ...prev,
                              landing: {
                                ...prev.landing,
                                features: {
                                  ...prev.landing.features,
                                  cards: prev.landing.features.cards.filter((_, i) => i !== idx),
                                },
                              },
                            }))
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 disabled:opacity-35"
                          aria-label="Delete feature card"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {renderField(isBn ? 'কার্ড শিরোনাম' : 'Card Title', card.title, (next) => {
                      const copy = [...ps.landing.features.cards];
                      copy[idx] = { ...copy[idx], title: next };
                      updatePageSections((prev) => ({
                        ...prev,
                        landing: {
                          ...prev.landing,
                          features: { ...prev.landing.features, cards: copy },
                        },
                      }));
                    })}
                    {renderField(
                      isBn ? 'কার্ড বিবরণ' : 'Card Description',
                      card.description,
                      (next) => {
                        const copy = [...ps.landing.features.cards];
                        copy[idx] = { ...copy[idx], description: next };
                        updatePageSections((prev) => ({
                          ...prev,
                          landing: {
                            ...prev.landing,
                            features: { ...prev.landing.features, cards: copy },
                          },
                        }));
                      },
                      true
                    )}
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                      <input
                        type="text"
                        disabled={!canWrite}
                        value={card.buttonLabel.en}
                        onChange={(e) => {
                          const copy = [...ps.landing.features.cards];
                          copy[idx] = {
                            ...copy[idx],
                            buttonLabel: { ...copy[idx].buttonLabel, en: e.target.value },
                          };
                          updatePageSections((prev) => ({
                            ...prev,
                            landing: {
                              ...prev.landing,
                              features: { ...prev.landing.features, cards: copy },
                            },
                          }));
                        }}
                        placeholder="Button EN"
                        className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        disabled={!canWrite}
                        value={card.buttonLabel.bn}
                        onChange={(e) => {
                          const copy = [...ps.landing.features.cards];
                          copy[idx] = {
                            ...copy[idx],
                            buttonLabel: { ...copy[idx].buttonLabel, bn: e.target.value },
                          };
                          updatePageSections((prev) => ({
                            ...prev,
                            landing: {
                              ...prev.landing,
                              features: { ...prev.landing.features, cards: copy },
                            },
                          }));
                        }}
                        placeholder="বাটন (BN)"
                        className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla"
                      />
                      <input
                        type="text"
                        disabled={!canWrite}
                        value={card.href}
                        onChange={(e) => {
                          const copy = [...ps.landing.features.cards];
                          copy[idx] = { ...copy[idx], href: e.target.value };
                          updatePageSections((prev) => ({
                            ...prev,
                            landing: {
                              ...prev.landing,
                              features: { ...prev.landing.features, cards: copy },
                            },
                          }));
                        }}
                        placeholder="/books"
                        className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '৫. অফলাইনে মাই শেলফ কীভাবে কাজ করে' : '5. Offline How It Works Section & Steps',
            ps.landing.offline.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: { ...prev.landing, offline: { ...prev.landing.offline, visible: vis } },
              })),
            <>
              {renderField(isBn ? 'আইব্রো' : 'Eyebrow', ps.landing.offline.eyebrow, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, offlineEyebrow: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      offline: { ...prev.pageSections.landing.offline, eyebrow: next },
                    },
                  },
                }))
              )}
              {renderField(isBn ? 'শিরোনাম' : 'Title', ps.landing.offline.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, offlineTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      offline: { ...prev.pageSections.landing.offline, title: next },
                    },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.landing.offline.subtitle,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: {
                      ...prev.copy,
                      sections: { ...prev.copy.sections, offlineSubtitle: next },
                    },
                    pageSections: {
                      ...prev.pageSections,
                      landing: {
                        ...prev.pageSections.landing,
                        offline: { ...prev.pageSections.landing.offline, subtitle: next },
                      },
                    },
                  })),
                true
              )}

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                    {isBn
                      ? `ধাপসমূহ (${ps.landing.offline.steps.length}টি)`
                      : `Offline Steps (${ps.landing.offline.steps.length})`}
                  </p>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      updatePageSections((prev) => ({
                        ...prev,
                        landing: {
                          ...prev.landing,
                          offline: {
                            ...prev.landing.offline,
                            steps: [
                              ...prev.landing.offline.steps,
                              {
                                id: makeBlockId('off'),
                                title: { en: 'New Step', bn: 'নতুন ধাপ' },
                                description: {
                                  en: 'Helpful explanation for families.',
                                  bn: 'পরিবারের জন্য সহজ নির্দেশনা।',
                                },
                              },
                            ],
                          },
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'ধাপ যোগ' : 'Add Step'}</span>
                  </button>
                </div>

                {ps.landing.offline.steps.map((step: OfflineStepBlock, idx: number) => (
                  <div
                    key={step.id}
                    className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0D6E66] dark:text-teal-300">
                        {isBn ? `ধাপ #${idx + 1}` : `Step #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        disabled={!canWrite || ps.landing.offline.steps.length <= 1}
                        onClick={() =>
                          updatePageSections((prev) => ({
                            ...prev,
                            landing: {
                              ...prev.landing,
                              offline: {
                                ...prev.landing.offline,
                                steps: prev.landing.offline.steps.filter((_, i) => i !== idx),
                              },
                            },
                          }))
                        }
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 disabled:opacity-35"
                        aria-label="Delete step"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {renderField(isBn ? 'ধাপের শিরোনাম' : 'Step Title', step.title, (next) => {
                      const copy = [...ps.landing.offline.steps];
                      copy[idx] = { ...copy[idx], title: next };
                      updatePageSections((prev) => ({
                        ...prev,
                        landing: {
                          ...prev.landing,
                          offline: { ...prev.landing.offline, steps: copy },
                        },
                      }));
                    })}
                    {renderField(
                      isBn ? 'ধাপের বিবরণ' : 'Step Description',
                      step.description,
                      (next) => {
                        const copy = [...ps.landing.offline.steps];
                        copy[idx] = { ...copy[idx], description: next };
                        updatePageSections((prev) => ({
                          ...prev,
                          landing: {
                            ...prev.landing,
                            offline: { ...prev.landing.offline, steps: copy },
                          },
                        }));
                      }
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '৬. স্টোরিবুক গ্রিড হেডার ও কার্ড ব্যাজ' : '6. Storybook Grid Headers & Card Labels',
            ps.landing.latestBooks.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  latestBooks: { ...prev.landing.latestBooks, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Title', ps.landing.latestBooks.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, latestTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      latestBooks: { ...prev.pageSections.landing.latestBooks, title: next },
                    },
                  },
                }))
              )}
              {renderField(isBn ? 'সাবটাইটেল' : 'Subtitle', ps.landing.latestBooks.subtitle, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, latestSubtitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      latestBooks: { ...prev.pageSections.landing.latestBooks, subtitle: next },
                    },
                  },
                }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {renderField(
                  isBn ? 'সব গল্প বাটন' : 'View All Button',
                  ps.landing.latestBooks.viewAllBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        latestBooks: { ...prev.landing.latestBooks, viewAllBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? '"নতুন" ব্যাজ' : '"New" Card Badge',
                  ps.landing.latestBooks.newBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        latestBooks: { ...prev.landing.latestBooks, newBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? '"গল্প পড়ুন" বাটন' : '"Read Story" Card CTA',
                  ps.landing.latestBooks.readStoryBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        latestBooks: { ...prev.landing.latestBooks, readStoryBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '৭. গল্পের সিরিজ শোকেস হেডার' : '7. Story Series Showcase Headers',
            ps.landing.seriesShowcase.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  seriesShowcase: { ...prev.landing.seriesShowcase, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Title', ps.landing.seriesShowcase.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, seriesTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      seriesShowcase: { ...prev.pageSections.landing.seriesShowcase, title: next },
                    },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.landing.seriesShowcase.subtitle,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: {
                      ...prev.copy,
                      sections: { ...prev.copy.sections, seriesSubtitle: next },
                    },
                    pageSections: {
                      ...prev.pageSections,
                      landing: {
                        ...prev.pageSections.landing,
                        seriesShowcase: {
                          ...prev.pageSections.landing.seriesShowcase,
                          subtitle: next,
                        },
                      },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সিরিজ দেখুন বাটন' : 'Explore Series CTA',
                ps.landing.seriesShowcase.exploreSeriesBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      seriesShowcase: {
                        ...prev.landing.seriesShowcase,
                        exploreSeriesBtn: next,
                      },
                    },
                  }))
              )}
            </>
          )}

          {renderSectionCard(
            isBn ? '৮. গল্পের বিষয় (Story Topics) হেডার' : '8. Story Topics Carousel Headers',
            ps.landing.storyTopics.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  storyTopics: { ...prev.landing.storyTopics, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Title', ps.landing.storyTopics.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, topicsTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      storyTopics: { ...prev.pageSections.landing.storyTopics, title: next },
                    },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.landing.storyTopics.subtitle,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: {
                      ...prev.copy,
                      sections: { ...prev.copy.sections, topicsSubtitle: next },
                    },
                    pageSections: {
                      ...prev.pageSections,
                      landing: {
                        ...prev.pageSections.landing,
                        storyTopics: { ...prev.pageSections.landing.storyTopics, subtitle: next },
                      },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? '"সব বিষয়" ট্যাব' : '"All Topics" Pill Label',
                  ps.landing.storyTopics.allTopicsBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        storyTopics: { ...prev.landing.storyTopics, allTopicsBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'বিষয় বাটন' : 'Topic Collection CTA',
                  ps.landing.storyTopics.categoryCtaBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        storyTopics: { ...prev.landing.storyTopics, categoryCtaBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '৯. স্ক্রিন টাইম সেকশন' : '9. Screen Time Showcase Section',
            ps.landing.screenTime.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  screenTime: { ...prev.landing.screenTime, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Heading', ps.landing.screenTime.heading, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  landing: {
                    ...prev.landing,
                    screenTime: { ...prev.landing.screenTime, heading: next },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.landing.screenTime.subtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      screenTime: { ...prev.landing.screenTime, subtitle: next },
                    },
                  })),
                true
              )}
              {renderCustomBlocksEditor(
                isBn ? 'স্ক্রিন টাইম কাস্টম ব্লকসমূহ' : 'Screen Time Custom Blocks',
                ps.landing.screenTime.customBlocks,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      screenTime: { ...prev.landing.screenTime, customBlocks: next },
                    },
                  }))
              )}
            </>
          )}

          {renderSectionCard(
            isBn ? '১০. আর্টিকেল সেকশন হেডার' : '10. Articles / Blog Teaser Headers',
            ps.landing.blogTeaser.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: {
                  ...prev.landing,
                  blogTeaser: { ...prev.landing.blogTeaser, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Title', ps.landing.blogTeaser.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, blogTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      blogTeaser: { ...prev.pageSections.landing.blogTeaser, title: next },
                    },
                  },
                }))
              )}
              {renderField(isBn ? 'সাবটাইটেল' : 'Subtitle', ps.landing.blogTeaser.subtitle, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, sections: { ...prev.copy.sections, blogSubtitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    landing: {
                      ...prev.pageSections.landing,
                      blogTeaser: { ...prev.pageSections.landing.blogTeaser, subtitle: next },
                    },
                  },
                }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {renderField(
                  isBn ? 'সব আর্টিকেল বাটন' : 'All Articles Button',
                  ps.landing.blogTeaser.allArticlesBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        blogTeaser: { ...prev.landing.blogTeaser, allArticlesBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'সব বিভাগ ব্যাজ' : 'All Categories Badge',
                  ps.landing.blogTeaser.allCategoriesBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        blogTeaser: { ...prev.landing.blogTeaser, allCategoriesBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'আর্টিকেল পড়ুন বাটন' : 'Read Article CTA',
                  ps.landing.blogTeaser.readArticleBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      landing: {
                        ...prev.landing,
                        blogTeaser: { ...prev.landing.blogTeaser, readArticleBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderCustomBlocksEditor(
            isBn ? '১১. ল্যান্ডিং পেজ কাস্টম কন্টেন্ট ব্লকসমূহ' : '11. Landing Page Custom Content Blocks',
            ps.landing.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: { ...prev.landing, customBlocks: next },
              }))
          )}

          {renderSectionCard(
            isBn ? '১২. ফুটার টেক্সট ও দৃশ্যমানতা' : '12. Footer Copy & Visibility',
            ps.landing.footer.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                landing: { ...prev.landing, footer: { visible: vis } },
              })),
            <>
              {renderField(
                isBn ? 'ফুটার ট্যাগলাইন' : 'Footer Tagline',
                draft.copy.footer.tagline,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: { ...prev.copy, footer: { ...prev.copy.footer, tagline: next } },
                  })),
                true
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'ফুটার বাটন ১ (গল্পের বই)' : 'Footer CTA 1 (Storybooks)',
                  draft.copy.footer.ctaStorybooks,
                  (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: {
                        ...prev.copy,
                        footer: { ...prev.copy.footer, ctaStorybooks: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'ফুটার বাটন ২ (পড়ার কথা)' : 'Footer CTA 2 (Articles)',
                  draft.copy.footer.ctaArticles,
                  (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: { ...prev.copy, footer: { ...prev.copy.footer, ctaArticles: next } },
                    }))
                )}
              </div>
              {renderField(
                isBn ? 'কপিরাইট টেক্সট' : 'Footer Copyright',
                draft.copy.footer.copyright,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: { ...prev.copy, footer: { ...prev.copy.footer, copyright: next } },
                  }))
              )}
            </>
          )}
        </div>
      )}

      {/* 2. EXPLORE BOOKS PAGE */}
      {selectedPage === 'catalog' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. ক্যাটালগ হেডার ও ফিল্টার টেক্সট' : '1. Explore Books Header & Filter Controls',
            ps.catalog.header.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                catalog: { ...prev.catalog, header: { ...prev.catalog.header, visible: vis } },
              })),
            <>
              {renderField(isBn ? 'পাতার শিরোনাম' : 'Page Title', ps.catalog.header.title, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  catalog: { ...prev.catalog, header: { ...prev.catalog.header, title: next } },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Page Subtitle',
                ps.catalog.header.subtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    catalog: {
                      ...prev.catalog,
                      header: { ...prev.catalog.header, subtitle: next },
                    },
                  })),
                true
              )}
              {renderField(
                isBn ? 'সার্চ বক্স প্লেসহোল্ডার' : 'Search Placeholder',
                ps.catalog.header.searchPlaceholder,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    catalog: {
                      ...prev.catalog,
                      header: { ...prev.catalog.header, searchPlaceholder: next },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? '"সব বিষয়" ব্যাজ' : '"All Topics" Badge',
                  ps.catalog.header.allTopicsBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      catalog: {
                        ...prev.catalog,
                        header: { ...prev.catalog.header, allTopicsBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'মোবাইল ফ্লোটিং ফিল্টার বাটন' : 'Mobile Floating Filter Button',
                  ps.catalog.header.mobileFilterBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      catalog: {
                        ...prev.catalog,
                        header: { ...prev.catalog.header, mobileFilterBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '২. বুক গ্রিড ও খালি অবস্থার বার্তা' : '2. Book Grid & Empty Search State',
            ps.catalog.grid.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                catalog: { ...prev.catalog, grid: { ...prev.catalog.grid, visible: vis } },
              })),
            <>
              {renderField(
                isBn ? 'বই না পাওয়া গেলে শিরোনাম' : 'Empty State Heading',
                ps.catalog.grid.emptyTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    catalog: { ...prev.catalog, grid: { ...prev.catalog.grid, emptyTitle: next } },
                  }))
              )}
              {renderField(
                isBn ? 'বই না পাওয়া গেলে বিবরণ' : 'Empty State Body',
                ps.catalog.grid.emptyBody,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    catalog: { ...prev.catalog, grid: { ...prev.catalog.grid, emptyBody: next } },
                  }))
              )}
              {renderField(
                isBn ? 'ফিল্টার রিসেট বাটন' : 'Reset Filters Button',
                ps.catalog.grid.resetFiltersBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    catalog: {
                      ...prev.catalog,
                      grid: { ...prev.catalog.grid, resetFiltersBtn: next },
                    },
                  }))
              )}
            </>
          )}

          {renderCustomBlocksEditor(
            isBn ? '৩. ক্যাটালগ পেজ কাস্টম ব্লকসমূহ' : '3. Explore Books Custom Content Blocks',
            ps.catalog.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                catalog: { ...prev.catalog, customBlocks: next },
              }))
          )}
        </div>
      )}

      {/* 3. STORY SERIES PAGE */}
      {selectedPage === 'series' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. সিরিজ পেজ হেডার ও ট্যাব' : '1. Story Series Header & Tabs',
            ps.series.header.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                series: { ...prev.series, header: { ...prev.series.header, visible: vis } },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Page Title', ps.series.header.title, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  series: { ...prev.series, header: { ...prev.series.header, title: next } },
                }))
              )}
              {renderField(isBn ? 'সাবটাইটেল' : 'Subtitle', ps.series.header.subtitle, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  series: { ...prev.series, header: { ...prev.series.header, subtitle: next } },
                }))
              )}
              {renderField(
                isBn ? '"সব সিরিজ" ট্যাব' : '"All Series" Tab Label',
                ps.series.header.allSeriesTab,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    series: {
                      ...prev.series,
                      header: { ...prev.series.header, allSeriesTab: next },
                    },
                  }))
              )}
            </>
          )}

          {renderSectionCard(
            isBn ? '২. সিরিজ তালিকা ও বাটন' : '2. Series List Headings & Buttons',
            ps.series.list.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                series: { ...prev.series, list: { ...prev.series.list, visible: vis } },
              })),
            <>
              {renderField(
                isBn ? 'একক সিরিজের বই তালিকা শিরোনাম' : 'Single Series Books Heading',
                ps.series.list.singleSeriesHeading,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    series: {
                      ...prev.series,
                      list: { ...prev.series.list, singleSeriesHeading: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সব সিরিজের বই তালিকা শিরোনাম' : 'All Series Books Heading',
                ps.series.list.allSeriesHeading,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    series: {
                      ...prev.series,
                      list: { ...prev.series.list, allSeriesHeading: next },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'সিরিজ দেখুন বাটন' : 'Explore Series CTA',
                  ps.series.list.exploreSeriesBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      series: {
                        ...prev.series,
                        list: { ...prev.series.list, exploreSeriesBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'গল্প পড়ুন বাটন' : 'Read Story CTA',
                  ps.series.list.readStoryBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      series: {
                        ...prev.series,
                        list: { ...prev.series.list, readStoryBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderCustomBlocksEditor(
            isBn ? '৩. সিরিজ পেজ কাস্টম ব্লকসমূহ' : '3. Story Series Custom Content Blocks',
            ps.series.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                series: { ...prev.series, customBlocks: next },
              }))
          )}
        </div>
      )}

      {/* 4. BOOK DETAIL PAGE */}
      {selectedPage === 'bookDetail' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. বইয়ের বিস্তারিত হেডার ও ব্যাজ' : '1. Book Detail Card & Metadata Labels',
            ps.bookDetail.header.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                bookDetail: {
                  ...prev.bookDetail,
                  header: { ...prev.bookDetail.header, visible: vis },
                },
              })),
            <>
              {renderField(
                isBn ? '"সব গল্পে ফিরে যান" বাটন' : 'Back to Books Button',
                ps.bookDetail.header.backToBooksBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      header: { ...prev.bookDetail.header, backToBooksBtn: next },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'অডিও ব্যাজ' : 'Audio Included Badge',
                  ps.bookDetail.header.audioIncludedBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      bookDetail: {
                        ...prev.bookDetail,
                        header: { ...prev.bookDetail.header, audioIncludedBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'সচিত্র গল্প ব্যাজ' : 'Illustrated Story Badge',
                  ps.bookDetail.header.illustratedStoryBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      bookDetail: {
                        ...prev.bookDetail,
                        header: { ...prev.bookDetail.header, illustratedStoryBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'মিনিট একক' : 'Minutes Unit',
                  ps.bookDetail.header.minUnit,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      bookDetail: {
                        ...prev.bookDetail,
                        header: { ...prev.bookDetail.header, minUnit: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'পৃষ্ঠা একক' : 'Pages Unit',
                  ps.bookDetail.header.pagesUnit,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      bookDetail: {
                        ...prev.bookDetail,
                        header: { ...prev.bookDetail.header, pagesUnit: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '২. অ্যাকশন বাটনসমূহ (CTA)' : '2. Primary & My Shelf Action Buttons',
            undefined,
            null,
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {renderField(
                isBn ? 'গল্প পড়ুন বাটন' : 'Read Story CTA',
                ps.bookDetail.actions.readStoryBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      actions: { ...prev.bookDetail.actions, readStoryBtn: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'মাই শেলফে রাখুন বাটন' : 'Add to My Shelf Button',
                ps.bookDetail.actions.addToShelfBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      actions: { ...prev.bookDetail.actions, addToShelfBtn: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'শেলফে রাখা হয়েছে লেবেল' : 'Saved to My Shelf Label',
                ps.bookDetail.actions.savedToShelfBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      actions: { ...prev.bookDetail.actions, savedToShelfBtn: next },
                    },
                  }))
              )}
            </div>
          )}

          {renderSectionCard(
            isBn ? '৩. সম্পর্কিত গল্প সেকশন' : '3. Related Stories Section',
            ps.bookDetail.related.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                bookDetail: {
                  ...prev.bookDetail,
                  related: { ...prev.bookDetail.related, visible: vis },
                },
              })),
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {renderField(
                isBn ? 'একই সিরিজ শিরোনাম' : 'More from This Series Title',
                ps.bookDetail.related.sameSeriesTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      related: { ...prev.bookDetail.related, sameSeriesTitle: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সম্পর্কিত গল্প শিরোনাম' : 'Related Stories Title',
                ps.bookDetail.related.relatedStoriesTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    bookDetail: {
                      ...prev.bookDetail,
                      related: { ...prev.bookDetail.related, relatedStoriesTitle: next },
                    },
                  }))
              )}
            </div>
          )}

          {renderCustomBlocksEditor(
            isBn ? '৪. বইয়ের বিস্তারিত পেজ কাস্টম ব্লকসমূহ' : '4. Book Detail Custom Content Blocks',
            ps.bookDetail.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                bookDetail: { ...prev.bookDetail, customBlocks: next },
              }))
          )}
        </div>
      )}

      {/* 5. ARTICLES / BLOG PAGE */}
      {selectedPage === 'blog' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. আর্টিকেল তালিকা হেডার' : '1. Articles List Header & Cards',
            ps.blog.header.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                blog: { ...prev.blog, header: { ...prev.blog.header, visible: vis } },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Page Title', ps.blog.header.title, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  blog: { ...prev.blog, header: { ...prev.blog.header, title: next } },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Page Subtitle',
                ps.blog.header.subtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    blog: { ...prev.blog, header: { ...prev.blog.header, subtitle: next } },
                  })),
                true
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? '"সব বিভাগ" ট্যাব' : '"All Categories" Badge',
                  ps.blog.header.allCategoriesBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      blog: {
                        ...prev.blog,
                        header: { ...prev.blog.header, allCategoriesBadge: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? '"আর্টিকেল পড়ুন" বাটন' : 'Read Article CTA',
                  ps.blog.header.readArticleBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      blog: {
                        ...prev.blog,
                        header: { ...prev.blog.header, readArticleBtn: next },
                      },
                    }))
                )}
              </div>
            </>
          )}

          {renderSectionCard(
            isBn ? '২. আর্টিকেল বিস্তারিত লেআউট হেডিং' : '2. Article Detail View Headings',
            ps.blog.detail.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                blog: { ...prev.blog, detail: { ...prev.blog.detail, visible: vis } },
              })),
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {renderField(
                isBn ? 'ফিরে যাওয়া বাটন' : 'Back to Articles Button',
                ps.blog.detail.backToBlogBtn,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    blog: { ...prev.blog, detail: { ...prev.blog.detail, backToBlogBtn: next } },
                  }))
              )}
              {renderField(
                isBn ? '৯০ সেকেন্ড সারকথা শিরোনাম' : '90-Second Summary Heading',
                ps.blog.detail.summaryHeading,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    blog: { ...prev.blog, detail: { ...prev.blog.detail, summaryHeading: next } },
                  }))
              )}
              {renderField(
                isBn ? 'প্রস্তাবিত বই শিরোনাম' : 'Recommended Storybooks Heading',
                ps.blog.detail.recommendedBooksHeading,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    blog: {
                      ...prev.blog,
                      detail: { ...prev.blog.detail, recommendedBooksHeading: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সাধারণ জিজ্ঞাসা শিরোনাম' : 'FAQ Section Heading',
                ps.blog.detail.faqHeading,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    blog: { ...prev.blog, detail: { ...prev.blog.detail, faqHeading: next } },
                  }))
              )}
            </div>
          )}

          {renderCustomBlocksEditor(
            isBn ? '৩. আর্টিকেল পেজ কাস্টম ব্লকসমূহ' : '3. Articles Page Custom Content Blocks',
            ps.blog.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                blog: { ...prev.blog, customBlocks: next },
              }))
          )}
        </div>
      )}

      {/* 6. MY SHELF & USER PROFILE PAGES */}
      {selectedPage === 'shelfProfile' && (
        <div className="space-y-5">
          {renderSectionCard(
            isBn ? '১. মাই শেলফ পেজ টেক্সট (/my-shelf)' : '1. My Shelf Page Copy (/my-shelf)',
            ps.shelfProfile.myShelf.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                shelfProfile: {
                  ...prev.shelfProfile,
                  myShelf: { ...prev.shelfProfile.myShelf, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'পেজ শিরোনাম' : 'Page Title', ps.shelfProfile.myShelf.title, (next) =>
                updatePageSections((prev) => ({
                  ...prev,
                  shelfProfile: {
                    ...prev.shelfProfile,
                    myShelf: { ...prev.shelfProfile.myShelf, title: next },
                  },
                }))
              )}
              {renderField(
                isBn ? 'অফলাইন গাইড নোট' : 'Offline Guide Banner Text',
                ps.shelfProfile.myShelf.offlineGuideText,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      myShelf: { ...prev.shelfProfile.myShelf, offlineGuideText: next },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {renderField(
                  isBn ? 'আরও বই খুঁজুন বাটন' : 'Explore Books Button',
                  ps.shelfProfile.myShelf.exploreBooksBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        myShelf: { ...prev.shelfProfile.myShelf, exploreBooksBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'ডিভাইসে রাখুন বাটন' : 'Save to Device Button',
                  ps.shelfProfile.myShelf.saveToDeviceBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        myShelf: { ...prev.shelfProfile.myShelf, saveToDeviceBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'অফলাইন প্রস্তুত ব্যাজ' : 'Ready Offline Badge',
                  ps.shelfProfile.myShelf.readyOfflineBadge,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        myShelf: { ...prev.shelfProfile.myShelf, readyOfflineBadge: next },
                      },
                    }))
                )}
              </div>
              {renderField(
                isBn ? 'খালি শেলফ শিরোনাম' : 'Empty Shelf Title',
                ps.shelfProfile.myShelf.emptyTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      myShelf: { ...prev.shelfProfile.myShelf, emptyTitle: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'খালি শেলফ বিবরণ' : 'Empty Shelf Body',
                ps.shelfProfile.myShelf.emptyBody,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      myShelf: { ...prev.shelfProfile.myShelf, emptyBody: next },
                    },
                  })),
                true
              )}
              {renderField(
                isBn ? 'লগইন না করলে শিরোনাম' : 'Signed-out Title',
                ps.shelfProfile.myShelf.loggedOutTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      myShelf: { ...prev.shelfProfile.myShelf, loggedOutTitle: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'লগইন না করলে বিবরণ' : 'Signed-out Body',
                ps.shelfProfile.myShelf.loggedOutBody,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      myShelf: { ...prev.shelfProfile.myShelf, loggedOutBody: next },
                    },
                  })),
                true
              )}
            </>
          )}

          {renderSectionCard(
            isBn ? '২. ইউজার প্রোফাইল পেজ টেক্সট (/profile)' : '2. User Profile Page Copy (/profile)',
            ps.shelfProfile.profile.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                shelfProfile: {
                  ...prev.shelfProfile,
                  profile: { ...prev.shelfProfile.profile, visible: vis },
                },
              })),
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'প্রোফাইল আইব্রো' : 'Profile Eyebrow',
                  ps.shelfProfile.profile.myProfileEyebrow,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        profile: { ...prev.shelfProfile.profile, myProfileEyebrow: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'আমার পড়া শিরোনাম' : 'My Reading Section Title',
                  ps.shelfProfile.profile.myReadingTitle,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        profile: { ...prev.shelfProfile.profile, myReadingTitle: next },
                      },
                    }))
                )}
              </div>
              {renderField(
                isBn ? 'আমার পড়া সাবটাইটেল' : 'My Reading Subtitle',
                ps.shelfProfile.profile.myReadingSubtitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      profile: { ...prev.shelfProfile.profile, myReadingSubtitle: next },
                    },
                  }))
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {renderField(
                  isBn ? 'পড়া চালিয়ে যান বাটন' : 'Continue Reading CTA',
                  ps.shelfProfile.profile.continueReadingBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        profile: { ...prev.shelfProfile.profile, continueReadingBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'আবার পড়ুন বাটন' : 'Read Again CTA',
                  ps.shelfProfile.profile.readAgainBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        profile: { ...prev.shelfProfile.profile, readAgainBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'মাই শেলফ দেখুন বাটন' : 'View My Shelf Button',
                  ps.shelfProfile.profile.viewMyShelfBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      shelfProfile: {
                        ...prev.shelfProfile,
                        profile: { ...prev.shelfProfile.profile, viewMyShelfBtn: next },
                      },
                    }))
                )}
              </div>
              {renderField(
                isBn ? 'লগইন না করলে শিরোনাম' : 'Signed-out Profile Title',
                ps.shelfProfile.profile.loggedOutTitle,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      profile: { ...prev.shelfProfile.profile, loggedOutTitle: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'লগইন না করলে বিবরণ' : 'Signed-out Profile Body',
                ps.shelfProfile.profile.loggedOutBody,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    shelfProfile: {
                      ...prev.shelfProfile,
                      profile: { ...prev.shelfProfile.profile, loggedOutBody: next },
                    },
                  }))
              )}
            </>
          )}

          {renderCustomBlocksEditor(
            isBn
              ? '৩. শেলফ ও প্রোফাইল কাস্টম ব্লকসমূহ'
              : '3. My Shelf & Profile Custom Content Blocks',
            ps.shelfProfile.customBlocks,
            (next) =>
              updatePageSections((prev) => ({
                ...prev,
                shelfProfile: { ...prev.shelfProfile, customBlocks: next },
              }))
          )}
        </div>
      )}

      {/* 7. STATIC PAGES */}
      {selectedPage === 'staticPages' && (
        <div className="space-y-5">
          {/* About Us */}
          {renderSectionCard(
            isBn ? '১. আমাদের সম্পর্কে (/about)' : '1. About Us Page (/about)',
            ps.staticPages.about.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                staticPages: {
                  ...prev.staticPages,
                  about: { ...prev.staticPages.about, visible: vis },
                },
              })),
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(isBn ? 'আইব্রো' : 'Eyebrow', ps.staticPages.about.eyebrow, (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: { ...prev.copy, pages: { ...prev.copy.pages, aboutEyebrow: next } },
                    pageSections: {
                      ...prev.pageSections,
                      staticPages: {
                        ...prev.pageSections.staticPages,
                        about: { ...prev.pageSections.staticPages.about, eyebrow: next },
                      },
                    },
                  }))
                )}
                {renderField(isBn ? 'মূল শিরোনাম' : 'Page Title', ps.staticPages.about.title, (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: { ...prev.copy, pages: { ...prev.copy.pages, aboutTitle: next } },
                    pageSections: {
                      ...prev.pageSections,
                      staticPages: {
                        ...prev.pageSections.staticPages,
                        about: { ...prev.pageSections.staticPages.about, title: next },
                      },
                    },
                  }))
                )}
              </div>

              {/* Dynamic Paragraphs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                    {isBn
                      ? `পরিচিতি অনুচ্ছেদ (${ps.staticPages.about.paragraphs.length}টি)`
                      : `Story Paragraphs (${ps.staticPages.about.paragraphs.length})`}
                  </p>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      updatePageSections((prev) => ({
                        ...prev,
                        staticPages: {
                          ...prev.staticPages,
                          about: {
                            ...prev.staticPages.about,
                            paragraphs: [
                              ...prev.staticPages.about.paragraphs,
                              { en: 'New paragraph about Zippy.', bn: 'জিপি সম্পর্কে নতুন অনুচ্ছেদ।' },
                            ],
                          },
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'অনুচ্ছেদ যোগ' : 'Add Paragraph'}</span>
                  </button>
                </div>

                {ps.staticPages.about.paragraphs.map((para, idx) => (
                  <div key={idx} className="relative space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#0D6E66] dark:text-teal-300">
                        {isBn ? `অনুচ্ছেদ #${idx + 1}` : `Paragraph #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        disabled={!canWrite}
                        onClick={() =>
                          updatePageSections((prev) => ({
                            ...prev,
                            staticPages: {
                              ...prev.staticPages,
                              about: {
                                ...prev.staticPages.about,
                                paragraphs: prev.staticPages.about.paragraphs.filter(
                                  (_, i) => i !== idx
                                ),
                              },
                            },
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{isBn ? 'মুছুন' : 'Delete'}</span>
                      </button>
                    </div>
                    {renderField(
                      `${isBn ? 'বর্ণনা' : 'Content'} #${idx + 1}`,
                      para,
                      (next) => {
                        const copy = [...ps.staticPages.about.paragraphs];
                        copy[idx] = next;
                        setDraft((prev) => ({
                          ...prev,
                          copy: {
                            ...prev.copy,
                            pages: {
                              ...prev.copy.pages,
                              ...(idx === 0 ? { aboutP1: next } : {}),
                              ...(idx === 1 ? { aboutP2: next } : {}),
                            },
                          },
                          pageSections: {
                            ...prev.pageSections,
                            staticPages: {
                              ...prev.pageSections.staticPages,
                              about: {
                                ...prev.pageSections.staticPages.about,
                                paragraphs: copy,
                              },
                            },
                          },
                        }));
                      },
                      true
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'প্রাইমারি বাটন' : 'Primary CTA',
                  ps.staticPages.about.primaryCta,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      staticPages: {
                        ...prev.staticPages,
                        about: { ...prev.staticPages.about, primaryCta: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'সেকেন্ডারি বাটন' : 'Secondary CTA',
                  ps.staticPages.about.secondaryCta,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      staticPages: {
                        ...prev.staticPages,
                        about: { ...prev.staticPages.about, secondaryCta: next },
                      },
                    }))
                )}
              </div>

              {/* Core Pillars */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                    {isBn
                      ? `মূল বৈশিষ্ট্য কার্ড (${ps.staticPages.about.pillars.length}টি)`
                      : `Core Feature Pillars (${ps.staticPages.about.pillars.length})`}
                  </p>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      updatePageSections((prev) => ({
                        ...prev,
                        staticPages: {
                          ...prev.staticPages,
                          about: {
                            ...prev.staticPages.about,
                            pillars: [
                              ...prev.staticPages.about.pillars,
                              {
                                id: makeBlockId('pil'),
                                title: { en: 'New Core Pillar', bn: 'নতুন বৈশিষ্ট্য' },
                                description: {
                                  en: 'Describe this core value for families.',
                                  bn: 'পরিবারের জন্য এই সুবিধার বর্ণনা লিখুন।',
                                },
                                buttonLabel: { en: 'Learn more', bn: 'আরও জানুন' },
                                action: 'books',
                                href: '/books',
                              },
                            ],
                          },
                        },
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBn ? 'পিলার কার্ড যোগ' : 'Add Pillar Card'}</span>
                  </button>
                </div>

                {ps.staticPages.about.pillars.map((pillar, idx) => (
                  <div
                    key={pillar.id}
                    className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#FF5D1E]">
                        {isBn ? `পিলার #${idx + 1}` : `Pillar #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        disabled={!canWrite}
                        onClick={() =>
                          updatePageSections((prev) => ({
                            ...prev,
                            staticPages: {
                              ...prev.staticPages,
                              about: {
                                ...prev.staticPages.about,
                                pillars: prev.staticPages.about.pillars.filter((_, i) => i !== idx),
                              },
                            },
                          }))
                        }
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 disabled:opacity-35"
                        aria-label="Delete pillar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {renderField(isBn ? 'শিরোনাম' : 'Pillar Title', pillar.title, (next) => {
                      const copy = [...ps.staticPages.about.pillars];
                      copy[idx] = { ...copy[idx], title: next };
                      updatePageSections((prev) => ({
                        ...prev,
                        staticPages: {
                          ...prev.staticPages,
                          about: { ...prev.staticPages.about, pillars: copy },
                        },
                      }));
                    })}
                    {renderField(
                      isBn ? 'বিবরণ' : 'Pillar Description',
                      pillar.description,
                      (next) => {
                        const copy = [...ps.staticPages.about.pillars];
                        copy[idx] = { ...copy[idx], description: next };
                        updatePageSections((prev) => ({
                          ...prev,
                          staticPages: {
                            ...prev.staticPages,
                            about: { ...prev.staticPages.about, pillars: copy },
                          },
                        }));
                      },
                      true
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Contact Us */}
          {renderSectionCard(
            isBn ? '২. যোগাযোগ পেজ (/contact)' : '2. Contact Us Page (/contact)',
            ps.staticPages.contact.visible,
            (vis) =>
              updatePageSections((prev) => ({
                ...prev,
                staticPages: {
                  ...prev.staticPages,
                  contact: { ...prev.staticPages.contact, visible: vis },
                },
              })),
            <>
              {renderField(isBn ? 'শিরোনাম' : 'Page Title', ps.staticPages.contact.title, (next) =>
                setDraft((prev) => ({
                  ...prev,
                  copy: { ...prev.copy, pages: { ...prev.copy.pages, contactTitle: next } },
                  pageSections: {
                    ...prev.pageSections,
                    staticPages: {
                      ...prev.pageSections.staticPages,
                      contact: { ...prev.pageSections.staticPages.contact, title: next },
                    },
                  },
                }))
              )}
              {renderField(
                isBn ? 'সাবটাইটেল' : 'Subtitle',
                ps.staticPages.contact.subtitle,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    copy: { ...prev.copy, pages: { ...prev.copy.pages, contactSubtitle: next } },
                    pageSections: {
                      ...prev.pageSections,
                      staticPages: {
                        ...prev.pageSections.staticPages,
                        contact: { ...prev.pageSections.staticPages.contact, subtitle: next },
                      },
                    },
                  })),
                true
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {renderField(
                  isBn ? 'ফর্ম সাবমিট বাটন' : 'Send Message Button',
                  ps.staticPages.contact.sendMessageBtn,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      staticPages: {
                        ...prev.staticPages,
                        contact: { ...prev.staticPages.contact, sendMessageBtn: next },
                      },
                    }))
                )}
                {renderField(
                  isBn ? 'অফিসিয়াল ইমেইল হেডিং' : 'Official Email Heading',
                  ps.staticPages.contact.officialEmailHeading,
                  (next) =>
                    updatePageSections((prev) => ({
                      ...prev,
                      staticPages: {
                        ...prev.staticPages,
                        contact: { ...prev.staticPages.contact, officialEmailHeading: next },
                      },
                    }))
                )}
              </div>
              {renderField(
                isBn ? 'ইমেইল কার্ড বিবরণ' : 'Official Email Description',
                ps.staticPages.contact.officialEmailDesc,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    staticPages: {
                      ...prev.staticPages,
                      contact: { ...prev.staticPages.contact, officialEmailDesc: next },
                    },
                  }))
              )}
              {renderField(
                isBn ? 'সোশ্যাল চ্যানেল বিবরণ' : 'Community Channels Description',
                ps.staticPages.contact.communityDesc,
                (next) =>
                  updatePageSections((prev) => ({
                    ...prev,
                    staticPages: {
                      ...prev.staticPages,
                      contact: { ...prev.staticPages.contact, communityDesc: next },
                    },
                  }))
              )}
            </>
          )}

          {/* Privacy Policy & Terms of Use */}
          {(
            [
              { key: 'privacy' as const, label: isBn ? '৩. গোপনীয়তা নীতি (/privacy)' : '3. Privacy Policy (/privacy)' },
              { key: 'terms' as const, label: isBn ? '৪. ব্যবহারের শর্তাবলি (/terms)' : '4. Terms of Use (/terms)' },
            ] as const
          ).map(({ key, label }) => {
            const doc = ps.staticPages[key];
            return renderSectionCard(
              label,
              doc.visible,
              (vis) =>
                updatePageSections((prev) => ({
                  ...prev,
                  staticPages: {
                    ...prev.staticPages,
                    [key]: { ...prev.staticPages[key], visible: vis },
                  },
                })),
              <>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {renderField(isBn ? 'শিরোনাম' : 'Page Title', doc.title, (next) =>
                    setDraft((prev) => ({
                      ...prev,
                      copy: {
                        ...prev.copy,
                        pages: {
                          ...prev.copy.pages,
                          ...(key === 'privacy' ? { privacyTitle: next } : { termsTitle: next }),
                        },
                      },
                      pageSections: {
                        ...prev.pageSections,
                        staticPages: {
                          ...prev.pageSections.staticPages,
                          [key]: { ...prev.pageSections.staticPages[key], title: next },
                        },
                      },
                    }))
                  )}
                  {renderField(
                    isBn ? 'হালনাগাদ তারিখ ব্যাজ' : 'Last Updated Badge',
                    doc.lastUpdatedBadge,
                    (next) =>
                      updatePageSections((prev) => ({
                        ...prev,
                        staticPages: {
                          ...prev.staticPages,
                          [key]: { ...prev.staticPages[key], lastUpdatedBadge: next },
                        },
                      }))
                  )}
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                      {isBn
                        ? `অনুচ্ছেদ সেকশন (${doc.sections.length}টি)`
                        : `Policy Sections (${doc.sections.length})`}
                    </p>
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() =>
                        updatePageSections((prev) => ({
                          ...prev,
                          staticPages: {
                            ...prev.staticPages,
                            [key]: {
                              ...prev.staticPages[key],
                              sections: [
                                ...prev.staticPages[key].sections,
                                {
                                  id: makeBlockId(key),
                                  heading: {
                                    en: `${prev.staticPages[key].sections.length + 1}. New Section`,
                                    bn: `${prev.staticPages[key].sections.length + 1}. নতুন অনুচ্ছেদ`,
                                  },
                                  paragraphs: [
                                    {
                                      en: 'Write policy details here.',
                                      bn: 'নীতির বিস্তারিত এখানে লিখুন।',
                                    },
                                  ],
                                },
                              ],
                            },
                          },
                        }))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isBn ? 'সেকশন যোগ' : 'Add Section'}</span>
                    </button>
                  </div>

                  {doc.sections.map((sec: PolicySectionBlock, sIdx: number) => (
                    <div
                      key={sec.id}
                      className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0D6E66] dark:text-teal-300">
                          {isBn ? `সেকশন #${sIdx + 1}` : `Section #${sIdx + 1}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!canWrite}
                            onClick={() => {
                              const copy = [...doc.sections];
                              copy[sIdx] = {
                                ...copy[sIdx],
                                paragraphs: [
                                  ...copy[sIdx].paragraphs,
                                  { en: 'Additional paragraph.', bn: 'অতিরিক্ত অনুচ্ছেদ।' },
                                ],
                              };
                              updatePageSections((prev) => ({
                                ...prev,
                                staticPages: {
                                  ...prev.staticPages,
                                  [key]: { ...prev.staticPages[key], sections: copy },
                                },
                              }));
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold"
                          >
                            <Plus className="h-3 w-3" />
                            <span>{isBn ? 'প্যারা যোগ' : 'Add Paragraph'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={!canWrite}
                            onClick={() =>
                              updatePageSections((prev) => ({
                                ...prev,
                                staticPages: {
                                  ...prev.staticPages,
                                  [key]: {
                                    ...prev.staticPages[key],
                                    sections: prev.staticPages[key].sections.filter(
                                      (_, i) => i !== sIdx
                                    ),
                                  },
                                },
                              }))
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 disabled:opacity-35"
                            aria-label="Delete policy section"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {renderField(isBn ? 'সেকশন শিরোনাম' : 'Section Heading', sec.heading, (next) => {
                        const copy = [...doc.sections];
                        copy[sIdx] = { ...copy[sIdx], heading: next };
                        updatePageSections((prev) => ({
                          ...prev,
                          staticPages: {
                            ...prev.staticPages,
                            [key]: { ...prev.staticPages[key], sections: copy },
                          },
                        }));
                      })}

                      {sec.paragraphs.map((para, pIdx) => (
                        <div key={pIdx} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                              {isBn ? `অনুচ্ছেদ ${pIdx + 1}` : `Paragraph ${pIdx + 1}`}
                            </span>
                            {sec.paragraphs.length > 1 && (
                              <button
                                type="button"
                                disabled={!canWrite}
                                onClick={() => {
                                  const copy = [...doc.sections];
                                  copy[sIdx] = {
                                    ...copy[sIdx],
                                    paragraphs: copy[sIdx].paragraphs.filter((_, i) => i !== pIdx),
                                  };
                                  updatePageSections((prev) => ({
                                    ...prev,
                                    staticPages: {
                                      ...prev.staticPages,
                                      [key]: { ...prev.staticPages[key], sections: copy },
                                    },
                                  }));
                                }}
                                className="text-[11px] font-semibold text-red-600 cursor-pointer"
                              >
                                {isBn ? 'প্যারা মুছুন' : 'Delete Paragraph'}
                              </button>
                            )}
                          </div>
                          {renderField(
                            `${isBn ? 'অনুচ্ছেদ' : 'Paragraph'} #${pIdx + 1}`,
                            para,
                            (next) => {
                              const copy = [...doc.sections];
                              const nextParas = [...copy[sIdx].paragraphs];
                              nextParas[pIdx] = next;
                              copy[sIdx] = { ...copy[sIdx], paragraphs: nextParas };
                              updatePageSections((prev) => ({
                                ...prev,
                                staticPages: {
                                  ...prev.staticPages,
                                  [key]: { ...prev.staticPages[key], sections: copy },
                                },
                              }));
                            },
                            true
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </>
            );
          })}
        </div>
      )}
    </div>
  );
}
