import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_READING_PROGRESS } from '../data/mockData';
import { UI_COPY } from '../data/translations';
import { AdminRole, AdminTeamMember } from '../modules/admin/rbac';
import { Language, ReadingProgressItem, ShelfItem, UserProfile } from '../types/book';
import {
  canAddToFreeShelf,
  hasPurchasedBook,
} from '../modules/shelf';
import { useContent } from './ContentContext';
import { apiUrl } from '../utils/api';
import {
  CachedBookRecord,
  MAX_SHELF_BOOKS,
  cacheBookPackToDevice,
  clearAllOfflineBookPacks,
  getAllCachedBookRecords,
  getShelfPairKey,
  idbGetKV,
  idbSetKV,
  removeBookPackFromDevice,
} from '../utils/offlineStorage';

function normalizeUserProfile(raw: UserProfile | null): UserProfile | null {
  if (!raw) return null;
  return {
    ...raw,
    phone: raw.phone ?? null,
    shippingAddresses: Array.isArray(raw.shippingAddresses) ? raw.shippingAddresses : [],
    purchasedBookIds: Array.isArray(raw.purchasedBookIds) ? raw.purchasedBookIds : [],
  };
}

export type AuthModalTab = 'login' | 'signup';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  bedtimeMode: boolean;
  setBedtimeMode: (val: boolean) => void;
  toggleBedtimeMode: () => void;
  t: (typeof UI_COPY)['en'] | (typeof UI_COPY)['bn'];
  user: UserProfile | null;
  isAuthenticated: boolean;
  adminToken: string | null;
  adminRoles: AdminRole[];
  adminMemberName: string | null;
  isAuthorizedAdmin: boolean;
  adminSessionLoading: boolean;
  refreshAdminSession: (emailOverride?: string) => Promise<boolean>;
  clearAdminSession: () => void;
  authModalOpen: boolean;
  authModalTab: AuthModalTab;
  authModalNotice: string | null;
  openAuthModal: (tab?: AuthModalTab, notice?: string) => void;
  closeAuthModal: () => void;
  loginUser: (
    email: string,
    name?: string,
    provider?: 'email' | 'google',
    password?: string
  ) => void;
  signupUser: (name: string, email: string, password?: string) => void;
  logoutUser: () => void;
  updateProfile: (updates: {
    name?: string;
    avatarUrl?: string | null;
    language?: Language;
    toastMessage?: string;
  }) => void;
  updateUserPassword: (
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  deleteAccount: () => void;
  readingProgress: ReadingProgressItem[];
  shelf: ShelfItem[];
  purchasedBookIds: string[];
  isBookPurchased: (bookIdOrSlug: string) => boolean;
  startReading: (bookSlug: string, lang: Language, pageNumber?: number) => void;
  updateReadingPage: (bookSlug: string, lang: Language, pageNumber: number) => void;
  removeReadingItems: (bookSlugs: string[]) => ReadingProgressItem[];
  restoreReadingItems: (items: ReadingProgressItem[]) => void;
  addToShelf: (bookSlug: string, lang: Language) => void;
  removeFromShelf: (bookSlug: string, lang: Language) => Promise<void>;
  toggleShelfBook: (bookSlug: string, lang: Language) => void;
  isOnShelf: (bookSlug: string, lang?: Language) => boolean;
  shelfLimitModalOpen: boolean;
  closeShelfLimitModal: () => void;
  isOnline: boolean;
  lastOnlineVerifiedAt: string;
  cachedBookRecords: Record<string, CachedBookRecord>;
  cachingProgressByKey: Record<string, number>;
  saveBookToDevice: (bookSlug: string, lang: Language) => Promise<void>;
  isBookCachedOffline: (bookSlug: string, lang: Language) => boolean;
  toastMessage: string | null;
  toastAction: ToastAction | null;
  showToast: (message: string, action?: ToastAction) => void;
  dismissToast: () => void;
}

