import React, { useState } from 'react';
import {
  PanelBottom,
  FileCode2,
  Upload,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_DYNAMIC_PAGES,
  FooterColumn,
  SiteNavLink,
} from '../../types/siteConfig';
import { createEmptyCmsPage, slugify } from './bookEditorSchema';
import { useAuth } from '../../context/AuthContext';
import { uploadAdminMediaFile } from './cmsApi';

export function AdminFooterPagesTab() {
  const { draftConfig, updateDraftConfig, saveDraftChanges, publishSiteConfig } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();

  const pageSlugs = Object.keys(draftConfig.dynamicPages);
  const [selectedSlug, setSelectedSlug] = useState<string>(pageSlugs[0] || 'about');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newColumnEn, setNewColumnEn] = useState('');
  const [newColumnBn, setNewColumnBn] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const activePage = draftConfig.dynamicPages[selectedSlug] || draftConfig.dynamicPages[pageSlugs[0]];

  const handleFooterLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadAdminMediaFile(token, file);
      updateDraftConfig((p) => ({
        ...p,
        branding: { ...p.branding, footerLogoUrl: url },
      }));
      setUploadError(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Logo upload failed');
    }
  };

  // Footer Column Helpers
  const addFooterColumn = () => {
    if (!newColumnEn.trim() && !newColumnBn.trim()) return;
    const col: FooterColumn = {
      id: `col_${Date.now()}`,
      heading: {
        en: newColumnEn.trim() || newColumnBn.trim(),
        bn: newColumnBn.trim() || newColumnEn.trim(),
      },
      links: [],
    };
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: [...p.navigation.footerColumns, col],
      },
    }));
    setNewColumnEn('');
    setNewColumnBn('');
  };

  const updateFooterColumnHeading = (colId: string, langKey: 'en' | 'bn', value: string) => {
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: p.navigation.footerColumns.map((c) =>
          c.id === colId ? { ...c, heading: { ...c.heading, [langKey]: value } } : c,
        ),
      },
    }));
  };

  const removeFooterColumn = (colId: string) => {
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: p.navigation.footerColumns.filter((c) => c.id !== colId),
      },
    }));
  };

  const addLinkToColumn = (colId: string) => {
    const newLink: SiteNavLink = {
      id: `fl_${Date.now()}`,
      label: { en: 'New Link', bn: 'নতুন লিংক' },
      href: '/',
      visible: true,
    };
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: p.navigation.footerColumns.map((c) =>
          c.id === colId ? { ...c, links: [...c.links, newLink] } : c,
        ),
      },
    }));
  };

  const updateColumnLink = (colId: string, linkId: string, patch: Partial<SiteNavLink>) => {
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: p.navigation.footerColumns.map((c) =>
          c.id === colId
            ? {
                ...c,
                links: c.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)),
              }
            : c,
        ),
      },
    }));
  };

  const removeColumnLink = (colId: string, linkId: string) => {
    updateDraftConfig((p) => ({
      ...p,
      navigation: {
        ...p.navigation,
        footerColumns: p.navigation.footerColumns.map((c) =>
          c.id === colId ? { ...c, links: c.links.filter((l) => l.id !== linkId) } : c,
        ),
      },
    }));
  };

  // Dynamic / Legal CMS Pages Helpers
  const handleCreateCustomPage = () => {
    const cleanSlug = slugify(newPageSlug);
    if (!cleanSlug) return;
    if (draftConfig.dynamicPages[cleanSlug]) {
      setSelectedSlug(cleanSlug);
      setNewPageSlug('');
      return;
    }
    const created = createEmptyCmsPage(cleanSlug, 'draft');
    updateDraftConfig((p) => ({
      ...p,
      dynamicPages: {
        ...p.dynamicPages,
        [cleanSlug]: created,
      },
    }));
    setSelectedSlug(cleanSlug);
    setNewPageSlug('');
  };

  const updateActivePage = (patch: Partial<NonNullable<typeof activePage>>) => {
    if (!activePage) return;
    updateDraftConfig((p) => ({
      ...p,
      dynamicPages: {
        ...p.dynamicPages,
        [activePage.slug]: {
          ...p.dynamicPages[activePage.slug],
          ...patch,
          lastUpdated: new Date().toISOString().slice(0, 10),
        },
      },
    }));
  };

  const removeOrResetActivePage = () => {
    if (!activePage) return;
    if (activePage.isSystemLegal && DEFAULT_DYNAMIC_PAGES[activePage.slug]) {
      updateDraftConfig((p) => ({
        ...p,
        dynamicPages: {
          ...p.dynamicPages,
          [activePage.slug]: structuredClone(DEFAULT_DYNAMIC_PAGES[activePage.slug]),
        },
      }));
      return;
    }
    const remainingKeys = Object.keys(draftConfig.dynamicPages).filter(
      (k) => k !== activePage.slug,
    );
    updateDraftConfig((p) => {
      const nextPages = { ...p.dynamicPages };
      delete nextPages[activePage.slug];
      return { ...p, dynamicPages: nextPages };
    });
    setSelectedSlug(remainingKeys[0] || 'about');
  };

  return (
    <div className="space-y-6">
      {uploadError && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {/* 1. FOOTER LOGO & COLUMNS */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <PanelBottom className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'ফুটার লোগো ও ডাইনামিক কলাম/লিংক'
                  : 'Footer Logo & Dynamic Columns / Links'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                branding.footerLogoUrl · navigation.footerColumns
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateDraftConfig((p) => ({
                  ...p,
                  branding: { ...p.branding, footerLogoUrl: '' },
                  navigation: {
                    ...p.navigation,
                    footerColumns: structuredClone(DEFAULT_SITE_CONFIG.navigation.footerColumns),
                    footerExploreLinks: structuredClone(
                      DEFAULT_SITE_CONFIG.navigation.footerExploreLinks
                    ),
                    footerInfoLinks: structuredClone(
                      DEFAULT_SITE_CONFIG.navigation.footerInfoLinks
                    ),
                    footerExploreHeading: structuredClone(
                      DEFAULT_SITE_CONFIG.navigation.footerExploreHeading
                    ),
                    footerInfoHeading: structuredClone(
                      DEFAULT_SITE_CONFIG.navigation.footerInfoHeading
                    ),
                  },
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ফুটার রিসেট' : 'Reset Footer'}</span>
            </button>
            <button
              type="button"
              onClick={saveDraftChanges}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
            >
              {lang === 'bn' ? 'ড্রাফট সেভ' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={publishSiteConfig}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              {lang === 'bn' ? 'পাবলিশ' : 'Publish'}
            </button>
          </div>
        </div>

        {/* Footer Logo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
              {lang === 'bn'
                ? 'ফুটার লোগো (branding.footerLogoUrl)'
                : 'Footer Logo (branding.footerLogoUrl)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftConfig.branding.footerLogoUrl}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    branding: { ...p.branding, footerLogoUrl: e.target.value },
                  }))
                }
                placeholder="https://... or upload footer logo"
                className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFooterLogoUpload}
                  className="hidden"
                />
              </label>
              {draftConfig.branding.footerLogoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: { ...p.branding, footerLogoUrl: '' },
                    }))
                  }
                  className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200"
                >
                  {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl p-4 bg-[#331103] text-[#FAF7EE] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {draftConfig.branding.footerLogoUrl ? (
                <img
                  src={draftConfig.branding.footerLogoUrl}
                  alt="Footer Logo Preview"
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto max-w-[120px] object-contain"
                />
              ) : (
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FF5D1E] text-white font-bold text-sm">
                  {(draftConfig.branding.siteName[lang] || 'Z').slice(0, 1)}
                </span>
              )}
              <span className="font-bold text-sm">
                {draftConfig.branding.siteName[lang] || draftConfig.branding.siteName.en}
              </span>
            </div>
            <span className="text-[11px] opacity-75">
              {lang === 'bn' ? 'ফুটার লোগো প্রিভিউ' : 'Footer Logo Preview'}
            </span>
          </div>
        </div>

        {/* Footer Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[var(--zippy-border)]">
          {draftConfig.navigation.footerColumns.map((col) => (
            <div
              key={col.id}
              className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="grid grid-cols-2 gap-2 flex-1">
                  <input
                    type="text"
                    value={col.heading.en}
                    onChange={(e) => updateFooterColumnHeading(col.id, 'en', e.target.value)}
                    placeholder="Column Heading (EN)"
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                  <input
                    type="text"
                    value={col.heading.bn}
                    onChange={(e) => updateFooterColumnHeading(col.id, 'bn', e.target.value)}
                    placeholder="কলাম শিরোনাম (বাংলা)"
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeFooterColumn(col.id)}
                  className="p-1.5 rounded-lg text-red-600 border border-red-200 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {col.links.map((l) => (
                  <div key={l.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={l.label.en}
                      onChange={(e) =>
                        updateColumnLink(col.id, l.id, {
                          label: { ...l.label, en: e.target.value },
                        })
                      }
                      placeholder="EN"
                      className="col-span-4 px-2 py-1 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                    />
                    <input
                      type="text"
                      value={l.label.bn}
                      onChange={(e) =>
                        updateColumnLink(col.id, l.id, {
                          label: { ...l.label, bn: e.target.value },
                        })
                      }
                      placeholder="বাংলা"
                      className="col-span-4 px-2 py-1 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                    />
                    <input
                      type="text"
                      value={l.href}
                      onChange={(e) => updateColumnLink(col.id, l.id, { href: e.target.value })}
                      placeholder="/slug"
                      className="col-span-2 px-2 py-1 rounded-lg text-xs font-mono border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                    />
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => updateColumnLink(col.id, l.id, { visible: !l.visible })}
                        className="p-1 rounded border border-[var(--zippy-border)]"
                      >
                        {l.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeColumnLink(col.id, l.id)}
                        className="p-1 rounded border border-red-200 text-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addLinkToColumn(col.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--zippy-primary)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'লিংক যোগ করুন' : 'Add Link to Column'}</span>
              </button>
            </div>
          ))}
        </div>

        {/* Add Column */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
          <input
            type="text"
            value={newColumnEn}
            onChange={(e) => setNewColumnEn(e.target.value)}
            placeholder="New Column Heading (EN)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
          />
          <input
            type="text"
            value={newColumnBn}
            onChange={(e) => setNewColumnBn(e.target.value)}
            placeholder="নতুন কলাম শিরোনাম (বাংলা)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
          />
          <button
            type="button"
            onClick={addFooterColumn}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'নতুন কলাম যোগ' : 'Add Footer Column'}</span>
          </button>
        </div>
      </section>

      {/* 2. LEGAL & CUSTOM SLUG CMS PAGES */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'ফুটার পেজ ও কাস্টম স্লাগ CMS (About, Privacy, Terms, Contact)'
                  : 'Footer Legal Pages & Custom Slug CMS'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                dynamicPages[slug] — Markdown/Text (en & bn) + Modular Sections
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newPageSlug}
              onChange={(e) => setNewPageSlug(e.target.value)}
              placeholder="custom-slug (e.g. faq)"
              className="px-3 py-1.5 rounded-xl text-xs font-mono border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] w-44"
            />
            <button
              type="button"
              onClick={handleCreateCustomPage}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'নতুন পেজ' : 'New Page'}</span>
            </button>
          </div>
        </div>

        {/* Page Selector Pills/Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--zippy-surface-bg)]">
          {pageSlugs.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => setSelectedSlug(slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedSlug === slug
                  ? 'bg-[var(--zippy-card-bg)] text-[var(--zippy-text)]'
                  : 'text-[var(--zippy-text-muted)]'
              }`}
            >
              /{slug}
            </button>
          ))}
        </div>

        {activePage && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[var(--zippy-text-muted)] font-mono">
                Slug: /{activePage.slug} · Last Updated: {activePage.lastUpdated || 'Not edited yet'}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={activePage.status}
                  onChange={(e) =>
                    updateActivePage({ status: e.target.value as 'draft' | 'published' })
                  }
                  className="px-3 py-1.5 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                >
                  <option value="published">{lang === 'bn' ? 'পাবলিশড' : 'Published'}</option>
                  <option value="draft">{lang === 'bn' ? 'ড্রাফট' : 'Draft'}</option>
                </select>
                <button
                  type="button"
                  onClick={removeOrResetActivePage}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {activePage.isSystemLegal
                      ? lang === 'bn'
                        ? 'কন্টেন্ট রিসেট'
                        : 'Reset Page'
                      : lang === 'bn'
                        ? 'পেজ রিমুভ'
                        : 'Remove Page'}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  Page Title (English)
                </label>
                <input
                  type="text"
                  value={activePage.title.en}
                  onChange={(e) =>
                    updateActivePage({ title: { ...activePage.title, en: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  পেজ শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={activePage.title.bn}
                  onChange={(e) =>
                    updateActivePage({ title: { ...activePage.title, bn: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  Subtitle (English)
                </label>
                <input
                  type="text"
                  value={activePage.subtitle.en}
                  onChange={(e) =>
                    updateActivePage({ subtitle: { ...activePage.subtitle, en: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  সাবটাইটেল (বাংলা)
                </label>
                <input
                  type="text"
                  value={activePage.subtitle.bn}
                  onChange={(e) =>
                    updateActivePage({ subtitle: { ...activePage.subtitle, bn: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  Full Content (English Markdown / Text)
                </label>
                <textarea
                  rows={6}
                  value={activePage.fullContent.en}
                  onChange={(e) =>
                    updateActivePage({
                      fullContent: { ...activePage.fullContent, en: e.target.value },
                    })
                  }
                  placeholder="Write page content in Markdown or plain text..."
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  সম্পূর্ণ কন্টেন্ট (বাংলা Markdown / টেক্সট)
                </label>
                <textarea
                  rows={6}
                  value={activePage.fullContent.bn}
                  onChange={(e) =>
                    updateActivePage({
                      fullContent: { ...activePage.fullContent, bn: e.target.value },
                    })
                  }
                  placeholder="বাংলায় পেজের মূল লেখা লিখুন..."
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
            </div>

            {/* Modular Sections */}
            <div className="pt-3 border-t border-[var(--zippy-border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--zippy-text-muted)]">
                  {lang === 'bn' ? 'মডুলার কন্টেন্ট সেকশন সমূহ' : 'Modular Content Sections'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateActivePage({
                      sections: [
                        ...activePage.sections,
                        {
                          id: `cms_sec_${Date.now()}`,
                          heading: { en: '', bn: '' },
                          body: { en: '', bn: '' },
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--zippy-primary)]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'সেকশন যোগ করুন' : 'Add Section'}</span>
                </button>
              </div>

              {activePage.sections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-3.5 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="grid grid-cols-2 gap-2 flex-1">
                      <input
                        type="text"
                        value={sec.heading.en}
                        onChange={(e) =>
                          updateActivePage({
                            sections: activePage.sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, heading: { ...s.heading, en: e.target.value } }
                                : s,
                            ),
                          })
                        }
                        placeholder="Heading (EN)"
                        className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                      />
                      <input
                        type="text"
                        value={sec.heading.bn}
                        onChange={(e) =>
                          updateActivePage({
                            sections: activePage.sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, heading: { ...s.heading, bn: e.target.value } }
                                : s,
                            ),
                          })
                        }
                        placeholder="শিরোনাম (বাংলা)"
                        className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePage({
                          sections: activePage.sections.filter((s) => s.id !== sec.id),
                        })
                      }
                      className="p-1.5 rounded-lg border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <textarea
                      rows={2}
                      value={sec.body.en}
                      onChange={(e) =>
                        updateActivePage({
                          sections: activePage.sections.map((s) =>
                            s.id === sec.id
                              ? { ...s, body: { ...s.body, en: e.target.value } }
                              : s,
                          ),
                        })
                      }
                      placeholder="Body (EN)"
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                    />
                    <textarea
                      rows={2}
                      value={sec.body.bn}
                      onChange={(e) =>
                        updateActivePage({
                          sections: activePage.sections.map((s) =>
                            s.id === sec.id
                              ? { ...s, body: { ...s.body, bn: e.target.value } }
                              : s,
                          ),
                        })
                      }
                      placeholder="মূল লেখা (বাংলা)"
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
