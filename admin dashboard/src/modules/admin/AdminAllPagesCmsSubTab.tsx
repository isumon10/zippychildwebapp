import React, { useState } from 'react';
import { LayoutGrid, Eye, EyeOff, Plus, Trash2, RotateCcw } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { DEFAULT_SITE_CONFIG, PageSectionItem } from '../../types/siteConfig';

export function AdminAllPagesCmsSubTab() {
  const { draftConfig, updateDraftConfig, saveDraftChanges, publishSiteConfig } = useContent();
  const { lang } = useLanguage();

  const [pageFilter, setPageFilter] = useState<'all' | PageSectionItem['pageKey']>('all');
  const [newPageKey, setNewPageKey] = useState<PageSectionItem['pageKey']>('home');
  const [newLabelEn, setNewLabelEn] = useState('');
  const [newLabelBn, setNewLabelBn] = useState('');

  const filtered = draftConfig.pageSections.filter(
    (s) => pageFilter === 'all' || s.pageKey === pageFilter,
  );

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabelEn.trim() && !newLabelBn.trim()) return;
    const item: PageSectionItem = {
      id: `sec_${Date.now()}`,
      pageKey: newPageKey,
      sectionKey: `custom_${Date.now()}`,
      label: {
        en: newLabelEn.trim() || newLabelBn.trim(),
        bn: newLabelBn.trim() || newLabelEn.trim(),
      },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    };
    updateDraftConfig((p) => ({
      ...p,
      pageSections: [...p.pageSections, item],
    }));
    setNewLabelEn('');
    setNewLabelBn('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5">
        <div className="flex items-center gap-2.5">
          <LayoutGrid className="w-5 h-5 text-[var(--zippy-primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'সব পেজের সেকশন ও টেক্সট CMS' : 'All Pages Section & Copy CMS'}
            </h2>
            <p className="text-xs text-[var(--zippy-text-muted)]">
              {lang === 'bn'
                ? 'হোম, ক্যাটালগ, সিরিজ ও আর্টিকেল পেজের সেকশন দৃশ্যমানতা এবং শিরোনাম এডিট করুন'
                : 'Control section visibility and bilingual headings across site pages'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateDraftConfig((p) => ({
                ...p,
                pageSections: structuredClone(DEFAULT_SITE_CONFIG.pageSections),
              }))
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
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

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--zippy-surface-bg)] w-fit">
        {(['all', 'home', 'catalog', 'series', 'blog', 'reader'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPageFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              pageFilter === k
                ? 'bg-[var(--zippy-card-bg)] text-[var(--zippy-text)]'
                : 'text-[var(--zippy-text-muted)]'
            }`}
          >
            {k === 'all' ? (lang === 'bn' ? 'সব পেজ' : 'All Pages') : k.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Sections List */}
      <div className="space-y-4">
        {filtered.map((sec) => (
          <div
            key={sec.id}
            className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-[var(--zippy-text)]">
                  {sec.label[lang] || sec.label.en}
                </div>
                <div className="text-xs text-[var(--zippy-text-muted)] font-mono">
                  {sec.pageKey} · {sec.sectionKey}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateDraftConfig((p) => ({
                      ...p,
                      pageSections: p.pageSections.map((item) =>
                        item.id === sec.id ? { ...item, visible: !item.visible } : item,
                      ),
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    sec.visible
                      ? 'border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-400'
                      : 'border-[var(--zippy-border)] text-[var(--zippy-text-muted)]'
                  }`}
                >
                  {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{sec.visible ? (lang === 'bn' ? 'দৃশ্যমান' : 'Visible') : lang === 'bn' ? 'লুকানো' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateDraftConfig((p) => ({
                      ...p,
                      pageSections: p.pageSections.filter((item) => item.id !== sec.id),
                    }))
                  }
                  className="p-2 rounded-xl border border-red-200 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={sec.heading.en}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    pageSections: p.pageSections.map((item) =>
                      item.id === sec.id
                        ? { ...item, heading: { ...item.heading, en: e.target.value } }
                        : item,
                    ),
                  }))
                }
                placeholder="Section Heading (English)"
                className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <input
                type="text"
                value={sec.heading.bn}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    pageSections: p.pageSections.map((item) =>
                      item.id === sec.id
                        ? { ...item, heading: { ...item.heading, bn: e.target.value } }
                        : item,
                    ),
                  }))
                }
                placeholder="সেকশন শিরোনাম (বাংলা)"
                className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <input
                type="text"
                value={sec.subheading.en}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    pageSections: p.pageSections.map((item) =>
                      item.id === sec.id
                        ? { ...item, subheading: { ...item.subheading, en: e.target.value } }
                        : item,
                    ),
                  }))
                }
                placeholder="Subheading (English)"
                className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <input
                type="text"
                value={sec.subheading.bn}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    pageSections: p.pageSections.map((item) =>
                      item.id === sec.id
                        ? { ...item, subheading: { ...item.subheading, bn: e.target.value } }
                        : item,
                    ),
                  }))
                }
                placeholder="সাবহেডিং (বাংলা)"
                className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Add Section Block */}
      <form
        onSubmit={handleAddSection}
        className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-center"
      >
        <select
          value={newPageKey}
          onChange={(e) => setNewPageKey(e.target.value as PageSectionItem['pageKey'])}
          className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
        >
          <option value="home">Home</option>
          <option value="catalog">Catalog</option>
          <option value="series">Series</option>
          <option value="blog">Blog</option>
          <option value="reader">Reader</option>
        </select>
        <input
          type="text"
          value={newLabelEn}
          onChange={(e) => setNewLabelEn(e.target.value)}
          placeholder="Section Name (EN)"
          className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
        />
        <input
          type="text"
          value={newLabelBn}
          onChange={(e) => setNewLabelBn(e.target.value)}
          placeholder="সেকশনের নাম (বাংলা)"
          className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'সেকশন যোগ' : 'Add Section'}</span>
        </button>
      </form>
    </div>
  );
}
