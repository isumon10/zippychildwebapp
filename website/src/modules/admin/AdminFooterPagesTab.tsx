import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  HelpCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import { Language, LocalizedText } from '../../types/book';
import { DynamicCmsPage, DynamicCmsSection, SiteConfig, SiteNavLink } from '../../types/siteConfig';

interface AdminFooterPagesTabProps {
  language: Language;
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  canWrite: boolean;
  onFeedback: (type: 'success' | 'error', message: string) => void;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AdminFooterPagesTab({
  language,
  draft,
  setDraft,
  canWrite,
  onFeedback,
}: AdminFooterPagesTabProps) {
  const isBn = language === 'bn';

  // State for active modal / page editor
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [pageDraft, setPageDraft] = useState<DynamicCmsPage | null>(null);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState<string | null>(null);

  const dynamicPages = draft.dynamicPages || {};
  const footerExploreLinks = draft.navigation.footerExploreLinks || [];
  const footerInfoLinks = draft.navigation.footerInfoLinks || [];

  // Footer Navigation Link helpers
  const updateExploreLinks = (next: SiteNavLink[]) => {
    setDraft((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        footerExploreLinks: next,
        footerColumns: prev.navigation.footerColumns.map((column, index) =>
          index === 0 ? { ...column, links: next } : column,
        ),
      },
    }));
  };

  const updateInfoLinks = (next: SiteNavLink[]) => {
    setDraft((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        footerInfoLinks: next,
        footerColumns: prev.navigation.footerColumns.map((column, index) =>
          index === 1 ? { ...column, links: next } : column,
        ),
      },
    }));
  };

  const renderNavLinksEditor = (
    title: string,
    links: SiteNavLink[],
    onChange: (next: SiteNavLink[]) => void
  ) => {
    const moveLink = (index: number, delta: -1 | 1) => {
      const target = index + delta;
      if (target < 0 || target >= links.length) return;
      const copy = [...links];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      onChange(copy);
    };

    const updateLink = (index: number, patch: Partial<SiteNavLink>) => {
      const copy = [...links];
      copy[index] = { ...copy[index], ...patch };
      onChange(copy);
    };

    const removeLink = (index: number) => {
      if (links.length <= 1) return;
      onChange(links.filter((_, idx) => idx !== index));
    };

    const addLink = () => {
      onChange([
        ...links,
        {
          id: makeId('flink'),
          href: '/page/about',
          label: { en: 'New Footer Link', bn: 'নতুন ফুটার লিংক' },
        },
      ]);
    };

    return (
      <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">{title}</h4>
          <button
            type="button"
            onClick={addLink}
            disabled={!canWrite}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'নতুন লিংক যোগ করুন' : 'Add Footer Link'}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {links.map((link, idx) => (
            <div
              key={link.id}
              className="grid grid-cols-1 gap-2 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3 md:grid-cols-12 md:items-center"
            >
              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  {isBn ? 'ইংরেজি নাম' : 'Label (EN)'}
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={link.label.en}
                  onChange={(e) =>
                    updateLink(idx, { label: { ...link.label, en: e.target.value } })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  {isBn ? 'বাংলা নাম' : 'Label (BN)'}
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={link.label.bn}
                  onChange={(e) =>
                    updateLink(idx, { label: { ...link.label, bn: e.target.value } })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  {isBn ? 'রুট বা URL (/page/slug বা https://...)' : 'Route / URL (/page/slug)'}
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={link.href}
                  onChange={(e) => updateLink(idx, { href: e.target.value })}
                  placeholder="/page/about"
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
              <div className="flex items-center justify-end gap-1 md:col-span-2 md:pt-4">
                <button
                  type="button"
                  disabled={!canWrite || idx === 0}
                  onClick={() => moveLink(idx, -1)}
                  title={isBn ? 'উপরে নিন' : 'Move up'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-200 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canWrite || idx === links.length - 1}
                  onClick={() => moveLink(idx, 1)}
                  title={isBn ? 'নিচে নিন' : 'Move down'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-200 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canWrite || links.length <= 1}
                  onClick={() => removeLink(idx)}
                  title={isBn ? 'মুছে ফেলুন' : 'Delete link'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-800 text-red-600 disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const openCreatePageModal = () => {
    const newSlug = `page-${Date.now().toString(36)}`;
    setPageDraft({
      slug: newSlug,
      title: { en: 'New Page Title', bn: 'নতুন পাতার শিরোনাম' },
      subtitle: { en: 'Subtitle or tagline for this page', bn: 'এই পাতার সংক্ষিপ্ত সাবটাইটেল বা ট্যাগলাইন' },
      lastUpdated: 'November 2026',
      isCustom: true,
      sections: [
        {
          id: makeId('sec'),
          type: 'paragraph',
          heading: { en: '1. Introduction', bn: '১. ভূমিকা' },
          body: {
            en: 'Write your page content paragraphs here in English.',
            bn: 'এখানে আপনার পাতার মূল বিষয়বস্তু বাংলায় লিখুন।'
          }
        }
      ]
    });
    setEditingSlug(newSlug);
  };

  const openEditPageModal = (slug: string) => {
    const target = dynamicPages[slug];
    if (!target) return;
    setPageDraft(JSON.parse(JSON.stringify(target)));
    setEditingSlug(slug);
  };

  const savePageDraft = () => {
    if (!pageDraft) return;
    const cleanSlug = pageDraft.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!cleanSlug) {
      onFeedback('error', isBn ? 'অনুগ্রহ করে সঠিক স্লাগ দিন।' : 'Please enter a valid page slug.');
      return;
    }

    setDraft((prev) => {
      const updatedPages = { ...(prev.dynamicPages || {}) };
      if (editingSlug && editingSlug !== cleanSlug) {
        delete updatedPages[editingSlug];
      }
      updatedPages[cleanSlug] = {
        ...pageDraft,
        slug: cleanSlug,
      };
      return {
        ...prev,
        dynamicPages: updatedPages,
      };
    });

    onFeedback('success', isBn ? 'পাতা সফলভাবে সংরক্ষণ করা হয়েছে!' : 'Page saved successfully!');
    setEditingSlug(null);
    setPageDraft(null);
  };

  const deletePage = (slug: string) => {
    setDraft((prev) => {
      const updatedPages = { ...(prev.dynamicPages || {}) };
      delete updatedPages[slug];
      return {
        ...prev,
        dynamicPages: updatedPages,
      };
    });
    onFeedback('success', isBn ? 'পাতাটি মুছে ফেলা হয়েছে।' : 'Page deleted successfully.');
    setDeleteConfirmSlug(null);
  };

  const pagesArray = (Object.values(dynamicPages) as DynamicCmsPage[]);

  return (
    <div className="space-y-8">
      {/* SECTION 1: FOOTER COLUMNS & LINKS MANAGEMENT */}
      <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 className="text-xl font-bold text-[#331103] dark:text-slate-100">
            {isBn ? 'ফুটার কলাম ও মেনু লিংক ব্যবস্থাপনা' : 'Footer Columns & Menu Links Management'}
          </h3>
          <p className="mt-1 text-sm text-[#331103]/75 dark:text-slate-300">
            {isBn
              ? 'ফুটার কলামের শিরোনাম এবং প্রতিটি লিংকের লেবেল ও রুট (/page/slug) পরিবর্তন, নতুন লিংক যোগ বা পুনর্বিন্যাস করুন।'
              : 'Customize footer column headings and manage links pointing to internal CMS pages or external URLs.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Column 1 Headings */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'কলাম ১ (Explore) শিরোনাম' : 'Column 1 (Explore) Heading'}
            </h4>
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  English
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={draft.navigation.footerExploreHeading.en}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: {
                        ...prev.navigation,
                        footerExploreHeading: { ...prev.navigation.footerExploreHeading, en: e.target.value },
                      },
                    }))
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  বাংলা
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={draft.navigation.footerExploreHeading.bn}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: {
                        ...prev.navigation,
                        footerExploreHeading: { ...prev.navigation.footerExploreHeading, bn: e.target.value },
                      },
                    }))
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bangla text-[#331103] dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Column 2 Headings */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'কলাম ২ (Information/Trust) শিরোনাম' : 'Column 2 (Information) Heading'}
            </h4>
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  English
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={draft.navigation.footerInfoHeading.en}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: {
                        ...prev.navigation,
                        footerInfoHeading: { ...prev.navigation.footerInfoHeading, en: e.target.value },
                      },
                    }))
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  বাংলা
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={draft.navigation.footerInfoHeading.bn}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      navigation: {
                        ...prev.navigation,
                        footerInfoHeading: { ...prev.navigation.footerInfoHeading, bn: e.target.value },
                      },
                    }))
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bangla text-[#331103] dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-2">
          {renderNavLinksEditor(isBn ? 'কলাম ১ লিংকসমূহ (Explore Links)' : 'Column 1 Links (Explore)', footerExploreLinks, updateExploreLinks)}
          {renderNavLinksEditor(isBn ? 'কলাম ২ লিংকসমূহ (Information Links)' : 'Column 2 Links (Information)', footerInfoLinks, updateInfoLinks)}
        </div>
      </div>

      {/* SECTION 2: DYNAMIC FOOTER PAGES & STATIC CONTENT MANAGER */}
      <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#141D33] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'ফুটার পাতা ও স্ট্যাটিক কন্টেন্ট ম্যানেজার' : 'Footer Pages & Static Content Manager'}
            </h3>
            <p className="mt-1 text-sm text-[#331103]/75 dark:text-slate-300">
              {isBn
                ? 'ফুটার লিংকের পেছনের বিস্তারিত পাতাগুলো (যেমন: এবাউট, পলিসি, টার্মস, কন্টাক্ট বা নতুন কাস্টম পাতা) তৈরি ও সম্পাদনা করুন।'
                : 'Create, upload, edit, or delete dynamic pages linked from the footer with rich sections (headings, paragraphs, lists, FAQs).'}
            </p>
          </div>

          <button
            type="button"
            onClick={openCreatePageModal}
            disabled={!canWrite}
            className="zippy-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>{isBn ? 'নতুন পাতা তৈরি করুন' : 'Create / Upload New Page'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagesArray.map((page) => (
            <div
              key={page.slug}
              className="flex flex-col justify-between rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-2.5 py-0.5 text-xs font-mono font-bold text-[var(--zippy-teal)]">
                    /page/{page.slug}
                  </span>
                  <span className="text-xs font-semibold text-[#331103]/60 dark:text-slate-400">
                    {page.lastUpdated || 'November 2026'}
                  </span>
                </div>
                <h4 className="mt-3 text-lg font-bold text-[#331103] dark:text-slate-100">
                  {page.title[language] || page.title.en}
                </h4>
                <p className="mt-1 text-xs text-[#331103]/75 dark:text-slate-300 line-clamp-2">
                  {page.subtitle ? (page.subtitle[language] || page.subtitle.en) : `${page.sections.length} sections`}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#331103]/10 dark:border-slate-800 pt-3">
                <a
                  href={`/page/${page.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--zippy-primary)] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
                </a>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditPageModal(page.slug)}
                    disabled={!canWrite}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
                    title={isBn ? 'সম্পাদনা করুন' : 'Edit Page'}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmSlug(page.slug)}
                    disabled={!canWrite || ['about', 'privacy', 'terms', 'contact', 'faq'].includes(page.slug)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-800 text-red-600 disabled:opacity-35"
                    title={isBn ? 'মুছে ফেলুন' : 'Delete Page'}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EDIT / CREATE PAGE MODAL */}
      {pageDraft && editingSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[32px] border-2 border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-[#1E293B] p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#331103]/10 dark:border-slate-700 pb-4">
              <h3 className="text-xl font-bold text-[#331103] dark:text-slate-100">
                {isBn ? 'পাতা সম্পাদনা করুন (Page Editor)' : 'Dynamic Page Editor'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingSlug(null);
                  setPageDraft(null);
                }}
                className="rounded-full p-2 text-[#331103]/75 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'URL স্লাগ (Slug)' : 'URL Slug'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.slug}
                    onChange={(e) => setPageDraft({ ...pageDraft, slug: e.target.value })}
                    placeholder="e.g. school-licensing"
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-[#331103] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'সর্বশেষ হালনাগাদ ব্যাজ' : 'Last Updated Badge'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.lastUpdated || ''}
                    onChange={(e) => setPageDraft({ ...pageDraft, lastUpdated: e.target.value })}
                    placeholder="November 2026"
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'শিরোনাম (English)' : 'Title (English)'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.title.en}
                    onChange={(e) =>
                      setPageDraft({ ...pageDraft, title: { ...pageDraft.title, en: e.target.value } })
                    }
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'শিরোনাম (বাংলা)' : 'Title (Bangla)'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.title.bn}
                    onChange={(e) =>
                      setPageDraft({ ...pageDraft, title: { ...pageDraft.title, bn: e.target.value } })
                    }
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'সাবটাইটেল (English)' : 'Subtitle (English)'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.subtitle?.en || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        subtitle: { en: e.target.value, bn: pageDraft.subtitle?.bn || '' },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'সাবটাইটেল (বাংলা)' : 'Subtitle (Bangla)'}
                  </label>
                  <input
                    type="text"
                    value={pageDraft.subtitle?.bn || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        subtitle: { en: pageDraft.subtitle?.en || '', bn: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'মূল বিবরণ (English - ঐচ্ছিক)' : 'Full Page Content (English - Optional)'}
                  </label>
                  <textarea
                    rows={4}
                    value={pageDraft.fullContent?.en || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        fullContent: { en: e.target.value, bn: pageDraft.fullContent?.bn || '' },
                      })
                    }
                    placeholder={isBn ? 'পাতার সম্পূর্ণ লেখা এখানে লিখুন...' : 'Enter page content paragraphs here...'}
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-[#331103] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'মূল বিবরণ (বাংলা - ঐচ্ছিক)' : 'Full Page Content (Bangla - Optional)'}
                  </label>
                  <textarea
                    rows={4}
                    value={pageDraft.fullContent?.bn || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        fullContent: { en: pageDraft.fullContent?.en || '', bn: e.target.value },
                      })
                    }
                    placeholder={isBn ? 'বাংলায় পাতার সম্পূর্ণ লেখা লিখুন...' : 'বাংলায় পাতার মূল লেখা এখানে লিখুন...'}
                    className="mt-1 w-full rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-bangla text-[#331103] dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Sections Manager */}
              <div className="space-y-4 pt-4 border-t border-[#331103]/10 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-[#331103] dark:text-slate-100">
                    {isBn ? 'পাতার অনুচ্ছেদসমূহ (Sections)' : 'Page Sections'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setPageDraft({
                        ...pageDraft,
                        sections: [
                          ...pageDraft.sections,
                          {
                            id: makeId('sec'),
                            type: 'paragraph',
                            heading: { en: 'New Section', bn: 'নতুন অনুচ্ছেদ' },
                            body: { en: 'Paragraph text here.', bn: 'এখানে অনুচ্ছেদের বিস্তারিত লিখুন।' },
                          },
                        ],
                      });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isBn ? 'অনুচ্ছেদ যোগ করুন' : 'Add Section'}</span>
                  </button>
                </div>

                {pageDraft.sections.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE]/70 dark:bg-slate-900/50 p-4 text-center text-xs font-medium text-[#331103]/65 dark:text-slate-400">
                    {isBn
                      ? 'এখনো কোনো সেকশন নেই। উপরে মূল বিবরণ লিখুন অথবা "অনুচ্ছেদ যোগ করুন" বাটনে ক্লিক করুন।'
                      : 'No structured sections yet. Use Full Page Content above or click "Add Section".'}
                  </p>
                ) : null}

                <div className="space-y-4">
                  {pageDraft.sections.map((sec, sIdx) => (
                    <div
                      key={sec.id}
                      className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--zippy-primary)]">
                          {isBn ? `অনুচ্ছেদ #${sIdx + 1}` : `Section #${sIdx + 1}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            value={sec.type}
                            onChange={(e) => {
                              const copy = [...pageDraft.sections];
                              copy[sIdx] = { ...sec, type: e.target.value as DynamicCmsSection['type'] };
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="rounded-lg border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-[#331103] dark:text-slate-100"
                          >
                            <option value="paragraph">Paragraph</option>
                            <option value="bullet_list">Bullet List</option>
                            <option value="faq_qa">FAQ / Q&A</option>
                            <option value="callout">Callout Box</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const copy = pageDraft.sections.filter((_, i) => i !== sIdx);
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="text-red-600 hover:text-red-700 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                            {isBn ? 'অনুচ্ছেদ শিরোনাম (EN)' : 'Section Heading (EN)'}
                          </label>
                          <input
                            type="text"
                            value={sec.heading?.en || ''}
                            onChange={(e) => {
                              const copy = [...pageDraft.sections];
                              copy[sIdx] = {
                                ...sec,
                                heading: { en: e.target.value, bn: sec.heading?.bn || '' },
                              };
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                            {isBn ? 'অনুচ্ছেদ শিরোনাম (BN)' : 'Section Heading (BN)'}
                          </label>
                          <input
                            type="text"
                            value={sec.heading?.bn || ''}
                            onChange={(e) => {
                              const copy = [...pageDraft.sections];
                              copy[sIdx] = {
                                ...sec,
                                heading: { en: sec.heading?.en || '', bn: e.target.value },
                              };
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                            {isBn ? 'বিবরণ (EN)' : 'Body Text (EN)'}
                          </label>
                          <textarea
                            rows={3}
                            value={sec.body?.en || ''}
                            onChange={(e) => {
                              const copy = [...pageDraft.sections];
                              copy[sIdx] = {
                                ...sec,
                                body: { en: e.target.value, bn: sec.body?.bn || '' },
                              };
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                            {isBn ? 'বিবরণ (BN)' : 'Body Text (BN)'}
                          </label>
                          <textarea
                            rows={3}
                            value={sec.body?.bn || ''}
                            onChange={(e) => {
                              const copy = [...pageDraft.sections];
                              copy[sIdx] = {
                                ...sec,
                                body: { en: sec.body?.en || '', bn: e.target.value },
                              };
                              setPageDraft({ ...pageDraft, sections: copy });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#331103]/10 dark:border-slate-700 pt-4">
              <button
                type="button"
                onClick={() => {
                  setEditingSlug(null);
                  setPageDraft(null);
                }}
                className="rounded-full border border-[#331103]/20 dark:border-slate-600 px-5 py-2 text-sm font-semibold text-[#331103] dark:text-slate-200 cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={savePageDraft}
                className="zippy-btn-primary rounded-full px-6 py-2 text-sm font-bold shadow-sm cursor-pointer"
              >
                {isBn ? 'সংরক্ষণ করুন' : 'Save Page'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-[28px] border-2 border-[#331103]/15 dark:border-slate-700 bg-white dark:bg-[#1E293B] p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-[#331103] dark:text-slate-100">
              {isBn ? 'পাতা মুছে ফেলতে চান?' : 'Delete Page?'}
            </h3>
            <p className="text-sm text-[#331103]/75 dark:text-slate-300">
              {isBn
                ? `আপনি কি নিশ্চিত যে /page/${deleteConfirmSlug} পাতাটি স্থায়ীভাবে মুছে ফেলতে চান?`
                : `Are you sure you want to permanently delete /page/${deleteConfirmSlug}?`}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmSlug(null)}
                className="rounded-full border border-[#331103]/20 dark:border-slate-600 px-5 py-2 text-sm font-semibold text-[#331103] dark:text-slate-200 cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => deletePage(deleteConfirmSlug)}
                className="rounded-full bg-red-600 px-6 py-2 text-sm font-bold text-white hover:bg-red-700 cursor-pointer shadow-sm"
              >
                {isBn ? 'হ্যাঁ, মুছুন' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