const STORAGE_USER_KEY = 'zippy_reader_user_v1';
const STORAGE_PROGRESS_KEY = 'zippy_reader_progress_v1';
const STORAGE_SHELF_KEY = 'zippy_reader_shelf_v1';
const STORAGE_PASS_KEY = 'zippy_reader_pass_v1';
const STORAGE_LAST_VERIFIED_KEY = 'zippy_reader_last_verified_v1';

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { publishedBooks } = useContent();
  const [language, setLanguageState] = useState<Language>('en');
  const [bedtimeMode, setBedtimeModeState] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_USER_KEY);
      return saved ? normalizeUserProfile(JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  // Admin session stored strictly in React state memory (never in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminRoles, setAdminRoles] = useState<AdminRole[]>([]);
  const [adminMemberName, setAdminMemberName] = useState<string | null>(null);
  const [adminSessionLoading, setAdminSessionLoading] = useState<boolean>(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('login');
  const [authModalNotice, setAuthModalNotice] = useState<string | null>(null);
  const [readingProgress, setReadingProgress] = useState<ReadingProgressItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      return saved ? (JSON.parse(saved) as ReadingProgressItem[]) : INITIAL_READING_PROGRESS;
    } catch {
      return INITIAL_READING_PROGRESS;
    }
  });
  const [shelf, setShelf] = useState<ShelfItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_SHELF_KEY);
      return saved ? (JSON.parse(saved) as ShelfItem[]) : [];
    } catch {
      return [];
    }
  });
  const [shelfLimitModalOpen, setShelfLimitModalOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastOnlineVerifiedAt, setLastOnlineVerifiedAt] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_LAST_VERIFIED_KEY);
      if (saved) return saved;
    } catch {
      // Ignore storage error
    }
    return new Date().toISOString();
  });
  const [cachedBookRecords, setCachedBookRecords] = useState<Record<string, CachedBookRecord>>({});
  const [cachingProgressByKey, setCachingProgressByKey] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    document.documentElement.setAttribute('data-lang', language);
  }, [language]);

  useEffect(() => {
    if (bedtimeMode) {
      document.documentElement.classList.add('bedtime');
    } else {
      document.documentElement.classList.remove('bedtime');
    }
  }, [bedtimeMode]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(readingProgress));
    } catch {
      // Ignore storage failures
    }
    void idbSetKV(STORAGE_PROGRESS_KEY, readingProgress);
  }, [readingProgress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SHELF_KEY, JSON.stringify(shelf));
    } catch {
      // Ignore storage failures
    }
    void idbSetKV(STORAGE_SHELF_KEY, shelf);
  }, [shelf]);

  // Hydrate offline cached books & IndexedDB fallback state + 30-day online verification
  useEffect(() => {
    let active = true;

    const hydrateOffline = async () => {
      const records = await getAllCachedBookRecords();
      if (!active) return;
      const map: Record<string, CachedBookRecord> = {};
      for (const rec of records) {
        map[rec.key] = rec;
      }
      setCachedBookRecords(map);

      if (shelf.length === 0) {
        const idbShelf = await idbGetKV<ShelfItem[]>(STORAGE_SHELF_KEY);
        if (active && Array.isArray(idbShelf) && idbShelf.length > 0) {
          setShelf(idbShelf);
        }
      }
    };

    void hydrateOffline();

    const markVerifiedOnline = () => {
      const nowIso = new Date().toISOString();
      setLastOnlineVerifiedAt(nowIso);
      try {
        window.localStorage.setItem(STORAGE_LAST_VERIFIED_KEY, nowIso);
      } catch {
        // Ignore storage errors
      }
      void idbSetKV(STORAGE_LAST_VERIFIED_KEY, nowIso);
    };

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      markVerifiedOnline();
    }

    const handleOnline = () => {
      setIsOnline(true);
      markVerifiedOnline();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const showToast = (message: string, action?: ToastAction) => {
    setToastMessage(message);
    setToastAction(action ?? null);
  };

  const dismissToast = () => {
    setToastMessage(null);
    setToastAction(null);
  };

  const clearAdminSession = useCallback(() => {
    setAdminToken(null);
    setAdminRoles([]);
    setAdminMemberName(null);
  }, []);

  const refreshAdminSession = useCallback(
    async (emailOverride?: string): Promise<boolean> => {
      const targetEmail = (emailOverride ?? user?.email ?? '').trim().toLowerCase();
      if (!targetEmail) {
        clearAdminSession();
        return false;
      }
      setAdminSessionLoading(true);
      try {
        const res = await fetch(apiUrl('/api/admin/session'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: targetEmail }),
        });
        if (!res.ok) {
          clearAdminSession();
          return false;
        }
        const data = (await res.json()) as {
          authorized?: boolean;
          token?: string;
          member?: AdminTeamMember;
        };
        if (data.authorized && data.token && data.member && Array.isArray(data.member.roles)) {
          setAdminToken(data.token);
          setAdminRoles(data.member.roles);
          setAdminMemberName(data.member.name);
          return true;
        }
        clearAdminSession();
        return false;
      } catch {
        clearAdminSession();
        return false;
      } finally {
        setAdminSessionLoading(false);
      }
    },
    [user?.email, clearAdminSession]
  );

  // Automatic Admin Role Detection whenever signed-in user changes or hydrates
  useEffect(() => {
    if (user?.email) {
      void refreshAdminSession(user.email);
    } else {
      clearAdminSession();
    }
  }, [user?.email, refreshAdminSession, clearAdminSession]);

  const persistUser = (nextUser: UserProfile | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        window.localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
      } else {
        window.localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
    void idbSetKV(STORAGE_USER_KEY, nextUser);
  };

  const setLanguage = (lang: Language) => setLanguageState(lang);
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'bn' : 'en'));
  const setBedtimeMode = (val: boolean) => setBedtimeModeState(val);
  const toggleBedtimeMode = () => setBedtimeModeState((prev) => !prev);

  const openAuthModal = (tab: AuthModalTab = 'login', notice?: string) => {
    setAuthModalTab(tab);
    setAuthModalNotice(notice ?? null);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setAuthModalNotice(null);
  };

  const closeShelfLimitModal = () => {
    setShelfLimitModalOpen(false);
  };

  const loginUser = (
    email: string,
    name?: string,
    provider: 'email' | 'google' = 'email',
    password?: string
  ) => {
    const derivedName = name?.trim() || email.split('@')[0] || 'Zippy Reader';
    const nextUser: UserProfile = {
      id: `reader-${Date.now()}`,
      name: derivedName,
      email: email.trim(),
      authProvider: provider,
      phone: null,
      shippingAddresses: [],
      purchasedBookIds: [],
    };
    persistUser(nextUser);
    if (provider === 'email' && password) {
      try {
        window.localStorage.setItem(STORAGE_PASS_KEY, password);
      } catch {
        // Ignore storage failures
      }
    }
    setAuthModalOpen(false);
    setAuthModalNotice(null);
    showToast(`${UI_COPY[language].auth.welcomeToast} ${nextUser.name}!`);
  };

  const signupUser = (name: string, email: string, password?: string) => {
    const nextUser: UserProfile = {
      id: `reader-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      authProvider: 'email',
      phone: null,
      shippingAddresses: [],
      purchasedBookIds: [],
    };
    persistUser(nextUser);
    if (password) {
      try {
        window.localStorage.setItem(STORAGE_PASS_KEY, password);
      } catch {
        // Ignore storage failures
      }
    }
    setAuthModalOpen(false);
    setAuthModalNotice(null);
    showToast(`${UI_COPY[language].auth.welcomeToast} ${nextUser.name}!`);
  };

  const logoutUser = () => {
    persistUser(null);
    clearAdminSession();
  };

  const updateProfile = (updates: {
    name?: string;
    avatarUrl?: string | null;
    language?: Language;
    toastMessage?: string;
  }) => {
    if (!user) return;
    const nextUser: UserProfile = {
      ...user,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.avatarUrl === null
        ? { avatarUrl: undefined }
        : updates.avatarUrl !== undefined
          ? { avatarUrl: updates.avatarUrl }
          : {}),
    };
    persistUser(nextUser);
    if (updates.language) {
      setLanguageState(updates.language);
    }
    if (updates.toastMessage) {
      showToast(updates.toastMessage);
    }
  };

  const updateUserPassword = (
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; error?: string } => {
    const isBn = language === 'bn';
    let savedPass: string | null = null;
    try {
      savedPass = window.localStorage.getItem(STORAGE_PASS_KEY);
    } catch {
      savedPass = null;
    }

    if (!currentPassword || currentPassword.length < 6) {
      return {
        ok: false,
        error: isBn
          ? 'বর্তমান পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'Current password must be at least 6 characters.',
      };
    }

    if (savedPass && currentPassword !== savedPass) {
      return {
        ok: false,
        error: isBn ? 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' : 'Current password is incorrect.',
      };
    }

    if (newPassword.length < 6) {
      return {
        ok: false,
        error: isBn
          ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'New password must be at least 6 characters.',
      };
    }

    try {
      window.localStorage.setItem(STORAGE_PASS_KEY, newPassword);
    } catch {
      // Ignore storage failures
    }

    showToast(
      isBn ? 'আপনার পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।' : 'Your password has been updated successfully.'
    );
    return { ok: true };
  };

  const deleteAccount = () => {
    persistUser(null);
    clearAdminSession();
    setReadingProgress([]);
    setShelf([]);
    setCachedBookRecords({});
    void clearAllOfflineBookPacks();
    try {
      window.localStorage.removeItem(STORAGE_PASS_KEY);
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify([]));
      window.localStorage.setItem(STORAGE_SHELF_KEY, JSON.stringify([]));
    } catch {
      // Ignore storage failures
    }
    showToast(
      language === 'bn'
        ? 'আপনার অ্যাকাউন্ট এবং সব তথ্য স্থায়ীভাবে মুছে ফেলা হয়েছে।'
        : 'Your account and all saved data have been permanently deleted.'
    );
  };

  // Rule: a book enters reading history once the user reaches at least Page 2
  const updateReadingPage = (bookSlug: string, editionLang: Language, pageNumber: number) => {
    const book = publishedBooks.find((b) => b.slug === bookSlug);
    if (!book) return;

    setReadingProgress((prev) => {
      const existingIndex = prev.findIndex((item) => item.bookSlug === bookSlug);
      if (existingIndex === -1 && pageNumber < 2) {
        return prev;
      }

      const updatedItem: ReadingProgressItem = {
        bookSlug,
        language: editionLang,
        currentPage: Math.max(1, Math.min(pageNumber, book.pages.length)),
        totalPages: book.pages.length,
        lastReadAt: {
          en: 'Just now',
          bn: 'এইমাত্র পড়া হয়েছে',
        },
      };
      if (existingIndex >= 0) {
        const next = [...prev];
        next.splice(existingIndex, 1);
        return [updatedItem, ...next];
      }
      return [updatedItem, ...prev];
    });
  };

  const removeReadingItems = (bookSlugs: string[]): ReadingProgressItem[] => {
    if (bookSlugs.length === 0) return [];
    const slugSet = new Set(bookSlugs);
    const removed = readingProgress.filter((item) => slugSet.has(item.bookSlug));
    if (removed.length === 0) return [];
    setReadingProgress((prev) => prev.filter((item) => !slugSet.has(item.bookSlug)));
    return removed;
  };

  const restoreReadingItems = (itemsToRestore: ReadingProgressItem[]) => {
    if (itemsToRestore.length === 0) return;
    setReadingProgress((prev) => {
      const existingSlugs = new Set(prev.map((item) => item.bookSlug));
      const uniqueRestored = itemsToRestore.filter((item) => !existingSlugs.has(item.bookSlug));
      return [...uniqueRestored, ...prev];
    });
  };

  const startReading = (bookSlug: string, editionLang: Language, pageNumber?: number) => {
    const book = publishedBooks.find((b) => b.slug === bookSlug);
    if (!book) return;

    const existing = readingProgress.find((item) => item.bookSlug === bookSlug);
    const targetPage = pageNumber ?? existing?.currentPage ?? 1;
    updateReadingPage(bookSlug, editionLang, targetPage);

    const editionLabel = editionLang === 'bn' ? 'বাংলা' : 'English';
    const prefix = UI_COPY[language].modal.readerStartedToast;
    showToast(`${prefix} ${book.title[language]} (${editionLabel})`);
  };

  const purchasedBookIds = user?.purchasedBookIds ?? [];

  const isBookPurchased = (bookIdOrSlug: string) => hasPurchasedBook(user, bookIdOrSlug);

  // Book-Language Pair Storage + 10-Book Free My Shelf Limit (kept strictly separate from purchased books)
  const addToShelf = (bookSlug: string, editionLang: Language) => {
    if (!user) {
      openAuthModal('login', UI_COPY[language].bookDetail.shelfAuthNotice);
      return;
    }

    const book = publishedBooks.find((b) => b.slug === bookSlug);
    if (!book) return;

    const shelfCheck = canAddToFreeShelf(shelf, bookSlug, editionLang);
    if (!shelfCheck.allowed) {
      if (shelfCheck.reason === 'limit_reached') {
        setShelfLimitModalOpen(true);
      }
      return;
    }

    setShelf((prev) => {
      if (prev.some((item) => item.bookSlug === bookSlug && item.language === editionLang)) {
        return prev;
      }
      return [
        {
          bookSlug,
          language: editionLang,
          addedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });

    const editionLabel = editionLang === 'bn' ? 'বাংলা' : 'English';
    const prefix = UI_COPY[language].modal.shelfSavedToast;
    showToast(`${prefix} ${book.title[editionLang]} (${editionLabel})`);
  };

  const removeFromShelf = async (bookSlug: string, editionLang: Language) => {
    const book = publishedBooks.find((b) => b.slug === bookSlug);
    setShelf((prev) =>
      prev.filter((item) => !(item.bookSlug === bookSlug && item.language === editionLang))
    );

    const pairKey = getShelfPairKey(bookSlug, editionLang);
    setCachedBookRecords((prev) => {
      if (!prev[pairKey]) return prev;
      const next = { ...prev };
      delete next[pairKey];
      return next;
    });

    await removeBookPackFromDevice(bookSlug, editionLang);

    if (book) {
      const editionLabel = editionLang === 'bn' ? 'বাংলা' : 'English';
      showToast(
        language === 'bn'
          ? `মাই শেলফ ও ডিভাইস থেকে সরানো হয়েছে: ${book.title.bn} (${editionLabel})`
          : `Removed from My Shelf & device cache: ${book.title.en} (${editionLabel})`
      );
    }
  };

  const toggleShelfBook = (bookSlug: string, editionLang: Language) => {
    if (!user) {
      openAuthModal('login', UI_COPY[language].bookDetail.shelfAuthNotice);
      return;
    }

    const book = publishedBooks.find((b) => b.slug === bookSlug);
    if (!book) return;

    const exists = shelf.some(
      (item) => item.bookSlug === bookSlug && item.language === editionLang
    );
    if (exists) {
      void removeFromShelf(bookSlug, editionLang);
    } else {
      addToShelf(bookSlug, editionLang);
    }
  };

  const isOnShelf = (bookSlug: string, editionLang?: Language) => {
    if (editionLang) {
      return shelf.some((item) => item.bookSlug === bookSlug && item.language === editionLang);
    }
    return shelf.some((item) => item.bookSlug === bookSlug);
  };

  const saveBookToDevice = async (bookSlug: string, editionLang: Language) => {
    const book = publishedBooks.find((b) => b.slug === bookSlug);
    if (!book) return;
    const key = getShelfPairKey(bookSlug, editionLang);
    if (cachingProgressByKey[key] !== undefined) return;

    setCachingProgressByKey((prev) => ({ ...prev, [key]: 5 }));
    try {
      const record = await cacheBookPackToDevice(book, editionLang, (pct) => {
        setCachingProgressByKey((prev) => ({ ...prev, [key]: pct }));
      });

      setCachedBookRecords((prev) => ({ ...prev, [key]: record }));
      setShelf((prev) =>
        prev.map((item) =>
          item.bookSlug === bookSlug && item.language === editionLang
            ? { ...item, cachedOffline: true, lastVerifiedAt: record.lastVerifiedAt }
            : item
        )
      );

      const editionLabel = editionLang === 'bn' ? 'বাংলা' : 'English';
      showToast(
        language === 'bn'
          ? `অফলাইনে পড়ার জন্য সংরক্ষিত: ${book.title.bn} (${editionLabel})`
          : `Saved to device for offline reading: ${book.title.en} (${editionLabel})`
      );
    } finally {
      setCachingProgressByKey((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const isBookCachedOffline = (bookSlug: string, editionLang: Language) => {
    const key = getShelfPairKey(bookSlug, editionLang);
    return Boolean(cachedBookRecords[key]);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        bedtimeMode,
        setBedtimeMode,
        toggleBedtimeMode,
        t: UI_COPY[language],
        user,
        isAuthenticated: Boolean(user),
        adminToken,
        adminRoles,
        adminMemberName,
        isAuthorizedAdmin: Boolean(adminToken && adminRoles.length > 0),
        adminSessionLoading,
        refreshAdminSession,
        clearAdminSession,
        authModalOpen,
        authModalTab,
        authModalNotice,
        openAuthModal,
        closeAuthModal,
        loginUser,
        signupUser,
        logoutUser,
        updateProfile,
        updateUserPassword,
        deleteAccount,
        readingProgress,
        shelf,
        purchasedBookIds,
        isBookPurchased,
        startReading,
        updateReadingPage,
        removeReadingItems,
        restoreReadingItems,
        addToShelf,
        removeFromShelf,
        toggleShelfBook,
        isOnShelf,
        shelfLimitModalOpen,
        closeShelfLimitModal,
        isOnline,
        lastOnlineVerifiedAt,
        cachedBookRecords,
        cachingProgressByKey,
        saveBookToDevice,
        isBookCachedOffline,
        toastMessage,
        toastAction,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
