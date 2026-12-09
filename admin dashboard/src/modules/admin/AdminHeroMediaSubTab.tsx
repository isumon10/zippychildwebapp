import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { DEFAULT_SITE_CONFIG, HeroMediaSlide } from '../../types/siteConfig';
import { uploadAdminMediaFile } from './cmsApi';
import { SafeImage } from '../../components/SafeImage';
import { AuthModal } from '../../components/AuthModal';
import { ReaderAccessGate } from '../../components/ReaderAccessGate';

const ACCEPTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export function AdminHeroMediaSubTab() {
  const {
    draftConfig,
    updateDraftConfig,
    publishSiteConfig,
    saveDraftChanges,
    cmsSyncing,
    cmsSyncError,
    clearCmsSyncError,
  } = useContent();
  const { token } = useAuth();
  const { lang } = useLanguage();

  const [error, setError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<
    'both' | 'login' | 'signup' | 'hero' | 'footer' | 'slide' | null
  >(null);

  const [previewModalMode, setPreviewModalMode] = useState<'login' | 'signup' | null>(null);
  const [showGatePreview, setShowGatePreview] = useState(false);

  const [slideUrl, setSlideUrl] = useState('');
  const [slideTitleEn, setSlideTitleEn] = useState('');
  const [slideTitleBn, setSlideTitleBn] = useState('');
  const [slideSubtitleEn, setSlideSubtitleEn] = useState('');
  const [slideSubtitleBn, setSlideSubtitleBn] = useState('');

  const uploadViaMediaApi = async (file: File): Promise<string> => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const fallbackMimeType =
      extension === 'png'
        ? 'image/png'
        : extension === 'jpg' || extension === 'jpeg'
          ? 'image/jpeg'
          : extension === 'webp'
            ? 'image/webp'
            : '';
    const declaredMimeType = file.type.toLowerCase();
    if (
      !ACCEPTED_IMAGE_TYPES.has(declaredMimeType) &&
      !ACCEPTED_IMAGE_TYPES.has(fallbackMimeType)
    ) {
      throw new Error(
        lang === 'bn'
          ? 'শুধুমাত্র PNG, JPEG অথবা WebP ইমেজ আপলোড করা যাবে।'
          : 'Only PNG, JPEG, or WebP images are supported.',
      );
    }
    const uploaded = await uploadAdminMediaFile(token, file);
    return uploaded.url;
  };

  const handleAuthArtUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'both' | 'login' | 'signup',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setStatusNotice(null);
    setUploadingTarget(target);
    try {
      const url = await uploadViaMediaApi(file);
      updateDraftConfig((p) => ({
        ...p,
        branding: {
          ...p.branding,
          ...(target === 'both'
            ? { authLoginImage: url, authSignupImage: url }
            : target === 'login'
              ? { authLoginImage: url }
              : { authSignupImage: url }),
        },
      }));
      setStatusNotice(
        target === 'both'
          ? lang === 'bn'
            ? 'উভয় পপআপ আর্টের জন্য ছবি আপলোড ও সেট করা হয়েছে। লাইভ করতে Save Draft বা Publish চাপুন।'
            : 'Image uploaded for both Login & Sign Up popups. Click Save Draft or Publish to persist.'
          : lang === 'bn'
            ? 'ছবি সফলভাবে আপলোড হয়েছে।'
            : 'Illustration image uploaded cleanly.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleBannerUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'heroBannerUrl' | 'footerBannerUrl',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploadingTarget(field === 'heroBannerUrl' ? 'hero' : 'footer');
    try {
      const url = await uploadViaMediaApi(file);
      updateDraftConfig((p) => ({
        ...p,
        branding: { ...p.branding, [field]: url },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploadingTarget('slide');
    try {
      const url = await uploadViaMediaApi(file);
      setSlideUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Slide upload failed');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideUrl.trim() && !slideTitleEn.trim() && !slideTitleBn.trim()) return;
    const nextSlide: HeroMediaSlide = {
      id: `slide_${Date.now()}`,
      imageUrl: slideUrl.trim(),
      title: { en: slideTitleEn.trim(), bn: slideTitleBn.trim() },
      subtitle: { en: slideSubtitleEn.trim(), bn: slideSubtitleBn.trim() },
      ctaLabel: { en: 'Read Now', bn: 'এখনই পড়ুন' },
      ctaHref: '/catalog',
      visible: true,
    };
    updateDraftConfig((p) => ({
      ...p,
      heroSlides: [...p.heroSlides, nextSlide],
    }));
    setSlideUrl('');
    setSlideTitleEn('');
    setSlideTitleBn('');
    setSlideSubtitleEn('');
    setSlideSubtitleBn('');
  };

  const handleSaveDraftClick = async () => {
    setError(null);
    const saved = await saveDraftChanges();
    if (!saved) {
      setError(lang === 'bn' ? 'ড্রাফট সেভ হয়নি। সার্ভার সংযোগ পরীক্ষা করুন।' : 'Draft was not saved. Check the server connection.');
      return;
    }
    setStatusNotice(
      lang === 'bn'
        ? 'ড্রাফট পরিবর্তন সংরক্ষিত হয়েছে এবং সব ট্যাবে সিঙ্ক হয়েছে।'
        : 'Draft changes saved to CMS and synced.',
    );
  };

  const handlePublishClick = async () => {
    setError(null);
    const published = await publishSiteConfig();
    if (!published) {
      setError(lang === 'bn' ? 'পাবলিশ হয়নি। সার্ভার সংযোগ পরীক্ষা করুন।' : 'Changes were not published. Check the server connection.');
      return;
    }
    setStatusNotice(
      lang === 'bn'
        ? 'নতুন ব্র্যান্ডিং ও অথ পপআপ আর্ট পাবলিশ করা হয়েছে!'
        : 'Published site branding & Auth Popup Art live across tabs!',
    );
  };

  const renderArtPlaceholder = (label: string) => (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[var(--zippy-surface-bg)] text-[var(--zippy-text-muted)]">
      <ImageIcon className="w-7 h-7 opacity-45 mb-2" />
      <span className="text-xs font-semibold text-[var(--zippy-text)]">{label}</span>
      <span className="text-[11px] mt-1">
        {lang === 'bn' ? '৩:৪ ইলাস্ট্রেশন ফাঁকা' : 'Empty 3:4 slot'}
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      {(error || cmsSyncError) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error || cmsSyncError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              clearCmsSyncError();
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {statusNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300/80 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button type="button" onClick={() => setStatusNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Auth Popup Art (Login & Create Account) */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn'
                  ? 'অথ পপআপ আর্ট (লগইন ও অ্যাকাউন্ট তৈরি)'
                  : 'Auth Popup Art (Login & Create Account)'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                branding.authLoginImage · branding.authSignupImage · branding.authAltText
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FF5D1E] hover:bg-[#E64D10] text-white cursor-pointer whitespace-nowrap transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingTarget === 'both'
                  ? lang === 'bn'
                    ? 'আপলোড হচ্ছে...'
                    : 'Uploading...'
                  : lang === 'bn'
                    ? 'উভয়ের জন্য ছবি আপলোড'
                    : 'Upload Image for Both'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingTarget !== null}
                onChange={(e) => handleAuthArtUpload(e, 'both')}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={cmsSyncing}
              onClick={handleSaveDraftClick}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] disabled:opacity-60"
            >
              {cmsSyncing
                ? lang === 'bn'
                  ? 'সিঙ্ক হচ্ছে...'
                  : 'Syncing...'
                : lang === 'bn'
                  ? 'ড্রাফট সেভ'
                  : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={cmsSyncing}
              onClick={handlePublishClick}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)] disabled:opacity-60"
            >
              {lang === 'bn' ? 'পাবলিশ' : 'Publish'}
            </button>
          </div>
        </div>

        {/* Login & Sign Up Cards (3:4 Aspect Ratio Previews) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Login Popup Art Card */}
          <div className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--zippy-text)]">
                  {lang === 'bn' ? 'লগইন পপআপ আর্ট (৩:৪)' : 'Login Popup Art (3:4)'}
                </h3>
                <p className="text-[11px] text-[var(--zippy-text-muted)]">
                  branding.authLoginImage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalMode('login')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)]"
              >
                <Eye className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
                <span>{lang === 'bn' ? 'লগইন প্রিভিউ' : 'Preview Login Modal'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-5">
                <div className="aspect-[3/4] w-full rounded-xl overflow-hidden border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                  <SafeImage
                    src={draftConfig.branding.authLoginImage}
                    alt={
                      draftConfig.branding.authAltText[lang] ||
                      draftConfig.branding.authAltText.en
                    }
                    className="w-full h-full object-cover"
                    fallback={renderArtPlaceholder(
                      lang === 'bn' ? 'লগইন আর্ট' : 'Login Art',
                    )}
                  />
                </div>
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                    {lang === 'bn' ? 'সরাসরি ইমেজ URL' : 'Direct Image URL'}
                  </label>
                  <input
                    type="text"
                    value={draftConfig.branding.authLoginImage}
                    onChange={(e) =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, authLoginImage: e.target.value },
                      }))
                    }
                    placeholder="/api/media/... or https://..."
                    className="w-full px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingTarget === 'login'
                        ? lang === 'bn'
                          ? 'আপলোড হচ্ছে...'
                          : 'Uploading...'
                        : lang === 'bn'
                          ? 'ছবি আপলোড'
                          : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingTarget !== null}
                      onChange={(e) => handleAuthArtUpload(e, 'login')}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={!draftConfig.branding.authLoginImage}
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, authLoginImage: '' },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-red-600 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-45"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'রিমুভ' : 'Remove'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: {
                          ...p.branding,
                          authLoginImage: DEFAULT_SITE_CONFIG.branding.authLoginImage,
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'ডিফল্ট রিসেট' : 'Reset Default'}</span>
                  </button>
                </div>

                <p className="text-[11px] text-[var(--zippy-text-muted)] leading-relaxed">
                  {lang === 'bn'
                    ? 'PNG, JPEG বা WebP (সর্বোচ্চ ৫ MB)। ৩:৪ অনুপাতের ছবি সবচেয়ে ভালো দেখায়।'
                    : 'PNG, JPEG, or WebP up to 5 MB. Portrait 3:4 artwork fits the modal panel cleanly.'}
                </p>
              </div>
            </div>
          </div>

          {/* Sign Up Popup Art Card */}
          <div className="rounded-xl border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--zippy-text)]">
                  {lang === 'bn' ? 'সাইন আপ পপআপ আর্ট (৩:৪)' : 'Sign Up Popup Art (3:4)'}
                </h3>
                <p className="text-[11px] text-[var(--zippy-text-muted)]">
                  branding.authSignupImage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalMode('signup')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)]"
              >
                <Eye className="w-3.5 h-3.5 text-[var(--zippy-primary)]" />
                <span>{lang === 'bn' ? 'সাইন আপ প্রিভিউ' : 'Preview Sign Up Modal'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-5">
                <div className="aspect-[3/4] w-full rounded-xl overflow-hidden border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]">
                  <SafeImage
                    src={draftConfig.branding.authSignupImage}
                    alt={
                      draftConfig.branding.authAltText[lang] ||
                      draftConfig.branding.authAltText.en
                    }
                    className="w-full h-full object-cover"
                    fallback={renderArtPlaceholder(
                      lang === 'bn' ? 'সাইন আপ আর্ট' : 'Sign Up Art',
                    )}
                  />
                </div>
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                    {lang === 'bn' ? 'সরাসরি ইমেজ URL' : 'Direct Image URL'}
                  </label>
                  <input
                    type="text"
                    value={draftConfig.branding.authSignupImage}
                    onChange={(e) =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, authSignupImage: e.target.value },
                      }))
                    }
                    placeholder="/api/media/... or https://..."
                    className="w-full px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] hover:border-[var(--zippy-primary)] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingTarget === 'signup'
                        ? lang === 'bn'
                          ? 'আপলোড হচ্ছে...'
                          : 'Uploading...'
                        : lang === 'bn'
                          ? 'ছবি আপলোড'
                          : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingTarget !== null}
                      onChange={(e) => handleAuthArtUpload(e, 'signup')}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={!draftConfig.branding.authSignupImage}
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: { ...p.branding, authSignupImage: '' },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-red-600 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-45"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'রিমুভ' : 'Remove'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        branding: {
                          ...p.branding,
                          authSignupImage: DEFAULT_SITE_CONFIG.branding.authSignupImage,
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)] hover:text-[var(--zippy-text)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'ডিফল্ট রিসেট' : 'Reset Default'}</span>
                  </button>
                </div>

                <p className="text-[11px] text-[var(--zippy-text-muted)] leading-relaxed">
                  {lang === 'bn'
                    ? 'সাইন আপ পপআপ ও রিডার পেজ-৭ গেটে স্বয়ংক্রিয়ভাবে প্রদর্শিত হয়।'
                    : 'Rendered dynamically in the Sign Up popup and Reader Page-7 access gate.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bilingual Alt Text Inputs & Page-7 Gate Live Preview */}
        <div className="pt-4 border-t border-[var(--zippy-border)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn'
                  ? 'ইলাস্ট্রেশন Alt টেক্সট (English)'
                  : 'Illustration Alt Text (EN)'}
              </label>
              <input
                type="text"
                value={draftConfig.branding.authAltText.en}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    branding: {
                      ...p.branding,
                      authAltText: { ...p.branding.authAltText, en: e.target.value },
                    },
                  }))
                }
                placeholder="Storybook reading illustration"
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--zippy-text-muted)] mb-1">
                {lang === 'bn'
                  ? 'ইলাস্ট্রেশন Alt টেক্সট (বাংলা)'
                  : 'Illustration Alt Text (BN)'}
              </label>
              <input
                type="text"
                value={draftConfig.branding.authAltText.bn}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    branding: {
                      ...p.branding,
                      authAltText: { ...p.branding.authAltText, bn: e.target.value },
                    },
                  }))
                }
                placeholder="গল্পের বই পড়ার ইলাস্ট্রেশন"
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[var(--zippy-text-muted)]">
              {lang === 'bn'
                ? 'পেজ-৭ রিডার অ্যাক্সেস গেটে লাইভ ড্রাফট প্রিভিউ দেখুন'
                : 'Preview live draft rendering inside Reader Page-7 Access Gate'}
            </span>
            <button
              type="button"
              onClick={() => setShowGatePreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)]"
            >
              {showGatePreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {showGatePreview
                  ? lang === 'bn'
                    ? 'গেট প্রিভিউ লুকান'
                    : 'Hide Page-7 Gate Preview'
                  : lang === 'bn'
                    ? 'পেজ-৭ গেট প্রিভিউ দেখুন'
                    : 'Preview Reader Page-7 Gate'}
              </span>
            </button>
          </div>

          {showGatePreview && (
            <ReaderAccessGate
              source="draft"
              onOpenAuthModal={(mode) => setPreviewModalMode(mode)}
            />
          )}
        </div>
      </section>

      {/* Primary Hero Banner & Footer Banner */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--zippy-border)]">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-[var(--zippy-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--zippy-text)]">
                {lang === 'bn' ? 'হিরো ব্যানার ও ফুটার ব্যানার ইমেজ' : 'Hero & Footer Banner Images'}
              </h2>
              <p className="text-xs text-[var(--zippy-text-muted)]">
                branding.heroBannerUrl · branding.footerBannerUrl
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cmsSyncing}
              onClick={handleSaveDraftClick}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)]"
            >
              {lang === 'bn' ? 'ড্রাফট সেভ' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={cmsSyncing}
              onClick={handlePublishClick}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              {lang === 'bn' ? 'পাবলিশ' : 'Publish'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Hero Banner */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
              {lang === 'bn' ? 'হিরো ব্যানার ইমেজ (branding.heroBannerUrl)' : 'Hero Banner Image (branding.heroBannerUrl)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftConfig.branding.heroBannerUrl}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    branding: { ...p.branding, heroBannerUrl: e.target.value },
                  }))
                }
                placeholder="https://... or upload banner"
                className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingTarget === 'hero'
                    ? lang === 'bn'
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : lang === 'bn'
                      ? 'আপলোড'
                      : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingTarget !== null}
                  onChange={(e) => handleBannerUpload(e, 'heroBannerUrl')}
                  className="hidden"
                />
              </label>
              {draftConfig.branding.heroBannerUrl && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: { ...p.branding, heroBannerUrl: '' },
                    }))
                  }
                  className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200"
                >
                  {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                </button>
              )}
            </div>
            {draftConfig.branding.heroBannerUrl ? (
              <img
                src={draftConfig.branding.heroBannerUrl}
                alt="Hero banner preview"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-xl border border-[var(--zippy-border)]"
              />
            ) : (
              <div className="w-full h-44 rounded-xl border border-dashed border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)] flex flex-col items-center justify-center text-xs text-[var(--zippy-text-muted)]">
                <ImageIcon className="w-6 h-6 opacity-50 mb-1.5" />
                <span>{lang === 'bn' ? 'কোনো হিরো ব্যানার সেট করা হয়নি' : 'No hero banner uploaded yet'}</span>
              </div>
            )}
          </div>

          {/* Footer Banner */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[var(--zippy-text-muted)]">
              {lang === 'bn' ? 'ফুটার ব্যানার ইমেজ (branding.footerBannerUrl)' : 'Footer Banner Image (branding.footerBannerUrl)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftConfig.branding.footerBannerUrl}
                onChange={(e) =>
                  updateDraftConfig((p) => ({
                    ...p,
                    branding: { ...p.branding, footerBannerUrl: e.target.value },
                  }))
                }
                placeholder="https://... or upload banner"
                className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-page-bg)]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] hover:border-[var(--zippy-primary)] cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingTarget === 'footer'
                    ? lang === 'bn'
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : lang === 'bn'
                      ? 'আপলোড'
                      : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingTarget !== null}
                  onChange={(e) => handleBannerUpload(e, 'footerBannerUrl')}
                  className="hidden"
                />
              </label>
              {draftConfig.branding.footerBannerUrl && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraftConfig((p) => ({
                      ...p,
                      branding: { ...p.branding, footerBannerUrl: '' },
                    }))
                  }
                  className="px-2.5 py-2 rounded-xl text-xs text-red-600 border border-red-200"
                >
                  {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                </button>
              )}
            </div>
            {draftConfig.branding.footerBannerUrl ? (
              <img
                src={draftConfig.branding.footerBannerUrl}
                alt="Footer banner preview"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-xl border border-[var(--zippy-border)]"
              />
            ) : (
              <div className="w-full h-44 rounded-xl border border-dashed border-[var(--zippy-border)] bg-[var(--zippy-surface-bg)] flex flex-col items-center justify-center text-xs text-[var(--zippy-text-muted)]">
                <ImageIcon className="w-6 h-6 opacity-50 mb-1.5" />
                <span>{lang === 'bn' ? 'কোনো ফুটার ব্যানার সেট করা হয়নি' : 'No footer banner uploaded yet'}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hero Carousel Slides */}
      <section className="rounded-2xl border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--zippy-border)]">
          <div>
            <h3 className="text-base font-bold text-[var(--zippy-text)]">
              {lang === 'bn' ? 'হিরো মিডিয়া স্লাইড সমূহ' : 'Hero Media Slides'}
            </h3>
            <p className="text-xs text-[var(--zippy-text-muted)]">
              {lang === 'bn'
                ? 'ক্যারোসেল স্লাইড যোগ, পরিবর্তন ও রিমুভ করুন'
                : 'Add, edit, toggle visibility, or remove hero showcase slides'}
            </p>
          </div>
          {draftConfig.heroSlides.length > 0 && (
            <button
              type="button"
              onClick={() => updateDraftConfig((p) => ({ ...p, heroSlides: [] }))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] text-[var(--zippy-text-muted)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সব রিমুভ' : 'Clear Slides'}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleAddSlide} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--zippy-surface-bg)]">
          <div className="md:col-span-2 flex items-center gap-2">
            <input
              type="text"
              value={slideUrl}
              onChange={(e) => setSlideUrl(e.target.value)}
              placeholder="Slide Image URL or Upload..."
              className="flex-1 px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingTarget === 'slide'
                  ? lang === 'bn'
                    ? 'আপলোড হচ্ছে...'
                    : 'Uploading...'
                  : lang === 'bn'
                    ? 'আপলোড'
                    : 'Upload'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingTarget !== null}
                onChange={handleSlideImageUpload}
                className="hidden"
              />
            </label>
          </div>
          <input
            type="text"
            value={slideTitleEn}
            onChange={(e) => setSlideTitleEn(e.target.value)}
            placeholder="Slide Title (English)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
          />
          <input
            type="text"
            value={slideTitleBn}
            onChange={(e) => setSlideTitleBn(e.target.value)}
            placeholder="স্লাইড শিরোনাম (বাংলা)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
          />
          <input
            type="text"
            value={slideSubtitleEn}
            onChange={(e) => setSlideSubtitleEn(e.target.value)}
            placeholder="Subtitle (English)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
          />
          <input
            type="text"
            value={slideSubtitleBn}
            onChange={(e) => setSlideSubtitleBn(e.target.value)}
            placeholder="সাবটাইটেল (বাংলা)"
            className="px-3 py-2 rounded-xl text-xs border border-[var(--zippy-border)] bg-[var(--zippy-card-bg)]"
          />
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--zippy-button-bg)] text-[var(--zippy-button-text)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'স্লাইড যোগ করুন' : 'Add Slide'}</span>
            </button>
          </div>
        </form>

        {draftConfig.heroSlides.length === 0 ? (
          <p className="text-xs text-[var(--zippy-text-muted)] text-center py-6">
            {lang === 'bn' ? 'এখনো কোনো হিরো স্লাইড যোগ করা হয়নি।' : 'No carousel slides added yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--zippy-border)]">
            {draftConfig.heroSlides.map((slide) => (
              <div key={slide.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {slide.imageUrl ? (
                    <img
                      src={slide.imageUrl}
                      alt={slide.title.en}
                      referrerPolicy="no-referrer"
                      className="w-16 h-11 rounded-lg object-cover border border-[var(--zippy-border)]"
                    />
                  ) : (
                    <div className="w-16 h-11 rounded-lg bg-[var(--zippy-surface-bg)] flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 text-[var(--zippy-text-muted)]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--zippy-text)] truncate">
                      {slide.title[lang] || slide.title.en || slide.title.bn || 'Untitled Slide'}
                    </div>
                    <div className="text-xs text-[var(--zippy-text-muted)] truncate">
                      {slide.subtitle[lang] || slide.subtitle.en || '—'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s) =>
                          s.id === slide.id ? { ...s, visible: !s.visible } : s,
                        ),
                      }))
                    }
                    className="p-2 rounded-lg border border-[var(--zippy-border)]"
                  >
                    {slide.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftConfig((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.filter((s) => s.id !== slide.id),
                      }))
                    }
                    className="p-2 rounded-lg border border-red-200 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Live Auth Popup Preview */}
      <AuthModal
        isOpen={previewModalMode !== null}
        onClose={() => setPreviewModalMode(null)}
        initialMode={previewModalMode || 'login'}
        source="draft"
      />
    </div>
  );
}
