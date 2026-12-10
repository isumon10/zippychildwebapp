import React, { useState } from 'react';
import {
  Upload,
  Trash2,
  Plus,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Globe,
  Palette,
  Menu as MenuIcon,
  Share2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_LIGHT_PALETTE,
  DEFAULT_DARK_PALETTE,
  DEFAULT_TYPOGRAPHY,
  SiteNavLink,
} from '../../types/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { uploadAdminMediaFile } from './cmsApi';

export function AdminSiteCustomizerTab() {
  const { draftConfig, updateDraftConfig, saveDraftChanges, publishSiteConfig } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [newLinkLabelEn, setNewLinkLabelEn] = useState('');
  const [newLinkLabelBn, setNewLinkLabelBn] = useState('');
  const [newLinkHref, setNewLinkHref] = useState('');

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'faviconUrl' | 'authLoginImage' | 'authSignupImage',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadAdminMediaFile(token, file);
      updateDraftConfig((prev) => ({
        ...prev,
        branding: { ...prev.branding, [field]: url },
      }));
      setUploadError(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
    }
  };

  const handleAddHeaderLink = () => {
    if (!newLinkLabelEn.trim() && !newLinkLabelBn.trim()) return;
    const item: SiteNavLink = {
      id: `nav_${Date.now()}`,
      label: {
        en: newLinkLabelEn.trim() || newLinkLabelBn.trim(),
        bn: newLinkLabelBn.trim() || newLinkLabelEn.trim(),
      },
      href: newLinkHref.trim() || '/',
      visible: true,
    };
    updateDraftConfig((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        headerLinks: [...prev.navigation.headerLinks, item],
      },
    }));
    setNewLinkLabelEn('');
    setNewLinkLabelBn('');
    setNewLinkHref('');
  };

  const moveHeaderLink = (index: number, dir: -1 | 1) => {
    updateDraftConfig((prev) => {
      const list = [...prev.navigation.headerLinks];
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(index, 1);
      list.splice(target, 0, moved);
      return {
        ...prev,
        navigation: { ...prev.navigation, headerLinks: list },
      };
    });
  };

  const updateHeaderLink = (id: string, patch: Partial<SiteNavLink>) => {
    updateDraftConfig((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        headerLinks: prev.navigation.headerLinks.map((l) =>
          l.id === id ? { ...l, ...patch } : l,
        ),
      },
    }));
  };

  const removeHeaderLink = (id: string) => {
    updateDraftConfig((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        headerLinks: prev.navigation.headerLinks.filter((l) => l.id !== id),
      },
    }));
  };

  const resetHeaderToDefault = () => {
    updateDraftConfig((prev) => ({
      ...prev,
      branding: {
        ...prev.branding,
        siteName: structuredClone(DEFAULT_SITE_CONFIG.branding.siteName),
        logoUrl: '',
      },
      navigation: {
        ...prev.navigation,
        headerLinks: structuredClone(DEFAULT_SITE_CONFIG.navigation.headerLinks),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {uploadError && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {uploadError}
        </div>
      )}

      {/* 1. HEADER & BRAND IDENTITY */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <MenuIcon className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'হেডার লোগো, সাইটের নাম ও মেনু লিস্ট'
                  : 'Header Logo, Site Name & Navigation Menu'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                branding.logoUrl · branding.siteName · navigation.headerLinks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetHeaderToDefault}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'হেডার রিসেট' : 'Reset Header'}</span>
          </button>
        </div>

        {/* Site Name & Logo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  Site Name (English)
                </label>
                <input
                  type="text"
                  value={draftConfig.branding.siteName.en}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: {
                        ...p.branding,
                        siteName: { ...p.branding.siteName, en: e.target.value },
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  সাইটের নাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={draftConfig.branding.siteName.bn}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: {
                        ...p.branding,
                        siteName: { ...p.branding.siteName, bn: e.target.value },
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn' ? 'হেডার লোগো (URL বা ফাইল আপলোড)' : 'Header Logo (URL or File Upload)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftConfig.branding.logoUrl}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: { ...p.branding, logoUrl: e.target.value },
                    }))
                  }
                  placeholder="https://... or upload logo"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'logoUrl')}
                    className="hidden"
                  />
                </label>
                {draftConfig.branding.logoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, logoUrl: '' },
                      }))
                    }
                    className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200 hover:bg-red-50"
                  >
                    {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Live Header Preview Box */}
          <div className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)] p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-[var(--zippy-text-muted)] mb-2">
              {lang === 'bn' ? 'হেডার প্রিভিউ' : 'Header Preview'}
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[var(--zippy-card-bg)] border border-[var(--zippy-border)]">
              <div className="flex items-center gap-2.5 min-w-0">
                {draftConfig.branding.logoUrl ? (
                  <img
                    src={draftConfig.branding.logoUrl}
                    alt={draftConfig.branding.siteName[lang] || 'Logo'}
                    referrerPolicy="no-referrer"
                    className="h-8 w-auto max-w-[120px] object-contain"
                  />
                ) : (
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FF5D1E] text-white font-bold text-sm">
                    {(draftConfig.branding.siteName[lang] || 'Z').slice(0, 1)}
                  </span>
                )}
                <span className="font-bold text-base text-[var(--zippy-text)] truncate">
                  {draftConfig.branding.siteName[lang] || draftConfig.branding.siteName.en}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--zippy-text-muted)]">
                {draftConfig.navigation.headerLinks
                  .filter((l) => l.visible)
                  .slice(0, 4)
                  .map((l) => (
                    <span key={l.id} className="truncate max-w-[80px]">
                      {l.label[lang] || l.label.en}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Header Links Editor */}
        <div className="pt-3 border-t border-[var(--zippy-border)] space-y-3">
          <div className="text-xs font-semibold text-[var(--zippy-text-muted)]">
            {lang === 'bn' ? 'হেডার মেনু আইটেম সমূহ' : 'Header Menu Links'}
          </div>

          {draftConfig.navigation.headerLinks.length === 0 ? (
            <p className="text-xs text-[var(--zippy-text-muted)] py-3">
              {lang === 'bn' ? 'কোনো মেনু লিংক নেই।' : 'No header navigation links configured.'}
            </p>
          ) : (
            <div className="space-y-2">
              {draftConfig.navigation.headerLinks.map((link, idx) => (
                <div
                  key={link.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                >
                  <input
                    type="text"
                    value={link.label.en}
                    onChange={(e) =>
                      updateHeaderLink(link.id, {
                        label: { ...link.label, en: e.target.value },
                      })
                    }
                    placeholder="Label (EN)"
                    className="md:col-span-3 px-3 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                  <input
                    type="text"
                    value={link.label.bn}
                    onChange={(e) =>
                      updateHeaderLink(link.id, {
                        label: { ...link.label, bn: e.target.value },
                      })
                    }
                    placeholder="লেবেল (বাংলা)"
                    className="md:col-span-3 px-3 py-1.5 rounded-lg text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                  <input
                    type="text"
                    value={link.href}
                    onChange={(e) => updateHeaderLink(link.id, { href: e.target.value })}
                    placeholder="/slug or https://..."
                    className="md:col-span-3 px-3 py-1.5 rounded-lg text-xs font-mono border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                  <div className="md:col-span-3 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => updateHeaderLink(link.id, { visible: !link.visible })}
                      className="p-1.5 rounded-lg border border-[var(--zippy-border)] text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
                      title={link.visible ? 'Hide link' : 'Show link'}
                    >
                      {link.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveHeaderLink(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg border border-[var(--zippy-border)] disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveHeaderLink(idx, 1)}
                      disabled={idx === draftConfig.navigation.headerLinks.length - 1}
                      className="p-1.5 rounded-lg border border-[var(--zippy-border)] disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHeaderLink(link.id)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add New Header Link */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-2">
            <input
              type="text"
              value={newLinkLabelEn}
              onChange={(e) => setNewLinkLabelEn(e.target.value)}
              placeholder="New label (EN)"
              className="md:col-span-3 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <input
              type="text"
              value={newLinkLabelBn}
              onChange={(e) => setNewLinkLabelBn(e.target.value)}
              placeholder="নতুন লেবেল (বাংলা)"
              className="md:col-span-3 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <input
              type="text"
              value={newLinkHref}
              onChange={(e) => setNewLinkHref(e.target.value)}
              placeholder="/path"
              className="md:col-span-4 px-3 py-2 rounded-xl text-xs font-mono border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
            <button
              type="button"
              onClick={handleAddHeaderLink}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'যোগ করুন' : 'Add Link'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. BROWSER HEAD (FAVICON & TAB TITLE) */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'ব্রাউজার হেড: ফেভিকন ও ট্যাব টাইটেল'
                  : 'Browser Head: Favicon & Localized Tab Title'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                branding.faviconUrl · branding.browserTitle (en / bn)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              updateDraftConfig((p) => ({
                ...p,
                branding: {
                  ...p.branding,
                  faviconUrl: '',
                  browserTitle: structuredClone(DEFAULT_SITE_CONFIG.branding.browserTitle),
                },
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset Head'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn' ? 'ফেভিকন (URL বা .svg/.png/.ico আপলোড)' : 'Favicon (URL or Upload .svg/.png/.ico)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftConfig.branding.faviconUrl}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: { ...p.branding, faviconUrl: e.target.value },
                    }))
                  }
                  placeholder="https://... or upload favicon"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*,.ico"
                    onChange={(e) => handleImageUpload(e, 'faviconUrl')}
                    className="hidden"
                  />
                </label>
                {draftConfig.branding.faviconUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, faviconUrl: '' },
                      }))
                    }
                    className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200"
                  >
                    {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  Browser Tab Title (English)
                </label>
                <input
                  type="text"
                  value={draftConfig.branding.browserTitle.en}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: {
                        ...p.branding,
                        browserTitle: { ...p.branding.browserTitle, en: e.target.value },
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                  ব্রাউজার ট্যাব টাইটেল (বাংলা)
                </label>
                <input
                  type="text"
                  value={draftConfig.branding.browserTitle.bn}
                  onChange={(e) =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: {
                        ...p.branding,
                        browserTitle: { ...p.branding.browserTitle, bn: e.target.value },
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
            </div>
          </div>

          {/* Live Browser Tab Preview */}
          <div className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)] p-4 flex flex-col justify-center">
            <div className="text-xs font-semibold text-[var(--zippy-text-muted)] mb-2">
              {lang === 'bn' ? 'ব্রাউজার ট্যাব প্রিভিউ' : 'Browser Tab Preview'}
            </div>
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-t-xl bg-[var(--zippy-card-bg)] border border-[var(--zippy-border)] max-w-sm">
              {draftConfig.branding.faviconUrl ? (
                <img
                  src={draftConfig.branding.faviconUrl}
                  alt="Favicon preview"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-xs object-contain shrink-0"
                />
              ) : (
                <span className="w-4 h-4 rounded-xs bg-[#FF5D1E] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  Z
                </span>
              )}
              <span className="text-xs font-medium text-[var(--zippy-text)] truncate">
                {draftConfig.branding.browserTitle[lang] || draftConfig.branding.browserTitle.en}
              </span>
            </div>
            <p className="text-[11px] text-[var(--zippy-text-muted)] mt-2">
              {lang === 'bn'
                ? 'এই টাইটেল ও ফেভিকন তাৎক্ষণিকভাবে ব্রাউজারের <head>-এ প্রয়োগ হয়।'
                : 'Changes sync directly to document.title and the page favicon link.'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. THEME PALETTE & TYPOGRAPHY */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'থিম কালার প্যালেট ও ফন্ট (Anek Bangla ও English)'
                  : 'Theme Palette & Typography (Anek Bangla & English)'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                theme.light · theme.dark · theme.typography
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              updateDraftConfig((p) => ({
                ...p,
                theme: {
                  light: structuredClone(DEFAULT_LIGHT_PALETTE),
                  dark: structuredClone(DEFAULT_DARK_PALETTE),
                  typography: structuredClone(DEFAULT_TYPOGRAPHY),
                },
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'ডিফল্ট থিম (#FF5D1E)' : 'Reset Theme (#FF5D1E)'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(
            [
              ['primary', 'Primary (#FF5D1E)'],
              ['text', 'Text (#331103)'],
              ['pageBg', 'Page BG (#FAF7EE)'],
              ['footerBg', 'Footer BG (#331103)'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
                {label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draftConfig.theme.light[key]}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateDraftConfig((p) => ({
                      ...p,
                      theme: {
                        ...p.theme,
                        light: {
                          ...p.theme.light,
                          [key]: val,
                          ...(key === 'primary' ? { buttonBg: val } : {}),
                        },
                      },
                    }));
                  }}
                  className="w-9 h-9 rounded-lg border border-[var(--zippy-border)] cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={draftConfig.theme.light[key]}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateDraftConfig((p) => ({
                      ...p,
                      theme: {
                        ...p.theme,
                        light: { ...p.theme.light, [key]: val },
                      },
                    }));
                  }}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[var(--zippy-border)]">
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              Bengali Font
            </label>
            <select
              value={draftConfig.theme.typography.bnFont}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  theme: {
                    ...p.theme,
                    typography: {
                      ...p.theme.typography,
                      bnFont: e.target.value as typeof p.theme.typography.bnFont,
                    },
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              <option value="Anek Bangla">Anek Bangla</option>
              <option value="Baloo Da 2">Baloo Da 2</option>
              <option value="Hind Siliguri">Hind Siliguri</option>
              <option value="Noto Sans Bengali">Noto Sans Bengali</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              English Display Font
            </label>
            <select
              value={draftConfig.theme.typography.enDisplayFont}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  theme: {
                    ...p.theme,
                    typography: {
                      ...p.theme.typography,
                      enDisplayFont: e.target.value as typeof p.theme.typography.enDisplayFont,
                    },
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              <option value="Quicksand">Quicksand</option>
              <option value="Nunito">Nunito</option>
              <option value="Poppins">Poppins</option>
              <option value="Inter">Inter</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              English Body Font
            </label>
            <select
              value={draftConfig.theme.typography.enBodyFont}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  theme: {
                    ...p.theme,
                    typography: {
                      ...p.theme.typography,
                      enBodyFont: e.target.value as typeof p.theme.typography.enBodyFont,
                    },
                  },
                }))
              }
              className="w-full px-3 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            >
              <option value="Nunito">Nunito</option>
              <option value="Quicksand">Quicksand</option>
              <option value="Poppins">Poppins</option>
            </select>
          </div>
        </div>
      </section>

      {/* 4. SOCIAL & CONTACT LINKS */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--zippy-border)]">
          <Share2 className="w-5 h-5 text-[var(--zippy-primary)]" />
          <h2 className="text-base font-bold text-[var(--zippy-text)]">
            {lang === 'bn' ? 'অফিসিয়াল ইমেইল ও সোশ্যাল লিংক' : 'Official Email & Social Links'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              Official Email
            </label>
            <input
              type="email"
              value={draftConfig.social.officialEmail}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  social: { ...p.social, officialEmail: e.target.value },
                }))
              }
              placeholder="hello@yourdomain.com"
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              YouTube URL
            </label>
            <input
              type="text"
              value={draftConfig.social.youtube}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  social: { ...p.social, youtube: e.target.value },
                }))
              }
              placeholder="https://youtube.com/@..."
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
              Facebook URL
            </label>
            <input
              type="text"
              value={draftConfig.social.facebook}
              onChange={(e) =>
                updateDraftConfig((p) => ({
                  ...p,
                  social: { ...p.social, facebook: e.target.value },
                }))
              }
              placeholder="https://facebook.com/..."
              className="w-full px-3.5 py-2 rounded-xl text-sm border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--zippy-border)]">
          <button
            type="button"
            onClick={saveDraftChanges}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text)]"
          >
            {lang === 'bn' ? 'ড্রাফট সেভ' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={publishSiteConfig}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
          >
            {lang === 'bn' ? 'পরিবর্তন পাবলিশ করুন' : 'Publish Changes'}
          </button>
        </div>
      </section>
    </div>
  );
}
