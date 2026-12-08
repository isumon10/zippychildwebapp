import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Language } from '../../types/book';
import {
  DEFAULT_AUTH_POPUP_ALT,
  DEFAULT_AUTH_POPUP_IMAGE_URL,
  DEFAULT_HERO_BANNER_URL,
  HeroBannerSlide,
  SiteConfig,
} from '../../types/siteConfig';
import { SafeImage } from '../../components/SafeImage';
import { uploadAdminCmsImage } from './api';
import { AdminRole } from './rbac';

interface AdminHeroMediaSubTabProps {
  language: Language;
  draft: SiteConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  canWrite: boolean;
  token: string;
  previewRole?: AdminRole | null;
  onUnauthorized: () => void;
  onFeedback: (type: 'success' | 'error', message: string) => void;
}

function makeSlideId() {
  return `hero-slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function syncHeroSlidesToLegacy(
  prev: SiteConfig,
  nextSlides: HeroBannerSlide[]
): SiteConfig {
  const lead = nextSlides.find((s) => s.visible) || nextSlides[0];
  return {
    ...prev,
    heroSlides: nextSlides,
    branding: {
      ...prev.branding,
      heroBannerUrl:
        typeof lead?.imageUrl === 'string' ? lead.imageUrl : prev.branding.heroBannerUrl,
    },
    copy: {
      ...prev.copy,
      hero: {
        ...prev.copy.hero,
        eyebrow: lead?.subtitle ? { ...lead.subtitle } : prev.copy.hero.eyebrow,
        title: lead?.heading ? { ...lead.heading } : prev.copy.hero.title,
        subtitle: lead?.paragraph ? { ...lead.paragraph } : prev.copy.hero.subtitle,
        primaryCta: lead?.primaryCtaText
          ? { ...lead.primaryCtaText }
          : prev.copy.hero.primaryCta,
        secondaryCta: lead?.secondaryCtaText
          ? { ...lead.secondaryCtaText }
          : prev.copy.hero.secondaryCta,
      },
    },
  };
}

export function AdminHeroMediaSubTab({
  language,
  draft,
  setDraft,
  canWrite,
  token,
  previewRole,
  onUnauthorized,
  onFeedback,
}: AdminHeroMediaSubTabProps) {
  const isBn = language === 'bn';
  const { openAuthModal } = useLanguage();
  const [uploadingSlideId, setUploadingSlideId] = useState<string | null>(null);
  const [uploadingAuthTarget, setUploadingAuthTarget] = useState<'both' | 'login' | 'signup' | null>(null);
  const [previewLang, setPreviewLang] = useState<Language>(language);

  const bothAuthFileRef = useRef<HTMLInputElement | null>(null);
  const loginAuthFileRef = useRef<HTMLInputElement | null>(null);
  const signupAuthFileRef = useRef<HTMLInputElement | null>(null);

  const slides = draft.heroSlides || [];

  const updateSlide = (idx: number, patch: Partial<HeroBannerSlide>) => {
    setDraft((prev) => {
      const next = [...prev.heroSlides];
      next[idx] = { ...next[idx], ...patch };
      return syncHeroSlidesToLegacy(prev, next);
    });
  };

  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= slides.length) return;
    setDraft((prev) => {
      const next = [...prev.heroSlides];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return syncHeroSlidesToLegacy(prev, next);
    });
  };

  const addSlide = () => {
    const newSlide: HeroBannerSlide = {
      id: makeSlideId(),
      visible: true,
      imageUrl: DEFAULT_HERO_BANNER_URL,
      alt: {
        en: 'Illustrated children storybook banner',
        bn: 'শিশুদের ছবির গল্পের ব্যানার',
      },
      subtitle: {
        en: 'New Story Collection',
        bn: 'নতুন গল্পের সংগ্রহ',
      },
      heading: {
        en: 'Explore Bedtime Tales Crafted for Little Ears',
        bn: 'ঘুমের আগে ছোটদের জন্য চমৎকার সব গল্প',
      },
      paragraph: {
        en: 'Read together in Bangla and English with gentle illustrations and calm audio narration.',
        bn: 'সুন্দর ছবি ও শান্ত অডিওর সাথে বাংলা ও ইংরেজিতে গল্প পড়ুন ও শুনুন।',
      },
      primaryCtaText: { en: 'Explore Storybooks', bn: 'গল্পের বই দেখুন' },
      primaryCtaHref: '/books',
      secondaryCtaText: { en: 'Story Series', bn: 'গল্পের সিরিজ' },
      secondaryCtaHref: '/series',
    };
    setDraft((prev) => syncHeroSlidesToLegacy(prev, [...prev.heroSlides, newSlide]));
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setDraft((prev) =>
      syncHeroSlidesToLegacy(
        prev,
        prev.heroSlides.filter((_, i) => i !== idx)
      )
    );
  };

  const handleSlideImageUpload = async (idx: number, slideId: string, file: File | null) => {
    if (!file) return;
    setUploadingSlideId(slideId);
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      updateSlide(idx, { imageUrl: url });
      onFeedback(
        'success',
        isBn ? 'ব্যানার ছবি আপলোড ও স্লাইডে যুক্ত হয়েছে।' : 'Banner image uploaded to slide.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingSlideId(null);
    }
  };

  const handleAuthPopupUpload = async (
    target: 'both' | 'login' | 'signup',
    file: File | null
  ) => {
    if (!file) return;
    setUploadingAuthTarget(target);
    try {
      const url = await uploadAdminCmsImage(file, token, previewRole, onUnauthorized);
      setDraft((prev) => ({
        ...prev,
        branding: {
          ...prev.branding,
          ...(target === 'login' || target === 'both' ? { authLoginImage: url } : {}),
          ...(target === 'signup' || target === 'both' ? { authSignupImage: url } : {}),
        },
      }));
      onFeedback(
        'success',
        isBn
          ? 'অথ পপ-আপ ছবি ড্রাফটে যুক্ত হয়েছে। লাইভ করতে সেভ বা পাবলিশ করুন।'
          : 'Auth popup illustration applied to draft. Save or publish to push live.'
      );
    } catch (err) {
      onFeedback('error', err instanceof Error ? err.message : 'Auth illustration upload failed.');
    } finally {
      setUploadingAuthTarget(null);
    }
  };

  const handleAuthPopupReset = () => {
    setDraft((prev) => ({
      ...prev,
      branding: {
        ...prev.branding,
        authLoginImage: DEFAULT_AUTH_POPUP_IMAGE_URL,
        authSignupImage: DEFAULT_AUTH_POPUP_IMAGE_URL,
        authAltText: { ...DEFAULT_AUTH_POPUP_ALT },
      },
    }));
    onFeedback(
      'success',
      isBn
        ? 'অথ পপ-আপ ছবি ডিফল্টে রিসেট করা হয়েছে।'
        : 'Auth popup illustrations reset to default in draft.'
    );
  };

  const authLoginSrc = draft.branding.authLoginImage || DEFAULT_AUTH_POPUP_IMAGE_URL;
  const authSignupSrc = draft.branding.authSignupImage || DEFAULT_AUTH_POPUP_IMAGE_URL;
  const authAlt = draft.branding.authAltText || DEFAULT_AUTH_POPUP_ALT;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-4 sm:p-5">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
            <ImageIcon className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
            <span>
              {isBn
                ? `হিরো ব্যানার ও স্লাইড ম্যানেজার (${slides.length}টি)`
                : `Hero Banner & Slide Manager (${slides.length} ${slides.length === 1 ? 'Slide' : 'Slides'})`}
            </span>
          </h3>
          <p className="mt-1 text-xs text-[#331103]/70 dark:text-slate-400">
            {isBn
              ? 'একাধিক ব্যানার যোগ করলে হোমপেজ হিরোতে স্বয়ংক্রিয়ভাবে স্লাইডার ও ডট নেভিগেশন চালু হবে।'
              : 'Adding 2 or more visible slides activates smooth rotation, arrows, and dot indicators on the Landing Hero.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPreviewLang('en')}
              className={`cursor-pointer rounded-full px-2.5 py-1 whitespace-nowrap ${
                previewLang === 'en'
                  ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                  : 'text-[#331103]/75 dark:text-slate-300'
              }`}
            >
              Preview: EN
            </button>
            <button
              type="button"
              onClick={() => setPreviewLang('bn')}
              className={`cursor-pointer rounded-full px-2.5 py-1 whitespace-nowrap ${
                previewLang === 'bn'
                  ? 'bg-[#331103] text-white dark:bg-[#FF5D1E] dark:text-[#331103]'
                  : 'text-[#331103]/75 dark:text-slate-300'
              }`}
            >
              প্রিভিউ: বাংলা
            </button>
          </div>

          <button
            type="button"
            disabled={!canWrite}
            onClick={addSlide}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF5D1E] px-4 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'নতুন ব্যানার স্লাইড যোগ' : 'Add Banner Slide'}</span>
          </button>
        </div>
      </div>

      {/* Slides List */}
      <div className="space-y-5">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
              slide.visible
                ? 'border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80'
                : 'border-dashed border-[#331103]/25 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-900/60 opacity-85'
            }`}
          >
            {/* Slide Controls Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#331103]/10 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5D1E]/15 text-xs font-extrabold text-[#FF5D1E] tabular-nums">
                  #{idx + 1}
                </span>
                <span className="text-sm font-bold text-[#331103] dark:text-slate-100">
                  {slide.heading[previewLang] || slide.heading.en || `Slide ${idx + 1}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canWrite}
                  onClick={() => updateSlide(idx, { visible: !slide.visible })}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold whitespace-nowrap ${
                    slide.visible
                      ? 'border-[#0D6E66]/30 bg-[#E6F4F3] text-[#0D6E66] dark:bg-teal-950/60 dark:text-teal-300'
                      : 'border-slate-300 bg-slate-200 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {slide.visible ? (
                    <Eye className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {slide.visible
                      ? isBn
                        ? 'দৃশ্যমান'
                        : 'Visible'
                      : isBn
                        ? 'লুকানো'
                        : 'Hidden'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canWrite || idx === 0}
                  onClick={() => moveSlide(idx, -1)}
                  title={isBn ? 'উপরে নিন' : 'Move up'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 text-[#331103] dark:text-slate-200 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canWrite || idx === slides.length - 1}
                  onClick={() => moveSlide(idx, 1)}
                  title={isBn ? 'নিচে নিন' : 'Move down'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-900 text-[#331103] dark:text-slate-200 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canWrite || slides.length <= 1}
                  onClick={() => removeSlide(idx)}
                  title={isBn ? 'স্লাইড মুছুন' : 'Delete slide'}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-900 text-red-600 disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Slide Mini Visual Preview + Image Controls */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900">
                  <SafeImage
                    src={slide.imageUrl}
                    alt={slide.alt[previewLang] || slide.alt.en}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="border-t border-[#331103]/10 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3">
                    <p className="text-[11px] font-bold text-[#0D6E66] dark:text-teal-300">
                      {slide.subtitle[previewLang] || slide.subtitle.en}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#331103] dark:text-slate-100">
                      {slide.heading[previewLang] || slide.heading.en}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#FF5D1E] px-2.5 py-0.5 text-[10px] font-bold text-[#331103]">
                        {slide.primaryCtaText[previewLang] || slide.primaryCtaText.en}
                      </span>
                      <span className="rounded-full border border-[#331103]/20 dark:border-slate-600 px-2.5 py-0.5 text-[10px] font-semibold text-[#331103] dark:text-slate-200">
                        {slide.secondaryCtaText[previewLang] || slide.secondaryCtaText.en}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/60 p-3">
                  <label className="block text-[11px] font-bold text-[#331103] dark:text-slate-200">
                    {isBn ? 'ব্যানার ছবির URL বা আপলোড' : 'Banner Image URL or Upload'}
                  </label>
                  <input
                    type="text"
                    disabled={!canWrite}
                    value={slide.imageUrl}
                    onChange={(e) => updateSlide(idx, { imageUrl: e.target.value })}
                    placeholder="https://... or /assets/..."
                    className="w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-3 py-1.5 text-[11px] font-semibold text-white dark:text-[#331103] hover:opacity-90 whitespace-nowrap">
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {uploadingSlideId === slide.id
                          ? isBn
                            ? 'আপলোড হচ্ছে...'
                            : 'Uploading...'
                          : isBn
                            ? 'ছবি আপলোড করুন'
                            : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        disabled={!canWrite}
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          void handleSlideImageUpload(idx, slide.id, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() => updateSlide(idx, { imageUrl: '' })}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>{isBn ? 'ছবি সরান' : 'Remove'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() => updateSlide(idx, { imageUrl: DEFAULT_HERO_BANNER_URL })}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E] whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>{isBn ? 'ডিফল্ট ছবি' : 'Reset Default'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Slide Bilingual Fields */}
              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Subtitle / Eyebrow (EN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.subtitle.en}
                      onChange={(e) =>
                        updateSlide(idx, {
                          subtitle: { ...slide.subtitle, en: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      সাবটাইটেল / আইব্রো (BN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.subtitle.bn}
                      onChange={(e) =>
                        updateSlide(idx, {
                          subtitle: { ...slide.subtitle, bn: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Hero Heading (EN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.heading.en}
                      onChange={(e) =>
                        updateSlide(idx, {
                          heading: { ...slide.heading, en: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      হিরো শিরোনাম (BN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.heading.bn}
                      onChange={(e) =>
                        updateSlide(idx, {
                          heading: { ...slide.heading, bn: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Paragraph (EN)
                    </label>
                    <textarea
                      rows={2}
                      disabled={!canWrite}
                      value={slide.paragraph.en}
                      onChange={(e) =>
                        updateSlide(idx, {
                          paragraph: { ...slide.paragraph, en: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      বিবরণ অনুচ্ছেদ (BN)
                    </label>
                    <textarea
                      rows={2}
                      disabled={!canWrite}
                      value={slide.paragraph.bn}
                      onChange={(e) =>
                        updateSlide(idx, {
                          paragraph: { ...slide.paragraph, bn: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Image Alt Text (EN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.alt.en}
                      onChange={(e) =>
                        updateSlide(idx, { alt: { ...slide.alt, en: e.target.value } })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      ছবির Alt টেক্সট (BN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.alt.bn}
                      onChange={(e) =>
                        updateSlide(idx, { alt: { ...slide.alt, bn: e.target.value } })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Primary & Secondary CTAs */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE]/55 dark:bg-slate-900/50 p-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Primary CTA (EN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.primaryCtaText.en}
                      onChange={(e) =>
                        updateSlide(idx, {
                          primaryCtaText: { ...slide.primaryCtaText, en: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      প্রাইমারি বাটন (BN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.primaryCtaText.bn}
                      onChange={(e) =>
                        updateSlide(idx, {
                          primaryCtaText: { ...slide.primaryCtaText, bn: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Primary Link / Route
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.primaryCtaHref}
                      onChange={(e) => updateSlide(idx, { primaryCtaHref: e.target.value })}
                      placeholder="/books"
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Secondary CTA (EN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.secondaryCtaText.en}
                      onChange={(e) =>
                        updateSlide(idx, {
                          secondaryCtaText: { ...slide.secondaryCtaText, en: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      সেকেন্ডারি বাটন (BN)
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.secondaryCtaText.bn}
                      onChange={(e) =>
                        updateSlide(idx, {
                          secondaryCtaText: { ...slide.secondaryCtaText, bn: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                      Secondary Link / Route
                    </label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={slide.secondaryCtaHref}
                      onChange={(e) => updateSlide(idx, { secondaryCtaHref: e.target.value })}
                      placeholder="/blog"
                      className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Auth Popup Art (Login & Create Account Illustration Manager) */}
      <div className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#331103] dark:text-slate-100">
              <ImagePlus className="h-4 w-4 text-[#FF5D1E]" aria-hidden="true" />
              <span>
                {isBn
                  ? 'লগইন ও সাইন-আপ পপ-আপ ছবি (Auth Popup Art)'
                  : 'Auth Popup Art (Login & Create Account)'}
              </span>
            </h3>
            <p className="mt-1 text-xs text-[#331103]/70 dark:text-slate-400">
              {isBn
                ? 'লগইন, ক্রিয়েট অ্যাকাউন্ট পপ-আপ এবং বইয়ের পেজ-৭ গেটের পাশে প্রদর্শিত ৩:৪ ছবি নিয়ন্ত্রণ করুন।'
                : 'Customize the 3:4 storybook illustration shown beside Login, Sign Up, and the Reader Page 7 gate.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0D6E66]/30 bg-[#0D6E66]/10 px-3.5 py-1.5 text-xs font-semibold text-[#0D6E66] dark:text-teal-300"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'লগইন প্রিভিউ' : 'Preview Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0D6E66]/30 bg-[#0D6E66]/10 px-3.5 py-1.5 text-xs font-semibold text-[#0D6E66] dark:text-teal-300"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? 'সাইন-আপ প্রিভিউ' : 'Preview Sign Up'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-900/60 p-4">
          <input
            ref={bothAuthFileRef}
            type="file"
            disabled={!canWrite}
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleAuthPopupUpload('both', e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={!canWrite || Boolean(uploadingAuthTarget)}
            onClick={() => bothAuthFileRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF5D1E] px-5 py-2 text-xs font-bold text-[#331103] hover:bg-[#E54E12] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {uploadingAuthTarget === 'both'
                ? isBn
                  ? 'আপলোড হচ্ছে...'
                  : 'Uploading...'
                : isBn
                  ? 'উভয়ের ছবি আপলোড করুন'
                  : 'Upload Image for Both'}
            </span>
          </button>
          <button
            type="button"
            disabled={!canWrite || Boolean(uploadingAuthTarget)}
            onClick={handleAuthPopupReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-200 hover:border-[#FF5D1E] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? 'ডিফল্ট রিসেট' : 'Reset Default'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            {
              key: 'login' as const,
              field: 'authLoginImage' as const,
              title: isBn ? 'লগইন পপ-আপ ছবি' : 'Login Popup Illustration',
              src: authLoginSrc,
              refObj: loginAuthFileRef,
              btnLabel: isBn ? 'লগইনের ছবি বদলান' : 'Change Login Image',
              urlPlaceholder: 'Login Image URL',
            },
            {
              key: 'signup' as const,
              field: 'authSignupImage' as const,
              title: isBn ? 'ক্রিয়েট অ্যাকাউন্ট ছবি' : 'Create Account Illustration',
              src: authSignupSrc,
              refObj: signupAuthFileRef,
              btnLabel: isBn ? 'সাইন-আপ ছবি বদলান' : 'Change Sign Up Image',
              urlPlaceholder: 'Sign Up Image URL',
            },
          ].map((card) => (
            <div
              key={card.key}
              className="rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[#FAF7EE]/60 dark:bg-slate-900/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#331103] dark:text-slate-100">
                  {card.title}
                </h4>
                <span className="text-xs text-[#331103]/60 dark:text-slate-400">3:4</span>
              </div>
              <div className="aspect-[3/4] max-h-[260px] overflow-hidden rounded-xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-slate-900">
                <SafeImage src={card.src} alt={card.title} className="h-full w-full object-cover" />
              </div>
              <input
                ref={card.refObj}
                type="file"
                disabled={!canWrite}
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleAuthPopupUpload(card.key, e.target.files?.[0] || null);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={!canWrite || Boolean(uploadingAuthTarget)}
                onClick={() => card.refObj.current?.click()}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {uploadingAuthTarget === card.key
                    ? isBn
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : card.btnLabel}
                </span>
              </button>
              <div>
                <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
                  {card.urlPlaceholder}
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={card.src}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      branding: {
                        ...prev.branding,
                        [card.field]: e.target.value,
                      },
                    }))
                  }
                  placeholder="https://... or /assets/..."
                  className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-mono text-[#331103] dark:text-slate-100 disabled:opacity-60"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
              Auth Image Alt Text (EN)
            </label>
            <input
              type="text"
              disabled={!canWrite}
              value={authAlt.en}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  branding: {
                    ...prev.branding,
                    authAltText: { ...authAlt, en: e.target.value },
                  },
                }))
              }
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs text-[#331103] dark:text-slate-100 disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#331103]/70 dark:text-slate-400">
              পপ-আপ ছবির Alt টেক্সট (BN)
            </label>
            <input
              type="text"
              disabled={!canWrite}
              value={authAlt.bn}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  branding: {
                    ...prev.branding,
                    authAltText: { ...authAlt, bn: e.target.value },
                  },
                }))
              }
              className="mt-1 w-full rounded-lg border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-3 py-1.5 text-xs font-bangla text-[#331103] dark:text-slate-100 disabled:opacity-60"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
