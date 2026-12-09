import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  FileEdit,
  Globe,
  Image as ImageIcon,
  Layers,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { broadcastCmsUpdate, useContent } from '../../context/ContentContext';
import { useLanguage } from '../../context/LanguageContext';
import { Language, LocalizedText } from '../../types/book';
import {
  BANGLA_FONT_OPTIONS,
  BanglaFontFamily,
  DEFAULT_FOOTER_BANNER_URL,
  DEFAULT_FOOTER_LOGO_URL,
  DEFAULT_LOGO_URL,
  DEFAULT_SITE_CONFIG,
  DEFAULT_THEME_CONFIG,
  ENGLISH_BODY_FONT_OPTIONS,
  ENGLISH_DISPLAY_FONT_OPTIONS,
  EnglishBodyFontFamily,
  EnglishDisplayFontFamily,
  SiteConfig,
  SiteNavLink,
  SiteSocialLink,
  SiteThemePalette,
  SiteTypographyConfig,
} from '../../types/siteConfig';
import { AdminAllPagesCmsSubTab } from './AdminAllPagesCmsSubTab';
import { AdminFooterPagesTab } from './AdminFooterPagesTab';
import { AdminHeroMediaSubTab } from './AdminHeroMediaSubTab';
import { PreviewTarget } from './AdminLivePreviewModal';
import { adminFetch, uploadAdminCmsImage } from './api';
import { AdminRole, getWorkflowStatusLabel, hasAnyAdminPermission } from './rbac';

type CustomizerSubTab = 'brand_nav' | 'theme' | 'hero_media' | 'pages_cms' | 'footer_pages';

interface AdminSiteCustomizerTabProps {
  language: Language;
  token: string;
  previewRole?: AdminRole | null;
  effectiveRoles: AdminRole[];
  siteConfig: SiteConfig;
  siteConfigDraft: SiteConfig | null;
  onSyncSiteConfig: (data: {
    siteConfig: SiteConfig;
    siteConfigDraft: SiteConfig | null;
  }) => void;
  onPreview: (target: PreviewTarget) => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
  onUnauthorized: () => void;
}

function cloneConfig(cfg: SiteConfig): SiteConfig {
  return JSON.parse(JSON.stringify(cfg)) as SiteConfig;
}

