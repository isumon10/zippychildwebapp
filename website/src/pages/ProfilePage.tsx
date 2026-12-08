import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bookmark,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogOut,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { CustomContentBlocks } from '../components/CustomContentBlocks';
import { SafeImage } from '../components/SafeImage';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { ProfileTabId, getVisibleProfileTabs } from '../modules/profile';
import { getShelfCapacitySummary } from '../modules/shelf';

const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Invalid image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function ProfilePage() {
  const {
    language,
    t,
    user,
    isAuthenticated,
    openAuthModal,
    logoutUser,
    updateProfile,
    updateUserPassword,
    deleteAccount,
    readingProgress,
    removeReadingItems,
    restoreReadingItems,
    shelf,
    purchasedBookIds,
    showToast,
  } = useLanguage();
  const { publishedBooks, effectiveSiteConfig } = useContent();
  const { navigate } = useRouter();

  const isBn = language === 'bn';
  const shelfProfileCfg = effectiveSiteConfig.pageSections.shelfProfile;
  const profileCfg = shelfProfileCfg.profile;

  const visibleTabs = getVisibleProfileTabs();
  const [activeTab, setActiveTab] = useState<ProfileTabId>('reading');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  // Settings — Profile Picture
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Settings — Personal Info
  const [fullNameInput, setFullNameInput] = useState(user?.name || '');
  const [personalInfoError, setPersonalInfoError] = useState<string | null>(null);

  // Settings — Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Settings — Delete Account Confirmation Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    setFullNameInput(user?.name || '');
  }, [user?.name]);

  // Keep selectedSlugs pruned to active readingProgress items
  useEffect(() => {
    const validSet = new Set(readingProgress.map((item) => item.bookSlug));
    setSelectedSlugs((prev) => prev.filter((slug) => validSet.has(slug)));
  }, [readingProgress]);

  useEffect(() => {
    if (!deleteModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDeleteModalOpen(false);
        setDeleteConfirmText('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteModalOpen]);

  const handleViewMyShelf = () => {
    navigate('/my-shelf');
  };

  if (!profileCfg.visible) {
    return (
      <div className="py-12 sm:py-16 transition-colors duration-300">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
          <div className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 text-center">
            <p className="text-base text-[var(--zippy-text)]/80">
              {isBn ? 'এই সেকশনটি সাময়িকভাবে বন্ধ আছে।' : 'This section is currently hidden.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/books')}
              className="zippy-btn-primary mt-4 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              {isBn ? 'গল্পের বই দেখুন' : 'Explore Books'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="py-12 sm:py-16 transition-colors duration-300">
        <div className="mx-auto max-w-2xl space-y-6 px-4 sm:px-6 lg:px-8">
          <section className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-8 sm:p-10 text-center shadow-[0_8px_0_0_rgba(51,17,3,0.06)]">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF3EB] dark:bg-slate-800 text-[var(--zippy-primary)]">
              <UserCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-[var(--zippy-text)]">
              {profileCfg.loggedOutTitle[language] || profileCfg.loggedOutTitle.en}
            </h1>
            <p className="mx-auto mt-2.5 max-w-[46ch] text-base leading-[1.6] text-[var(--zippy-text)]/75">
              {profileCfg.loggedOutBody[language] || profileCfg.loggedOutBody.en}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="zippy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-base font-semibold shadow-[0_3px_0_0_rgba(0,0,0,0.2)] transition-all cursor-pointer whitespace-nowrap"
              >
                <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.login}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/books')}
                className="zippy-btn-secondary inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 px-6 py-3 text-base font-medium hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? 'গল্পের বই দেখুন' : 'Explore Books'}</span>
              </button>
            </div>
          </section>
          <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
        </div>
      </div>
    );
  }

  const isGoogleAccount =
    user.authProvider === 'google' ||
    (!user.authProvider && user.email.toLowerCase() === 'maya.rahman@gmail.com');

  const validReadingEntries = readingProgress.filter((item) =>
    publishedBooks.some((b) => b.slug === item.bookSlug)
  );
  const allSelected =
    validReadingEntries.length > 0 &&
    validReadingEntries.every((item) => selectedSlugs.includes(item.bookSlug));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedSlugs([]);
    } else {
      setSelectedSlugs(validReadingEntries.map((item) => item.bookSlug));
    }
  };

  const toggleSelectOne = (bookSlug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(bookSlug) ? prev.filter((s) => s !== bookSlug) : [...prev, bookSlug]
    );
  };

  const handleRemoveSingle = (bookSlug: string) => {
    const removed = removeReadingItems([bookSlug]);
    setSelectedSlugs((prev) => prev.filter((s) => s !== bookSlug));
    if (removed.length > 0) {
      showToast(
        isBn ? 'বইটি পড়ার তালিকা থেকে সরানো হয়েছে।' : 'Removed book from reading history.',
        {
          label: isBn ? 'পূর্বাবস্থায় ফিরুন' : 'Undo',
          onClick: () => restoreReadingItems(removed),
        }
      );
    }
  };

  const handleBulkRemove = () => {
    if (selectedSlugs.length === 0) return;
    const removed = removeReadingItems(selectedSlugs);
    setSelectedSlugs([]);
    if (removed.length > 0) {
      showToast(
        isBn
          ? `${formatNum(removed.length, 'bn')}টি বই পড়ার তালিকা থেকে মুছে ফেলা হয়েছে।`
          : `Removed ${removed.length} ${removed.length === 1 ? 'book' : 'books'} from reading history.`,
        {
          label: isBn ? 'পূর্বাবস্থায় ফিরুন' : 'Undo',
          onClick: () => restoreReadingItems(removed),
        }
      );
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError(
        isBn
          ? 'দয়া করে JPG, PNG অথবা WebP ফরম্যাটের ছবি আপলোড করুন।'
          : 'Please upload a JPG, PNG, or WebP image file.'
      );
      return;
    }

    if (file.size > MAX_AVATAR_FILE_BYTES) {
      setAvatarError(
        isBn ? 'ছবির সাইজ ৫ এমবি-র কম হতে হবে।' : 'Image file must be smaller than 5 MB.'
      );
      return;
    }

    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      updateProfile({
        avatarUrl: dataUrl,
        toastMessage: isBn ? 'প্রোফাইল ছবি আপডেট করা হয়েছে।' : 'Profile photo updated.',
      });
    } catch {
      setAvatarError(
        isBn ? 'ছবি লোড করা যায়নি, আবার চেষ্টা করুন।' : 'Could not process image. Please try again.'
      );
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarError(null);
    updateProfile({
      avatarUrl: null,
      toastMessage: isBn ? 'প্রোফাইল ছবি সরানো হয়েছে।' : 'Profile photo removed.',
    });
  };

  const handleSavePersonalInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setPersonalInfoError(null);
    const trimmed = fullNameInput.trim();
    if (trimmed.length < 2) {
      setPersonalInfoError(
        isBn
          ? 'দয়া করে কমপক্ষে ২ অক্ষরের পুরো নাম লিখুন।'
          : 'Please enter a full name with at least 2 characters.'
      );
      return;
    }
    updateProfile({
      name: trimmed,
      toastMessage: isBn
        ? 'আপনার ব্যক্তিগত তথ্য সংরক্ষণ করা হয়েছে।'
        : 'Personal details saved.',
    });
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError(
        isBn
          ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'New password must be at least 6 characters.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        isBn
          ? 'নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।'
          : 'New password and confirmation do not match.'
      );
      return;
    }

    const result = updateUserPassword(currentPassword, newPassword);
    if (!result.ok) {
      setPasswordError(result.error || (isBn ? 'পাসওয়ার্ড আপডেট করা যায়নি।' : 'Update failed.'));
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPass(false);
    setShowNewPass(false);
    setShowConfirmPass(false);
  };

  const handleConfirmDeleteAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'DELETE') return;
    setDeleteModalOpen(false);
    setDeleteConfirmText('');
    deleteAccount();
    navigate('/');
  };

  return (
    <div className="py-8 sm:py-12 transition-colors duration-300">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* 1. Top Profile Header Card */}
        <section
          aria-labelledby="profile-header-heading"
          className="rounded-[32px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-20 w-20 shrink-0 rounded-full object-cover ring-4 ring-[#FFF3EB] dark:ring-slate-800 shadow-sm"
                />
              ) : (
                <div className="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#FF5D1E] text-3xl font-bold text-[#331103] ring-4 ring-[#FFF3EB] dark:ring-slate-800 shadow-sm">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--zippy-teal)]">
                  {profileCfg.myProfileEyebrow[language] || profileCfg.myProfileEyebrow.en}
                </p>
                <h1
                  id="profile-header-heading"
                  className="mt-0.5 text-2xl sm:text-3xl font-bold text-[#331103] dark:text-slate-50 break-words"
                >
                  {user.name}
                </h1>
                <p className="mt-1 text-base text-[#331103]/75 dark:text-slate-300 break-all">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                logoutUser();
                navigate('/');
              }}
              title={isBn ? 'অ্যাকাউন্ট থেকে লগআউট করুন' : 'Sign out of your account'}
              className="inline-flex items-center gap-2 self-start sm:self-center rounded-full border-2 border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-[#1E293B] px-5 py-2.5 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
            </button>
          </div>
        </section>

        {/* Clean Modular Profile Navigation Tabs (extensible for future Purchased Books / My Orders) */}
        <div
          role="tablist"
          aria-label={isBn ? 'প্রোফাইল সেকশনসমূহ' : 'Profile sections'}
          className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-1.5 shadow-xs"
        >
          {visibleTabs.map((tabDef) => {
            const isActive = activeTab === tabDef.id;
            return (
              <button
                key={tabDef.id}
                type="button"
                role="tab"
                id={tabDef.tabButtonId}
                aria-selected={isActive}
                aria-controls={tabDef.panelId}
                onClick={() => setActiveTab(tabDef.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[15px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF5D1E] ${
                  isActive
                    ? 'bg-[#FF5D1E] text-[#331103] shadow-xs'
                    : 'text-[#331103]/80 dark:text-slate-200 hover:bg-[#FAF7EE] dark:hover:bg-slate-800 hover:text-[#331103] dark:hover:text-white'
                }`}
              >
                {tabDef.id === 'reading' && (
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {tabDef.id === 'purchases' && (
                  <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {tabDef.id === 'settings' && (
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{tabDef.label[language]}</span>
                {tabDef.id === 'reading' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/65 text-[#331103]'
                        : 'bg-[#FAF7EE] dark:bg-slate-800 text-[#331103]/75 dark:text-slate-300'
                    }`}
                  >
                    {formatNum(validReadingEntries.length, language)}
                  </span>
                )}
                {tabDef.id === 'purchases' && (
                  <span className="rounded-full bg-[#FAF7EE] dark:bg-slate-800 px-2 py-0.5 text-xs font-bold tabular-nums text-[#331103]/75 dark:text-slate-300">
                    {formatNum(purchasedBookIds.length, language)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: My Reading + My Shelf Quick Summary */}
        {activeTab === 'reading' && (
          <div
            role="tabpanel"
            id="panel-my-reading"
            aria-labelledby="tab-my-reading"
            className="space-y-8"
          >
            <section aria-labelledby="profile-my-reading-heading">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="profile-my-reading-heading"
                    className="text-2xl sm:text-3xl font-bold text-[var(--zippy-text)]"
                  >
                    {profileCfg.myReadingTitle[language] || profileCfg.myReadingTitle.en}
                  </h2>
                  <p className="mt-1 text-base text-[var(--zippy-text)]/75">
                    {profileCfg.myReadingSubtitle[language] || profileCfg.myReadingSubtitle.en}
                  </p>
                </div>
              </div>

              {/* Selection & Bulk Removal Toolbar */}
              {validReadingEntries.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] px-4 py-3 shadow-xs">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-[15px] font-medium text-[#331103] dark:text-slate-100">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-5 w-5 rounded border-[#331103]/30 accent-[#FF5D1E] cursor-pointer"
                    />
                    <span>{isBn ? 'সব নির্বাচন করুন' : 'Select All'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleBulkRemove}
                    disabled={selectedSlugs.length === 0}
                    title={
                      isBn
                        ? 'নির্বাচিত বইগুলো পড়ার তালিকা থেকে মুছে ফেলুন'
                        : 'Remove selected books from reading history'
                    }
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
                      selectedSlugs.length > 0
                        ? 'bg-red-600 text-white hover:bg-red-700 cursor-pointer shadow-xs'
                        : 'border border-[#331103]/15 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800/70 text-[#331103]/45 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      {isBn
                        ? `মুছে ফেলুন (${formatNum(selectedSlugs.length, 'bn')})`
                        : `Remove Selected (${selectedSlugs.length})`}
                    </span>
                  </button>
                </div>
              )}

              {/* Unlimited Reading History Grid OR Friendly Empty State */}
              {validReadingEntries.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                  {validReadingEntries.map((item) => {
                    const book = publishedBooks.find((b) => b.slug === item.bookSlug);
                    if (!book) return null;

                    const isSelected = selectedSlugs.includes(book.slug);
                    const totalPages = Math.max(1, item.totalPages || book.pages.length || 1);
                    const currentPage = Math.max(1, Math.min(item.currentPage, totalPages));
                    const percent = Math.round((currentPage / totalPages) * 100);
                    const isFinished = currentPage >= totalPages;
                    const coverSrc = item.language === 'bn' ? book.covers.bn : book.covers.en;
                    const editionLangLabel = item.language === 'bn' ? 'বাংলা' : 'English';

                    return (
                      <article
                        key={book.slug}
                        className={`relative flex flex-col gap-3 rounded-[26px] border-2 p-4 sm:p-5 shadow-[0_6px_0_0_rgba(51,17,3,0.06)] transition-all ${
                          isSelected
                            ? 'border-[#FF5D1E] bg-[#FFF8F4] dark:border-[#FF8E5E] dark:bg-[#1C2742]'
                            : 'border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038]'
                        }`}
                      >
                        {/* Top Card Utility Bar: Left Selection Checkbox + Right Quick Remove Button */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-[#331103]/70 dark:text-slate-300">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectOne(book.slug)}
                              aria-label={
                                isBn
                                  ? `${book.title.bn} নির্বাচন করুন`
                                  : `Select ${book.title.en}`
                              }
                              className="h-4.5 w-4.5 rounded border-[#331103]/30 accent-[#FF5D1E] cursor-pointer"
                            />
                            <span>{isBn ? 'নির্বাচন' : 'Select'}</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleRemoveSingle(book.slug)}
                            title={
                              isBn ? 'তালিকা থেকে সরান' : 'Remove from reading history'
                            }
                            aria-label={
                              isBn
                                ? `${book.title.bn} পড়ার তালিকা থেকে সরান`
                                : `Remove ${book.title.en} from reading history`
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#331103]/60 dark:text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch gap-4 sm:gap-5">
                          <a
                            href={`/books/${book.slug}?lang=${item.language}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/books/${book.slug}?lang=${item.language}`);
                            }}
                            className="w-28 sm:w-32 shrink-0 self-center sm:self-stretch overflow-hidden rounded-2xl border border-[#331103]/10 dark:border-slate-700 bg-[#FAF7EE] dark:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                          >
                            <SafeImage
                              src={coverSrc}
                              alt={book.title[language]}
                              fallbackTitle={book.title[language]}
                              className="h-full w-full aspect-[3/4] object-cover"
                            />
                          </a>

                          <div className="flex flex-1 flex-col justify-between min-w-0">
                            <div>
                              {/* Language & Status Badges */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  lang={item.language}
                                  className="inline-flex items-center rounded-full border border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE] dark:bg-slate-800 px-3 py-0.5 text-xs font-semibold text-[#331103] dark:text-slate-200 whitespace-nowrap"
                                >
                                  {editionLangLabel}
                                </span>

                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold whitespace-nowrap ${
                                    isFinished
                                      ? 'bg-[#E6F4F3] text-[#0D6E66] dark:bg-teal-950/70 dark:text-teal-300'
                                      : 'bg-[#FFE4D8] text-[#A83408] dark:bg-[#2A1E1B] dark:text-[#FF8E5E]'
                                  }`}
                                >
                                  {isFinished ? (
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  )}
                                  <span>
                                    {isFinished
                                      ? isBn
                                        ? 'শেষ হয়েছে'
                                        : 'Finished'
                                      : isBn
                                        ? 'পড়ছি'
                                        : 'Reading'}
                                  </span>
                                </span>
                              </div>

                              {/* Full Book Title (never awkwardly truncated) */}
                              <h3 className="mt-2.5 text-lg sm:text-xl font-bold leading-snug text-[#331103] dark:text-slate-50">
                                <a
                                  href={`/books/${book.slug}?lang=${item.language}`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    navigate(`/books/${book.slug}?lang=${item.language}`);
                                  }}
                                  className="hover:text-[#FF5D1E] dark:hover:text-[#FF8E5E] transition-colors"
                                >
                                  {book.title[language]}
                                </a>
                              </h3>

                              {/* Visual Progress Bar */}
                              <div className="mt-3.5">
                                <div className="flex items-center justify-between gap-2 text-sm font-medium text-[#331103]/85 dark:text-slate-200 tabular-nums">
                                  <span>
                                    {isBn
                                      ? `পৃষ্ঠা ${formatNum(currentPage, 'bn')} / ${formatNum(totalPages, 'bn')}`
                                      : `Page ${currentPage} / ${totalPages}`}
                                  </span>
                                  <span>{formatNum(percent, language)}%</span>
                                </div>
                                <div
                                  role="progressbar"
                                  aria-valuenow={percent}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-label={`${book.title[language]} reading progress`}
                                  className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#FAF7EE] dark:bg-slate-800"
                                >
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isFinished ? 'bg-[#0D6E66]' : 'bg-[#FF5D1E]'
                                    }`}
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/books/${book.slug}/read?lang=${item.language}`
                                  )
                                }
                                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[15px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                                  isFinished
                                    ? 'bg-[#0D6E66] text-white shadow-[0_3px_0_0_#074843] hover:-translate-y-0.5 hover:bg-[#09544E] focus-visible:outline-[#0D6E66]'
                                    : 'bg-[#FF5D1E] text-[#331103] shadow-[0_3px_0_0_#A83408] hover:-translate-y-0.5 hover:bg-[#E54E12] focus-visible:outline-[#FF5D1E]'
                                }`}
                              >
                                {isFinished ? (
                                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                                )}
                                <span>
                                  {isFinished
                                    ? profileCfg.readAgainBtn[language] ||
                                      profileCfg.readAgainBtn.en
                                    : profileCfg.continueReadingBtn[language] ||
                                      profileCfg.continueReadingBtn.en}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-8 sm:p-10 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF3EB] dark:bg-slate-800 text-[#FF5D1E] dark:text-[#FF8E5E]">
                    <BookOpen className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#331103] dark:text-slate-50">
                    {isBn
                      ? 'আপনি এখনো কোনো বই পড়া শুরু করেননি'
                      : "You haven't started reading any books yet"}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-[48ch] text-base text-[#331103]/75 dark:text-slate-300">
                    {isBn
                      ? 'গল্পের বই খুলে কমপক্ষে ২য় পৃষ্ঠা পড়লেই আপনার পড়ার ইতিহাস এখানে যুক্ত হবে।'
                      : 'Open any storybook and read at least to Page 2 to see it tracked here.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/books')}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FF5D1E] px-6 py-2.5 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>{isBn ? 'গল্পের বই দেখুন' : 'Explore Books'}</span>
                  </button>
                </div>
              )}
            </section>

            {/* My Shelf Quick Summary Card */}
            <section
              aria-labelledby="profile-my-shelf-heading"
              className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-[0_8px_0_0_rgba(51,17,3,0.06)]"
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E6F4F3] dark:bg-teal-950/70 text-[#0D6E66] dark:text-teal-300">
                    <Bookmark className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2
                        id="profile-my-shelf-heading"
                        className="text-xl sm:text-2xl font-bold text-[#331103] dark:text-slate-50"
                      >
                        {isBn ? 'মাই শেলফ' : 'My Shelf'}
                      </h2>
                      <span className="text-base font-semibold text-[#0D6E66] dark:text-teal-300 tabular-nums">
                        {isBn
                          ? `${formatNum(shelf.length, 'bn')} / ${formatNum(getShelfCapacitySummary(shelf, purchasedBookIds).freeShelfLimit, 'bn')}টি বই সংরক্ষিত`
                          : `${shelf.length} / ${getShelfCapacitySummary(shelf, purchasedBookIds).freeShelfLimit} Books Saved`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-base leading-[1.6] text-[#331103]/75 dark:text-slate-300">
                      {shelf.length === 0
                        ? isBn
                          ? 'অফলাইনে পড়ার জন্য সর্বোচ্চ ১০টি প্রিয় গল্পের বই আপনার শেলফে সংরক্ষণ করে রাখতে পারবেন।'
                          : 'Your shelf is empty — save up to 10 books for offline reading.'
                        : isBn
                          ? 'আপনার সংরক্ষিত প্রিয় গল্পের বইগুলো শেলফে সাজানো আছে।'
                          : 'Your saved favorite storybooks are ready on your shelf.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleViewMyShelf}
                  className="inline-flex items-center justify-center gap-2 self-start sm:self-center rounded-full border-2 border-[#331103]/20 dark:border-slate-500 bg-[#FAF7EE] dark:bg-slate-800 px-6 py-2.5 text-[15px] font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] dark:hover:border-[#FF8E5E] dark:hover:text-[#FF8E5E] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {profileCfg.viewMyShelfBtn[language] || profileCfg.viewMyShelfBtn.en}
                  </span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* RESERVED FUTURE TAB SLOT: Purchased Books / My Orders */}
        {activeTab === 'purchases' && (
          <div
            role="tabpanel"
            id="panel-my-purchases"
            aria-labelledby="tab-my-purchases"
            className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-8 text-center"
          >
            <ShoppingBag className="mx-auto h-8 w-8 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-bold text-[#331103] dark:text-slate-50">
              {isBn ? 'কেনা বই ও অর্ডারসমূহ' : 'Purchased Books & Orders'}
            </h2>
            <p className="mt-1.5 text-base text-[#331103]/75 dark:text-slate-300">
              {isBn
                ? 'আপনার কেনা ই-বুক ও প্রিন্ট বইয়ের অর্ডার এখানে দেখা যাবে।'
                : 'Your purchased digital eBooks and print orders will appear here.'}
            </p>
          </div>
        )}

        {/* TAB 2: Account Settings (4 Clean, Well-Spaced Cards) */}
        {activeTab === 'settings' && (
          <div
            role="tabpanel"
            id="panel-account-settings"
            aria-labelledby="tab-account-settings"
            className="space-y-6"
          >
            {/* Card A: Profile Picture */}
            <section
              aria-labelledby="settings-avatar-heading"
              className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]"
            >
              <div className="flex items-center gap-2.5">
                <Camera className="h-5 w-5 text-[#FF5D1E] dark:text-[#FF8E5E]" aria-hidden="true" />
                <h2
                  id="settings-avatar-heading"
                  className="text-xl font-bold text-[#331103] dark:text-slate-50"
                >
                  {isBn ? 'প্রোফাইল ছবি' : 'Profile Picture'}
                </h2>
              </div>
              <p className="mt-1 text-sm text-[#331103]/75 dark:text-slate-300">
                {isBn
                  ? 'JPG, PNG অথবা WebP ফরম্যাটে আপনার প্রোফাইল ছবি আপলোড বা পরিবর্তন করুন।'
                  : 'Upload or update your profile photo in JPG, PNG, or WebP format.'}
              </p>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-5">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-24 w-24 shrink-0 rounded-full object-cover ring-4 ring-[#FFF3EB] dark:ring-slate-800 shadow-sm"
                  />
                ) : (
                  <div className="inline-flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[#FF5D1E] text-3xl font-bold text-[#331103] ring-4 ring-[#FFF3EB] dark:ring-slate-800 shadow-sm">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    aria-label={isBn ? 'প্রোফাইল ছবি নির্বাচন করুন' : 'Choose profile photo'}
                  />

                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    title={isBn ? 'ডিভাইস থেকে নতুন ছবি আপলোড করুন' : 'Upload a new photo from your device'}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF5D1E] px-5 py-2.5 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'নতুন ছবি আপলোড করুন' : 'Upload Photo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={!user.avatarUrl}
                    title={
                      isBn
                        ? 'বর্তমান প্রোফাইল ছবি সরিয়ে নামের প্রথম অক্ষর দেখান'
                        : 'Remove photo and revert to initial avatar'
                    }
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-5 py-2.5 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-red-500 hover:text-red-600 dark:hover:border-red-400 dark:hover:text-red-300 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'ছবি সরান' : 'Remove Photo'}</span>
                  </button>
                </div>
              </div>

              {avatarError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-200"
                >
                  {avatarError}
                </p>
              )}
            </section>

            {/* Card B: Personal Info & Language */}
            <section
              aria-labelledby="settings-personal-heading"
              className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="h-5 w-5 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
                <h2
                  id="settings-personal-heading"
                  className="text-xl font-bold text-[#331103] dark:text-slate-50"
                >
                  {isBn ? 'ব্যক্তিগত তথ্য' : 'Personal Info'}
                </h2>
              </div>

              <form onSubmit={handleSavePersonalInfo} className="mt-5 max-w-xl space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="profile-full-name"
                    className="block text-sm font-semibold text-[#331103] dark:text-slate-200"
                  >
                    {isBn ? 'পুরো নাম' : 'Full Name'}
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder={isBn ? 'আপনার পুরো নাম লিখুন' : 'Enter your full name'}
                    className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-2.5 text-base font-medium text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email-readonly"
                    className="block text-sm font-semibold text-[#331103] dark:text-slate-200"
                  >
                    {isBn ? 'ইমেইল ঠিকানা (অপরিবর্তনযোগ্য)' : 'Email Address (Read-only)'}
                  </label>
                  <input
                    id="profile-email-readonly"
                    type="email"
                    value={user.email}
                    readOnly
                    disabled
                    className="mt-1.5 w-full rounded-2xl border-2 border-[#331103]/10 dark:border-slate-700 bg-[#F3EFE4] dark:bg-slate-800/60 px-4 py-2.5 text-base text-[#331103]/65 dark:text-slate-400 cursor-not-allowed"
                  />
                </div>

                {personalInfoError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-200"
                  >
                    {personalInfoError}
                  </p>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF5D1E] px-6 py-2.5 text-[15px] font-semibold text-[#331103] shadow-[0_3px_0_0_#A83408] hover:bg-[#E54E12] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Card C: Change Password (with Smart Google OAuth Notice) */}
            <section
              aria-labelledby="settings-password-heading"
              className="rounded-[28px] border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#162038] p-6 sm:p-8 shadow-[0_6px_0_0_rgba(51,17,3,0.05)]"
            >
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#FF5D1E] dark:text-[#FF8E5E]" aria-hidden="true" />
                <h2
                  id="settings-password-heading"
                  className="text-xl font-bold text-[#331103] dark:text-slate-50"
                >
                  {isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
                </h2>
              </div>

              {isGoogleAccount ? (
                <div className="mt-4 flex items-start gap-3.5 rounded-2xl border border-[#0D6E66]/25 dark:border-teal-500/35 bg-[#F2FAF9] dark:bg-slate-800/70 p-4 sm:p-5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0D6E66] dark:text-teal-300"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-base font-bold text-[#331103] dark:text-slate-100">
                      {isBn
                        ? 'আপনি Google অ্যাকাউন্ট দিয়ে লগইন করেছেন'
                        : 'Signed in with Google'}
                    </p>
                    <p className="mt-1 text-sm leading-[1.6] text-[#331103]/75 dark:text-slate-300">
                      {isBn
                        ? 'আপনার অ্যাকাউন্টের পাসওয়ার্ড সরাসরি Google নিরাপত্তা সেটিংস থেকে পরিচালিত হয়।'
                        : 'Your account password and sign-in security are managed directly through your Google Account.'}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handlePasswordUpdate} className="mt-5 max-w-xl space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="current-password"
                      className="block text-sm font-semibold text-[#331103] dark:text-slate-200"
                    >
                      {isBn ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <input
                        id="current-password"
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder={isBn ? 'বর্তমান পাসওয়ার্ড দিন' : 'Enter current password'}
                        className="w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 py-2.5 pl-4 pr-11 text-base text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass((p) => !p)}
                        aria-label={
                          showCurrentPass
                            ? isBn
                              ? 'পাসওয়ার্ড লুকান'
                              : 'Hide password'
                            : isBn
                              ? 'পাসওয়ার্ড দেখুন'
                              : 'Show password'
                        }
                        title={
                          showCurrentPass
                            ? isBn
                              ? 'পাসওয়ার্ড লুকান'
                              : 'Hide password'
                            : isBn
                              ? 'পাসওয়ার্ড দেখুন'
                              : 'Show password'
                        }
                        className="absolute right-2.5 rounded-lg p-1.5 text-[#331103]/60 dark:text-slate-300 hover:text-[#331103] dark:hover:text-white cursor-pointer"
                      >
                        {showCurrentPass ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-sm font-semibold text-[#331103] dark:text-slate-200"
                    >
                      {isBn ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <input
                        id="new-password"
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={isBn ? 'কমপক্ষে ৬ অক্ষর' : 'At least 6 characters'}
                        className="w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 py-2.5 pl-4 pr-11 text-base text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass((p) => !p)}
                        aria-label={
                          showNewPass
                            ? isBn
                              ? 'নতুন পাসওয়ার্ড লুকান'
                              : 'Hide new password'
                            : isBn
                              ? 'নতুন পাসওয়ার্ড দেখুন'
                              : 'Show new password'
                        }
                        title={
                          showNewPass
                            ? isBn
                              ? 'নতুন পাসওয়ার্ড লুকান'
                              : 'Hide new password'
                            : isBn
                              ? 'নতুন পাসওয়ার্ড দেখুন'
                              : 'Show new password'
                        }
                        className="absolute right-2.5 rounded-lg p-1.5 text-[#331103]/60 dark:text-slate-300 hover:text-[#331103] dark:hover:text-white cursor-pointer"
                      >
                        {showNewPass ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-sm font-semibold text-[#331103] dark:text-slate-200"
                    >
                      {isBn ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <input
                        id="confirm-new-password"
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={
                          isBn ? 'নতুন পাসওয়ার্ড আবার লিখুন' : 'Re-enter new password'
                        }
                        className="w-full rounded-2xl border-2 border-[#331103]/15 dark:border-slate-600 bg-[#FAF7EE]/60 dark:bg-slate-900 py-2.5 pl-4 pr-11 text-base text-[#331103] dark:text-slate-100 focus:border-[#FF5D1E] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass((p) => !p)}
                        aria-label={
                          showConfirmPass
                            ? isBn
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড লুকান'
                              : 'Hide confirm password'
                            : isBn
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড দেখুন'
                              : 'Show confirm password'
                        }
                        title={
                          showConfirmPass
                            ? isBn
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড লুকান'
                              : 'Hide confirm password'
                            : isBn
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড দেখুন'
                              : 'Show confirm password'
                        }
                        className="absolute right-2.5 rounded-lg p-1.5 text-[#331103]/60 dark:text-slate-300 hover:text-[#331103] dark:hover:text-white cursor-pointer"
                      >
                        {showConfirmPass ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {passwordError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-200"
                    >
                      {passwordError}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-6 py-2.5 text-[15px] font-semibold text-white dark:text-[#331103] hover:bg-[#4A1C08] dark:hover:bg-[#E54E12] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5D1E]"
                    >
                      <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isBn ? 'পাসওয়ার্ড আপডেট করুন' : 'Update Password'}</span>
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Card D: Danger Zone — Delete Account */}
            <section
              aria-labelledby="settings-danger-heading"
              className="rounded-[28px] border-2 border-red-300 dark:border-red-800/70 bg-red-50/50 dark:bg-red-950/20 p-6 sm:p-8"
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2.5 text-red-700 dark:text-red-300">
                    <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 id="settings-danger-heading" className="text-xl font-bold">
                      {isBn ? 'অ্যাকাউন্ট মুছে ফেলুন' : 'Delete Account'}
                    </h2>
                  </div>
                  <p className="mt-2 text-sm sm:text-base leading-[1.6] text-red-900/80 dark:text-red-200/85">
                    {isBn
                      ? 'সতর্কতা: আপনার অ্যাকাউন্ট মুছে ফেললে আপনার পড়ার ইতিহাস, প্রোফাইলের তথ্য এবং অফলাইনে সংরক্ষিত শেলফের সব বই স্থায়ীভাবে মুছে যাবে। এই কাজটি আর ফিরিয়ে আনা যাবে না।'
                      : 'Warning: Deleting your account will permanently erase your reading history, profile data, and all saved offline shelf items. This action cannot be undone.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmText('');
                    setDeleteModalOpen(true);
                  }}
                  title={
                    isBn ? 'স্থায়ীভাবে অ্যাকাউন্ট মুছে ফেলুন' : 'Permanently delete your account'
                  }
                  className="inline-flex items-center gap-2 self-start sm:self-center rounded-full border-2 border-red-600 bg-red-600 px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-red-700 hover:border-red-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isBn ? 'অ্যাকাউন্ট ডিলিট করুন' : 'Delete Account'}</span>
                </button>
              </div>
            </section>
          </div>
        )}

        <CustomContentBlocks blocks={shelfProfileCfg.customBlocks} />
      </div>

      {/* Delete Account Confirmation Modal (Requires typing "DELETE") */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={() => {
            setDeleteModalOpen(false);
            setDeleteConfirmText('');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-[28px] border-2 border-red-200 dark:border-red-800/80 bg-white dark:bg-[#162038] p-6 sm:p-7 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                setDeleteModalOpen(false);
                setDeleteConfirmText('');
              }}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#331103]/70 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>

            <h2
              id="delete-account-modal-heading"
              className="mt-4 text-xl sm:text-2xl font-bold text-[#331103] dark:text-slate-50"
            >
              {isBn ? 'অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলবেন?' : 'Permanently delete account?'}
            </h2>
            <p className="mt-2 text-sm sm:text-base leading-[1.6] text-[#331103]/80 dark:text-slate-300">
              {isBn
                ? 'এতে আপনার পড়ার ইতিহাস, প্রোফাইল তথ্য এবং মাই শেলফের সব বই স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে নিচে ইংরেজিতে "DELETE" লিখুন।'
                : 'This will permanently erase your reading history, profile data, and My Shelf books. Type "DELETE" below to confirm.'}
            </p>

            <form onSubmit={handleConfirmDeleteAccount} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="delete-confirm-input"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#331103]/70 dark:text-slate-300"
                >
                  {isBn ? 'নিশ্চিত করতে DELETE লিখুন' : 'Type DELETE to confirm'}
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="mt-1.5 w-full rounded-2xl border-2 border-red-300 dark:border-red-800 bg-[#FAF7EE]/60 dark:bg-slate-900 px-4 py-2.5 font-mono text-base font-semibold text-[#331103] dark:text-slate-100 focus:border-red-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteModalOpen(false);
                    setDeleteConfirmText('');
                  }}
                  className="rounded-full border-2 border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-5 py-2 text-[15px] font-medium text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] cursor-pointer whitespace-nowrap"
                >
                  {isBn ? 'বাতিল করুন' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={deleteConfirmText.trim() !== 'DELETE'}
                  className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-[15px] font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? 'অ্যাকাউন্ট ডিলিট করুন' : 'Delete Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