function makeNavId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AdminSiteCustomizerTab({
  language,
  token,
  previewRole,
  effectiveRoles,
  siteConfig,
  siteConfigDraft,
  onSyncSiteConfig,
  onPreview,
  onFeedback,
  onUnauthorized,
}: AdminSiteCustomizerTabProps) {
  const isBn = language === 'bn';
  const { setPreviewSiteConfig, applyPublishedSiteConfig } = useContent();
  const { bedtimeMode, toggleBedtimeMode } = useLanguage();

  const canWrite = hasAnyAdminPermission(effectiveRoles, 'site:write');
  const canPublish = hasAnyAdminPermission(effectiveRoles, 'site:publish');

  const sourceConfig = siteConfigDraft || siteConfig || DEFAULT_SITE_CONFIG;
  const [subTab, setSubTab] = useState<CustomizerSubTab>('brand_nav');
  const [paletteMode, setPaletteMode] = useState<'light' | 'dark'>(bedtimeMode ? 'dark' : 'light');
  const [draft, setDraft] = useState<SiteConfig>(() => cloneConfig(sourceConfig));
  const [busy, setBusy] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Sync draft when server reloads published/draft config
  useEffect(() => {
    setDraft(cloneConfig(siteConfigDraft || siteConfig || DEFAULT_SITE_CONFIG));
  }, [siteConfig, siteConfigDraft]);

  // Live preview of theme, branding, nav, and copy across the app while customizing
  useEffect(() => {
    setPreviewSiteConfig(draft);
    return () => {
      setPreviewSiteConfig(null);
    };
  }, [draft, setPreviewSiteConfig]);

  const handleImageUpload = async (
    field: 'logoUrl' | 'footerLogoUrl' | 'footerBannerUrl' | 'faviconUrl',
    file: File | null
  ) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      setDraft((prev) => ({
        ...prev,
        branding: {
          ...prev.branding,
          [field]: url,
        },
      }));
      onFeedback(
        'success',
        isBn ? 'ছবি আপলোড সম্পন্ন হয়েছে।' : 'Image uploaded and applied to draft.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  const updatePaletteToken = (
    mode: 'light' | 'dark',
    key: keyof SiteThemePalette,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        [mode]: {
          ...prev.theme[mode],
          [key]: value,
        },
      },
    }));
  };

  const updateTypography = <K extends keyof SiteTypographyConfig>(
    key: K,
    value: SiteTypographyConfig[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        typography: {
          ...prev.theme.typography,
          [key]: value,
        },
      },
    }));
  };

  const handleResetDefaultTheme = () => {
    setDraft((prev) => ({
      ...prev,
      theme: {
        light: { ...DEFAULT_THEME_CONFIG.light },
        dark: { ...DEFAULT_THEME_CONFIG.dark },
        typography: { ...DEFAULT_THEME_CONFIG.typography },
      },
    }));
    onFeedback(
      'success',
      isBn
        ? 'ডিফল্ট ব্র্যান্ড রঙ (#FF5D1E, #331103) ও ফন্ট পুনঃস্থাপন করা হয়েছে। সেভ বা পাবলিশ করতে ভুলবেন না।'
        : 'Default brand colors (#FF5D1E, #331103) and typography restored in draft. Save or publish to apply.'
    );
  };

  const handleWorkflowSubmit = async (
    workflowAction: 'save_draft' | 'submit_review' | 'publish'
  ) => {
    if (!canWrite) return;
    setBusy(true);
    try {
      const intendedStatus =
        workflowAction === 'publish'
          ? 'published'
          : workflowAction === 'submit_review'
            ? 'pending_review'
            : 'draft';
      const res = await adminFetch<{
        siteConfig: SiteConfig;
        siteConfigDraft: SiteConfig | null;
      }>('/api/admin/cms/site-config', {
        method: 'POST',
        token,
        previewRole,
        onUnauthorized,
        body: JSON.stringify({
          siteConfig: draft,
          intendedStatus,
          workflowAction,
        }),
      });
      if (workflowAction === 'publish' && res.siteConfig) {
        applyPublishedSiteConfig(res.siteConfig);
      }
      onSyncSiteConfig({
        siteConfig: res.siteConfig,
        siteConfigDraft: res.siteConfigDraft,
      });
      broadcastCmsUpdate();
      const successMessages: Record<typeof workflowAction, string> = {
        save_draft: isBn
          ? 'সাইট কাস্টমাইজেশন ড্রাফট হিসেবে সংরক্ষিত হয়েছে।'
          : 'Site customization saved as draft.',
        submit_review: isBn
          ? 'অনুমোদনের জন্য সুপার অ্যাডমিনের রিভিউ কিউতে পাঠানো হয়েছে।'
          : 'Submitted to Super Admin Review Queue for approval.',
        publish: isBn
          ? 'নতুন সাইট ডিজাইন ও কন্টেন্ট লাইভ প্রকাশিত হয়েছে!'
          : 'Site branding, navigation, colors & typography published live!',
      };
      onFeedback('success', successMessages[workflowAction]);
    } catch (err) {
      onFeedback(
        'error',
        err instanceof Error ? err.message : 'Failed to save site configuration.'
      );
    } finally {
      setBusy(false);
    }
  };

  const renderNavBuilder = (
    title: string,
    links: SiteNavLink[],
    onChange: (next: SiteNavLink[]) => void,
    withIconKey = false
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
          id: makeNavId('nav'),
          href: '/books',
          label: { en: 'New Link', bn: 'নতুন লিংক' },
          ...(withIconKey ? { iconKey: 'link' as const } : {}),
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
            <span>{isBn ? 'নতুন লিংক যোগ করুন' : 'Add Menu Link'}</span>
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
              <div className={withIconKey ? 'md:col-span-3' : 'md:col-span-4'}>
                <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                  {isBn ? 'রুট / URL' : 'Route / URL'}
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={link.href}
                  onChange={(e) => updateLink(idx, { href: e.target.value })}
                  placeholder="/books"
                  className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
              {withIconKey && (
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
                    {isBn ? 'আইকন' : 'Icon'}
                  </label>
                  <select
                    disabled={!canWrite}
                    value={link.iconKey || 'link'}
                    onChange={(e) =>
                      updateLink(idx, {
                        iconKey: e.target.value as SiteNavLink['iconKey'],
                      })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-1.5 py-1.5 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
                  >
                    <option value="home">Home</option>
                    <option value="books">Books</option>
                    <option value="series">Series</option>
                    <option value="blog">Blog</option>
                    <option value="link">Link</option>
                  </select>
                </div>
              )}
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

  const renderColorInput = (
    mode: 'light' | 'dark',
    field: keyof SiteThemePalette,
    labelEn: string,
    labelBn: string
  ) => {
    const val = draft.theme[mode][field];
    return (
      <div className="rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3 space-y-1.5">
        <label className="block text-xs font-semibold text-[#331103] dark:text-slate-200">
          {isBn ? labelBn : labelEn}
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={/^#[0-9A-Fa-f]{6}$/.test(val) ? val : '#FF5D1E'}
            onChange={(e) => updatePaletteToken(mode, field, e.target.value)}
            className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-[#331103]/20 bg-transparent p-0.5"
          />
          <input
            type="text"
            value={val}
            onChange={(e) => updatePaletteToken(mode, field, e.target.value)}
            maxLength={7}
            className="w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/70 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono uppercase text-[#331103] dark:text-slate-100"
          />
        </div>
      </div>
    );
  };

  const renderBilingualField = (
    label: string,
    value: LocalizedText,
    onChange: (next: LocalizedText) => void,
    multiline = false
  ) => (
    <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-3.5 space-y-2.5">
      <p className="text-xs font-bold text-[#331103] dark:text-slate-100">{label}</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-[#331103]/65 dark:text-slate-400">
            English
          </label>
          {multiline ? (
            <textarea
              rows={3}
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-xs text-[#331103] dark:text-slate-100"
            />
          ) : (
            <input
              type="text"
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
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
              value={value.bn}
              onChange={(e) => onChange({ ...value, bn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-2 text-xs font-bangla text-[#331103] dark:text-slate-100"
            />
          ) : (
            <input
              type="text"
              value={value.bn}
              onChange={(e) => onChange({ ...value, bn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
            />
          )}
        </div>
      </div>
    </div>
  );

  const activePalette = draft.theme[paletteMode];
  const typo = draft.theme.typography;

  return (
    <div className="space-y-6">
      {/* Top Title + Workflow Status + Action Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              className={`text-xl font-bold text-[#331103] dark:text-slate-100 ${
                isBn ? 'font-bangla' : ''
              }`}
            >
              {isBn
                ? 'সাইট কাস্টমাইজার ও ব্র্যান্ড CMS'
                : 'Site Customizer & Bilingual CMS'}
            </h2>
            <span className="rounded-full bg-[#0D6E66]/12 px-3 py-0.5 text-xs font-semibold text-[#0D6E66] dark:text-teal-300">
              {getWorkflowStatusLabel(draft.status, language)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5D1E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF5D1E]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {isBn ? 'লাইভ প্রিভিউ সক্রিয়' : 'Live Preview Active'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'লোগো, মেনু লিংক, সোশ্যাল লিংক, লাইট ও ডার্ক মোডের রঙ, ফন্ট, হিরো ব্যানার স্লাইড এবং প্রতিটি পেজের সেকশন এখান থেকে নিয়ন্ত্রণ করুন।'
              : 'Customize site logo, navigation menus, social links, Light & Dark palettes, typography, hero banner slides, and all customer-facing page sections.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPreview({ kind: 'site', data: draft })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'প্রিভিউ কার্ড' : 'Summary Preview'}</span>
          </button>

          {canWrite && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleWorkflowSubmit('save_draft')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#0D6E66] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'ড্রাফট সেভ' : 'Save Draft'}</span>
            </button>
          )}

          {canWrite && !canPublish && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleWorkflowSubmit('submit_review')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-5 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'রিভিউর জন্য পাঠান' : 'Submit for Review'}</span>
            </button>
          )}

          {canPublish && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleWorkflowSubmit('publish')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0D6E66] px-5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'অনুমোদন ও লাইভ প্রকাশ' : 'Publish Site Live'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Review Note Banner if returned for changes */}
      {draft.status === 'changes_requested' && draft.reviewNote && (
        <div className="rounded-2xl border border-[#D97706]/35 bg-[#FFF2BF]/60 dark:bg-amber-950/40 px-4 py-3 text-xs text-[#92400E] dark:text-amber-300">
          <strong>{isBn ? 'সুপার অ্যাডমিন রিভিউ নোট:' : 'Super Admin Review Note:'}</strong>{' '}
          {draft.reviewNote}
        </div>
      )}

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#331103]/10 dark:border-slate-700 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('brand_nav')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            subTab === 'brand_nav'
              ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
              : 'bg-white dark:bg-slate-800 text-[#331103]/80 dark:text-slate-300 border border-[#331103]/15 dark:border-slate-700'
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn
              ? '১. ব্র্যান্ড, মেনু ও সোশ্যাল'
              : '1. Brand, Navigation & Social'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('theme')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            subTab === 'theme'
              ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
              : 'bg-white dark:bg-slate-800 text-[#331103]/80 dark:text-slate-300 border border-[#331103]/15 dark:border-slate-700'
          }`}
        >
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn
              ? '২. রঙ ও টাইপোগ্রাফি (লাইট/ডার্ক)'
              : '2. Colors & Typography (Light / Dark)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('hero_media')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            subTab === 'hero_media'
              ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
              : 'bg-white dark:bg-slate-800 text-[#331103]/80 dark:text-slate-300 border border-[#331103]/15 dark:border-slate-700'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn ? '৩. হিরো ব্যানার ও পপ-আপ ছবি' : '3. Hero Banner, Auth Popup & Media'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('pages_cms')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            subTab === 'pages_cms'
              ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
              : 'bg-white dark:bg-slate-800 text-[#331103]/80 dark:text-slate-300 border border-[#331103]/15 dark:border-slate-700'
          }`}
        >
          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn ? '৪. সব পেজ সেকশন ও টেক্সট' : '4. All-Pages Section & Text Editor'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('footer_pages')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            subTab === 'footer_pages'
              ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
              : 'bg-white dark:bg-slate-800 text-[#331103]/80 dark:text-slate-300 border border-[#331103]/15 dark:border-slate-700'
          }`}
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isBn ? '৫. ফুটার ও ডাইনামিক পাতা' : '5. Footer & Dynamic Pages'}
          </span>
        </button>
      </div>

      {/* TAB 1: BRAND IDENTITY, NAVIGATION & SOCIAL LINKS */}
      {subTab === 'brand_nav' && (
        <div className="space-y-6">
          {/* Site Name + Logo & Banner Manager */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
                <ImageIcon className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
                <span>{isBn ? 'ব্র্যান্ড পরিচয় ও লোগো ম্যানেজার' : 'Brand Identity & Logo Manager'}</span>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('hero_media')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FF5D1E]/12 px-3 py-1 text-[11px] font-semibold text-[#C83D06] dark:text-[#FF8E5E] hover:bg-[#FF5D1E]/20"
              >
                <span>
                  {isBn
                    ? 'হিরো ব্যানার স্লাইড → ট্যাব ৩'
                    : 'Hero Banner Slides → Tab 3'}
                </span>
              </button>
            </div>

            {renderBilingualField(
              isBn ? 'সাইটের নাম' : 'Site Name',
              draft.branding.siteName,
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  branding: { ...prev.branding, siteName: next },
                }))
            )}

            {renderBilingualField(
              isBn ? 'ব্রাউজার ট্যাব টাইটেল / টুলটিপ' : 'Browser Tab Title / Tooltip',
              draft.branding.browserTitle || { en: '', bn: '' },
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  branding: { ...prev.branding, browserTitle: next },
                }))
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(
                [
                  {
                    field: 'logoUrl' as const,
                    label: isBn ? 'হেডার লোগো (Header Logo)' : 'Header Logo',
                    defaultVal: DEFAULT_LOGO_URL,
                    accept: 'image/png,image/jpeg,image/webp',
                  },
                  {
                    field: 'footerLogoUrl' as const,
                    label: isBn ? 'ফুটার লোগো (Footer Logo)' : 'Footer Logo',
                    defaultVal: DEFAULT_FOOTER_LOGO_URL,
                    accept: 'image/png,image/jpeg,image/webp',
                  },
                  {
                    field: 'footerBannerUrl' as const,
                    label: isBn ? 'ফুটার ব্যানার ছবি' : 'Footer Banner Illustration',
                    defaultVal: DEFAULT_FOOTER_BANNER_URL,
                    accept: 'image/png,image/jpeg,image/webp',
                  },
                  {
                    field: 'faviconUrl' as const,
                    label: isBn ? 'ফ্যাভিকন (Browser Tab Icon)' : 'Favicon (Browser Tab Icon)',
                    defaultVal: '/icon.svg',
                    accept: 'image/png,image/jpeg,image/webp,image/x-icon,.ico',
                  },
                ] as const
              ).map((asset) => {
                const currentVal = draft.branding[asset.field] || '';
                return (
                  <div
                    key={asset.field}
                    className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#331103] dark:text-slate-100">
                        {asset.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              branding: { ...prev.branding, [asset.field]: '' },
                            }))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 dark:border-red-900/50 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{isBn ? 'সরান' : 'Remove'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              branding: { ...prev.branding, [asset.field]: asset.defaultVal },
                            }))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/15 dark:border-slate-600 px-2.5 py-1 text-[11px] font-semibold text-[#331103]/80 dark:text-slate-300 hover:border-[#FF5D1E]"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>{isBn ? 'ডিফল্ট' : 'Reset'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#331103]/12 dark:border-slate-700 bg-[#FF5D1E]/10 p-1.5">
                        {currentVal ? (
                          <img
                            src={currentVal}
                            alt={asset.label}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-[#331103]/45 dark:text-slate-400">
                            <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            <span className="mt-0.5 text-[10px] font-semibold">
                              {isBn ? 'খালি' : 'Empty'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          type="text"
                          value={currentVal}
                          placeholder={isBn ? 'URL লিখুন অথবা ফাঁকা রাখুন' : 'Image URL or leave empty'}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              branding: { ...prev.branding, [asset.field]: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1 text-[11px] font-semibold text-white dark:text-[#331103] hover:opacity-90">
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {uploadingField === asset.field
                              ? isBn
                                ? 'আপলোড হচ্ছে...'
                                : 'Uploading...'
                              : isBn
                                ? 'ছবি আপলোড'
                                : 'Upload Image'}
                          </span>
                          <input
                            type="file"
                            accept={asset.accept}
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              void handleImageUpload(asset.field, f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Header & Footer Navigation Builders */}
          {renderNavBuilder(
            isBn
              ? 'স্টিকি হেডার মেনু লিংক (এবং মোবাইল ডক)'
              : 'Sticky Header Navigation Links (& Mobile Bottom Bar)',
            draft.navigation.headerLinks,
            (next) =>
              setDraft((prev) => ({
                ...prev,
                navigation: { ...prev.navigation, headerLinks: next },
              })),
            true
          )}

          <div className="space-y-4">
            {renderBilingualField(
              isBn ? 'ফুটার কলাম ১ শিরোনাম (Explore)' : 'Footer Column 1 Heading',
              draft.navigation.footerExploreHeading,
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  navigation: {
                    ...prev.navigation,
                    footerExploreHeading: next,
                    footerColumns: prev.navigation.footerColumns.map((column, index) =>
                      index === 0 ? { ...column, heading: next } : column,
                    ),
                  },
                }))
            )}
            {renderNavBuilder(
              isBn ? 'ফুটার কলাম ১ লিংকসমূহ' : 'Footer Column 1 Links',
              draft.navigation.footerExploreLinks,
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  navigation: {
                    ...prev.navigation,
                    footerExploreLinks: next,
                    footerColumns: prev.navigation.footerColumns.map((column, index) =>
                      index === 0 ? { ...column, links: next } : column,
                    ),
                  },
                }))
            )}
          </div>

          <div className="space-y-4">
            {renderBilingualField(
              isBn ? 'ফুটার কলাম ২ শিরোনাম (Information)' : 'Footer Column 2 Heading',
              draft.navigation.footerInfoHeading,
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  navigation: {
                    ...prev.navigation,
                    footerInfoHeading: next,
                    footerColumns: prev.navigation.footerColumns.map((column, index) =>
                      index === 1 ? { ...column, heading: next } : column,
                    ),
                  },
                }))
            )}
            {renderNavBuilder(
              isBn ? 'ফুটার কলাম ২ লিংকসমূহ' : 'Footer Column 2 Links',
              draft.navigation.footerInfoLinks,
              (next) =>
                setDraft((prev) => ({
                  ...prev,
                  navigation: {
                    ...prev.navigation,
                    footerInfoLinks: next,
                    footerColumns: prev.navigation.footerColumns.map((column, index) =>
                      index === 1 ? { ...column, links: next } : column,
                    ),
                  },
                }))
            )}
          </div>

          {/* Social Media & Contact Links */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
                <Globe className="h-4 w-4 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
                <span>
                  {isBn
                    ? 'সোশ্যাল মিডিয়া ও যোগাযোগের লিংক'
                    : 'Social Media & Official Contact Links'}
                </span>
              </div>
              <button
                type="button"
                disabled={!canWrite}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    social: {
                      ...prev.social,
                      extraLinks: [
                        ...prev.social.extraLinks,
                        {
                          id: makeNavId('soc'),
                          label: { en: 'Instagram', bn: 'ইনস্টাগ্রাম' },
                          url: 'https://instagram.com',
                          enabled: true,
                        },
                      ],
                    },
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'অতিরিক্ত সোশ্যাল লিংক যোগ' : 'Add Extra Social Link'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5">
                <label className="block text-xs font-bold text-[#331103] dark:text-slate-100">
                  {isBn ? 'অফিসিয়াল ইমেইল (Contact Page)' : 'Official Contact Email'}
                </label>
                <input
                  type="email"
                  disabled={!canWrite}
                  value={draft.social.officialEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      social: { ...prev.social, officialEmail: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>

              {renderBilingualField(
                isBn ? 'সোশ্যাল কলাম শিরোনাম' : 'Social Section Heading',
                draft.social.communityHeading,
                (next) =>
                  setDraft((prev) => ({
                    ...prev,
                    social: { ...prev.social, communityHeading: next },
                  }))
              )}
            </div>

            {/* YouTube & Facebook */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(
                [
                  { key: 'youtube' as const, title: 'YouTube Channel' },
                  { key: 'facebook' as const, title: 'Facebook Page' },
                ] as const
              ).map(({ key, title }) => {
                const item = draft.social[key];
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#331103] dark:text-slate-100">
                        {title}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#331103]/80 dark:text-slate-300">
                        <input
                          type="checkbox"
                          disabled={!canWrite}
                          checked={item.enabled}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              social: {
                                ...prev.social,
                                [key]: { ...prev.social[key], enabled: e.target.checked },
                              },
                            }))
                          }
                          className="accent-[#FF5D1E]"
                        />
                        <span>{isBn ? 'প্রদর্শন করুন' : 'Show'}</span>
                      </label>
                    </div>
                    <input
                      type="url"
                      disabled={!canWrite}
                      value={item.url}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          social: {
                            ...prev.social,
                            [key]: { ...prev.social[key], url: e.target.value },
                          },
                        }))
                      }
                      placeholder="https://..."
                      className="w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100 disabled:opacity-60"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        disabled={!canWrite}
                        value={item.label.en}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            social: {
                              ...prev.social,
                              [key]: {
                                ...prev.social[key],
                                label: { ...prev.social[key].label, en: e.target.value },
                              },
                            },
                          }))
                        }
                        placeholder="Label EN"
                        className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
                      />
                      <input
                        type="text"
                        disabled={!canWrite}
                        value={item.label.bn}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            social: {
                              ...prev.social,
                              [key]: {
                                ...prev.social[key],
                                label: { ...prev.social[key].label, bn: e.target.value },
                              },
                            },
                          }))
                        }
                        placeholder="Label BN"
                        className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100 disabled:opacity-60"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra Social Links */}
            {draft.social.extraLinks.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-bold text-[#331103]/75 dark:text-slate-300">
                  {isBn ? 'অতিরিক্ত সোশ্যাল লিংকসমূহ' : 'Extra Social Links'}
                </p>
                {draft.social.extraLinks.map((extra: SiteSocialLink, idx: number) => (
                  <div
                    key={extra.id}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3 md:grid-cols-12 md:items-center"
                  >
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={extra.label.en}
                      onChange={(e) => {
                        const copy = [...draft.social.extraLinks];
                        copy[idx] = {
                          ...copy[idx],
                          label: { ...copy[idx].label, en: e.target.value },
                        };
                        setDraft((prev) => ({
                          ...prev,
                          social: { ...prev.social, extraLinks: copy },
                        }));
                      }}
                      placeholder="Label EN"
                      className="md:col-span-3 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
                    />
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={extra.label.bn}
                      onChange={(e) => {
                        const copy = [...draft.social.extraLinks];
                        copy[idx] = {
                          ...copy[idx],
                          label: { ...copy[idx].label, bn: e.target.value },
                        };
                        setDraft((prev) => ({
                          ...prev,
                          social: { ...prev.social, extraLinks: copy },
                        }));
                      }}
                      placeholder="Label BN"
                      className="md:col-span-3 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100 disabled:opacity-60"
                    />
                    <input
                      type="url"
                      disabled={!canWrite}
                      value={extra.url}
                      onChange={(e) => {
                        const copy = [...draft.social.extraLinks];
                        copy[idx] = { ...copy[idx], url: e.target.value };
                        setDraft((prev) => ({
                          ...prev,
                          social: { ...prev.social, extraLinks: copy },
                        }));
                      }}
                      placeholder="https://..."
                      className="md:col-span-5 rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100 disabled:opacity-60"
                    />
                    <div className="flex justify-end md:col-span-1">
                      <button
                        type="button"
                        disabled={!canWrite}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            social: {
                              ...prev.social,
                              extraLinks: prev.social.extraLinks.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 disabled:opacity-35"
                        aria-label="Remove social link"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COLORS & TYPOGRAPHY (LIGHT & DARK MODE) */}
      {subTab === 'theme' && (
        <div className="space-y-6">
          {/* Top Reset & Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteMode('light')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  paletteMode === 'light'
                    ? 'bg-[#FFC1A9] text-[#331103]'
                    : 'border border-[#331103]/15 dark:border-slate-600 text-[#331103]/75 dark:text-slate-300'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'লাইট মোড প্যালেট' : 'Light Mode Palette'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaletteMode('dark')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  paletteMode === 'dark'
                    ? 'bg-[#331103] text-white dark:bg-amber-300 dark:text-[#0F172A]'
                    : 'border border-[#331103]/15 dark:border-slate-600 text-[#331103]/75 dark:text-slate-300'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isBn ? 'ডার্ক মোড প্যালেট' : 'Dark Mode Palette'}</span>
              </button>
              <button
                type="button"
                onClick={toggleBedtimeMode}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/15 dark:border-slate-600 px-3 py-1.5 text-xs font-medium text-[#331103]/80 dark:text-slate-200 hover:border-[#FF5D1E]"
              >
                {bedtimeMode ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                <span>
                  {bedtimeMode
                    ? isBn
                      ? 'প্রিভিউ: ডার্ক'
                      : 'App Preview: Dark'
                    : isBn
                      ? 'প্রিভিউ: লাইট'
                      : 'App Preview: Light'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetDefaultTheme}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#FF5D1E]/40 bg-[#FFF3EB] dark:bg-slate-900 px-4 py-1.5 text-xs font-bold text-[#331103] dark:text-[#FF8E5E] hover:border-[#FF5D1E]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'ডিফল্ট ব্র্যান্ড স্টাইলে ফিরুন' : 'Reset to Default Brand Style'}</span>
            </button>
          </div>

          {/* 12 Color Pickers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {renderColorInput(paletteMode, 'primary', 'Primary Brand Color', 'প্রাইমারি ব্র্যান্ড রঙ')}
            {renderColorInput(paletteMode, 'primaryHover', 'Primary Hover', 'প্রাইমারি হোভার')}
            {renderColorInput(paletteMode, 'text', 'Text Color', 'মূল লেখার রঙ')}
            {renderColorInput(paletteMode, 'accentTeal', 'Accent Teal', 'অ্যাকসেন্ট টিল')}
            {renderColorInput(paletteMode, 'pageBg', 'Page Background', 'পেজ ব্যাকগ্রাউন্ড')}
            {renderColorInput(paletteMode, 'sectionBg', 'Section Background', 'সেকশন ব্যাকগ্রাউন্ড')}
            {renderColorInput(paletteMode, 'cardBg', 'Card Surface Color', 'কার্ডের ব্যাকগ্রাউন্ড')}
            {renderColorInput(paletteMode, 'footerBg', 'Footer Background', 'ফুটার ব্যাকগ্রাউন্ড')}
            {renderColorInput(paletteMode, 'buttonBg', 'Primary Button Bg', 'প্রাইমারি বাটন রঙ')}
            {renderColorInput(paletteMode, 'buttonText', 'Primary Button Text', 'প্রাইমারি বাটন লেখা')}
            {renderColorInput(paletteMode, 'secondaryButtonBg', 'Secondary Button Bg', 'সেকেন্ডারি বাটন রঙ')}
            {renderColorInput(paletteMode, 'secondaryButtonText', 'Secondary Button Text', 'সেকেন্ডারি বাটন লেখা')}
          </div>

          {/* Typography Controls */}
          <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
              <Type className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
              <span>{isBn ? 'ফন্ট ও টাইপোগ্রাফি কন্ট্রোল' : 'Bilingual Typography Controls'}</span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#331103] dark:text-slate-200">
                  {isBn ? 'বাংলা ফন্ট (Bangla Font)' : 'Bangla Font Family'}
                </label>
                <select
                  value={typo.bnFont}
                  onChange={(e) => updateTypography('bnFont', e.target.value as BanglaFontFamily)}
                  className="mt-1 w-full rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100"
                >
                  {BANGLA_FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#331103] dark:text-slate-200">
                  {isBn ? 'ইংরেজি হেডিং ফন্ট' : 'English Display Font'}
                </label>
                <select
                  value={typo.enDisplayFont}
                  onChange={(e) =>
                    updateTypography('enDisplayFont', e.target.value as EnglishDisplayFontFamily)
                  }
                  className="mt-1 w-full rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100"
                >
                  {ENGLISH_DISPLAY_FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#331103] dark:text-slate-200">
                  {isBn ? 'ইংরেজি বডি ফন্ট' : 'English Body Font'}
                </label>
                <select
                  value={typo.enBodyFont}
                  onChange={(e) =>
                    updateTypography('enBodyFont', e.target.value as EnglishBodyFontFamily)
                  }
                  className="mt-1 w-full rounded-xl border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100"
                >
                  {ENGLISH_BODY_FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Headings, Subtitles & Body Weight / Scale / Style */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Headings */}
              <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                  {isBn ? 'হেডিং (H1–H2)' : 'Headings (H1–H2)'}
                </p>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span>{isBn ? 'ওয়েট' : 'Weight'}</span>
                  <select
                    value={typo.headingWeight}
                    onChange={(e) =>
                      updateTypography(
                        'headingWeight',
                        e.target.value as SiteTypographyConfig['headingWeight']
                      )
                    }
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    <option value="600">SemiBold (600)</option>
                    <option value="700">Bold (700)</option>
                    <option value="800">ExtraBold (800)</option>
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>{isBn ? 'সাইজ স্কেল' : 'Size Scale'}</span>
                    <span className="font-mono font-bold">{typo.headingScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={typo.headingScale}
                    onChange={(e) => updateTypography('headingScale', Number(e.target.value))}
                    className="w-full accent-[#FF5D1E]"
                  />
                </div>
                <div className="flex flex-wrap gap-3 pt-1 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={typo.headingStyle === 'italic'}
                      onChange={(e) =>
                        updateTypography('headingStyle', e.target.checked ? 'italic' : 'normal')
                      }
                      className="accent-[#FF5D1E]"
                    />
                    <span>Italic</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={typo.headingTransform === 'uppercase'}
                      onChange={(e) =>
                        updateTypography(
                          'headingTransform',
                          e.target.checked ? 'uppercase' : 'none'
                        )
                      }
                      className="accent-[#FF5D1E]"
                    />
                    <span>Uppercase</span>
                  </label>
                </div>
              </div>

              {/* Subtitles */}
              <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                  {isBn ? 'সাবটাইটেল (H3–H6)' : 'Subtitles (H3–H6)'}
                </p>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span>{isBn ? 'ওয়েট' : 'Weight'}</span>
                  <select
                    value={typo.subtitleWeight}
                    onChange={(e) =>
                      updateTypography(
                        'subtitleWeight',
                        e.target.value as SiteTypographyConfig['subtitleWeight']
                      )
                    }
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    <option value="400">Regular (400)</option>
                    <option value="500">Medium (500)</option>
                    <option value="600">SemiBold (600)</option>
                    <option value="700">Bold (700)</option>
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>{isBn ? 'সাইজ স্কেল' : 'Size Scale'}</span>
                    <span className="font-mono font-bold">{typo.subtitleScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={typo.subtitleScale}
                    onChange={(e) => updateTypography('subtitleScale', Number(e.target.value))}
                    className="w-full accent-[#FF5D1E]"
                  />
                </div>
                <div className="pt-1 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={typo.subtitleStyle === 'italic'}
                      onChange={(e) =>
                        updateTypography('subtitleStyle', e.target.checked ? 'italic' : 'normal')
                      }
                      className="accent-[#FF5D1E]"
                    />
                    <span>Italic</span>
                  </label>
                </div>
              </div>

              {/* Body Paragraphs */}
              <div className="rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-[#331103] dark:text-slate-100">
                  {isBn ? 'বডি অনুচ্ছেদ (Body)' : 'Body Paragraphs'}
                </p>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span>{isBn ? 'ওয়েট' : 'Weight'}</span>
                  <select
                    value={typo.bodyWeight}
                    onChange={(e) =>
                      updateTypography(
                        'bodyWeight',
                        e.target.value as SiteTypographyConfig['bodyWeight']
                      )
                    }
                    className="rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    <option value="400">Regular (400)</option>
                    <option value="500">Medium (500)</option>
                    <option value="600">SemiBold (600)</option>
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>{isBn ? 'সাইজ স্কেল' : 'Size Scale'}</span>
                    <span className="font-mono font-bold">{typo.bodyScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.85"
                    max="1.20"
                    step="0.05"
                    value={typo.bodyScale}
                    onChange={(e) => updateTypography('bodyScale', Number(e.target.value))}
                    className="w-full accent-[#FF5D1E]"
                  />
                </div>
                <div className="pt-1 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={typo.bodyStyle === 'italic'}
                      onChange={(e) =>
                        updateTypography('bodyStyle', e.target.checked ? 'italic' : 'normal')
                      }
                      className="accent-[#FF5D1E]"
                    />
                    <span>Italic</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Live Typography & Color Swatch Preview Card */}
            <div
              className="rounded-2xl border p-5 transition-colors"
              style={{
                backgroundColor: activePalette.cardBg,
                color: activePalette.text,
                borderColor: `${activePalette.text}22`,
              }}
            >
              <p
                className="text-xs font-bold uppercase tracking-wide"
                style={{ color: activePalette.accentTeal }}
              >
                {paletteMode === 'dark' ? 'Dark Mode Sample' : 'Light Mode Sample'} ·{' '}
                {typo.enDisplayFont} / {typo.bnFont}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div lang="en" className="space-y-2">
                  <h4
                    style={{
                      fontFamily: `"${typo.enDisplayFont}", sans-serif`,
                      fontWeight: Number(typo.headingWeight),
                      fontStyle: typo.headingStyle,
                      textTransform: typo.headingTransform,
                      fontSize: `${1.35 * typo.headingScale}rem`,
                    }}
                  >
                    Storytime Builds Lifelong Memories
                  </h4>
                  <p
                    style={{
                      fontFamily: `"${typo.enBodyFont}", sans-serif`,
                      fontWeight: Number(typo.subtitleWeight),
                      fontStyle: typo.subtitleStyle,
                      fontSize: `${1 * typo.subtitleScale}rem`,
                    }}
                  >
                    Calm bilingual picture books for ages 2–8.
                  </p>
                </div>
                <div lang="bn" className="space-y-2">
                  <h4
                    style={{
                      fontFamily: `"${typo.bnFont}", sans-serif`,
                      fontWeight: Number(typo.headingWeight),
                      fontStyle: typo.headingStyle,
                      fontSize: `${1.35 * typo.headingScale}rem`,
                    }}
                  >
                    বাচ্চার সাথে গল্প পড়ুন ও সময় কাটান
                  </h4>
                  <p
                    style={{
                      fontFamily: `"${typo.bnFont}", sans-serif`,
                      fontWeight: Number(typo.bodyWeight),
                      fontStyle: typo.bodyStyle,
                      fontSize: `${0.95 * typo.bodyScale}rem`,
                    }}
                  >
                    বাংলা ও ইংরেজিতে সুন্দর ছবির গল্পের বই।
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <span
                  className="inline-flex items-center rounded-full px-4 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: activePalette.buttonBg,
                    color: activePalette.buttonText,
                  }}
                >
                  {draft.copy.hero.primaryCta[language] || draft.copy.hero.primaryCta.en}
                </span>
                <span
                  className="inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: activePalette.secondaryButtonBg,
                    color: activePalette.secondaryButtonText,
                    borderColor: `${activePalette.text}33`,
                  }}
                >
                  {draft.copy.hero.secondaryCta[language] || draft.copy.hero.secondaryCta.en}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HERO BANNER & MEDIA MANAGER */}
      {subTab === 'hero_media' && (
        <AdminHeroMediaSubTab
          language={language}
          draft={draft}
          setDraft={setDraft}
          canWrite={canWrite}
          token={token}
          previewRole={previewRole}
          onUnauthorized={onUnauthorized}
          onFeedback={onFeedback}
        />
      )}

      {/* TAB 4: ALL-PAGES SECTION & TEXT EDITOR */}
      {subTab === 'pages_cms' && (
        <AdminAllPagesCmsSubTab
          language={language}
          draft={draft}
          setDraft={setDraft}
          canWrite={canWrite}
        />
      )}

      {/* TAB 5: FOOTER & DYNAMIC PAGES */}
      {subTab === 'footer_pages' && (
        <AdminFooterPagesTab
          language={language}
          draft={draft}
          setDraft={setDraft}
          canWrite={canWrite}
          onFeedback={onFeedback}
        />
      )}
    </div>
  );
}
