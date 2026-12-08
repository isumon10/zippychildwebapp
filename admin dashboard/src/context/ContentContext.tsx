import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Book, Series, Article, UserRecord, ReviewItem } from '../types/book';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../types/siteConfig';
import {
  loadPublishedSiteConfig,
  savePublishedSiteConfig,
  loadDraftSiteConfig,
  saveDraftSiteConfig,
  loadBooks,
  saveBooks,
  loadSeries,
  saveSeries,
  loadArticles,
  saveArticles,
  loadUsers,
  saveUsers,
  loadReviewQueue,
  saveReviewQueue,
  loadTeamMembers,
  saveTeamMembers,
  mergeSiteConfig,
  FullAdminExportBundle,
  STORAGE_KEYS,
} from '../modules/admin/api';
import {
  fetchAdminCmsSiteConfig,
  fetchPublishedCms,
  saveCmsSiteConfig,
} from '../modules/admin/cmsApi';
import { AdminTeamMember, AdminRole } from '../modules/admin/rbac';
import {
  AnalyticsEvent,
  AnalyticsSummary,
  loadAnalyticsEvents,
  recordAnalyticsEvent,
  clearAnalyticsEvents,
  computeAnalyticsSummary,
} from '../modules/analytics/analyticsService';
import { useLanguage } from './LanguageContext';
import { useAuth } from './AuthContext';
import { applySiteThemeAndHead } from '../utils/siteTheme';

interface ContentContextValue {
  // SiteConfig CMS state
  publishedConfig: SiteConfig;
  draftConfig: SiteConfig;
  hasUnpublishedChanges: boolean;
  cmsSyncing: boolean;
  cmsSyncError: string | null;
  clearCmsSyncError: () => void;
  updateDraftConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  saveDraftChanges: () => void;
  publishSiteConfig: () => void;
  discardDraftChanges: () => void;
  resetSiteConfigToDefault: () => void;

  // Content & User collections (zero demo data; pure real state)
  books: Book[];
  series: Series[];
  articles: Article[];
  users: UserRecord[];
  reviewQueue: ReviewItem[];
  teamMembers: AdminTeamMember[];

  // Book CRUD
  upsertBook: (book: Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'>, existingId?: string) => void;
  toggleBookPublish: (id: string) => void;
  deleteBook: (id: string) => void;

  // Series CRUD
  upsertSeries: (item: Omit<Series, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  toggleSeriesPublish: (id: string) => void;
  deleteSeries: (id: string) => void;

  // Article CRUD
  upsertArticle: (item: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  toggleArticlePublish: (id: string) => void;
  deleteArticle: (id: string) => void;

  // Users CRUD
  addUser: (user: Omit<UserRecord, 'id' | 'joinedAt' | 'lastActiveAt'>) => void;
  toggleUserStatus: (id: string) => void;
  deleteUser: (id: string) => void;

  // Review Queue
  addReviewItem: (item: Omit<ReviewItem, 'id' | 'submittedAt' | 'status'>) => void;
  resolveReviewItem: (id: string, status: 'approved' | 'rejected', notes?: string) => void;
  deleteReviewItem: (id: string) => void;

  // Team & RBAC
  currentRole: AdminRole;
  addTeamMember: (member: Omit<AdminTeamMember, 'id' | 'addedAt'>) => void;
  updateTeamMemberRole: (id: string, role: AdminRole) => void;
  removeTeamMember: (id: string) => void;

  // Real-state Analytics
  analyticsEvents: AnalyticsEvent[];
  analyticsSummary: AnalyticsSummary;
  trackEvent: (event: Omit<AnalyticsEvent, 'id' | 'timestamp'>) => void;
  resetAnalytics: () => void;

  // Backup / Restore
  exportWorkspaceBundle: () => FullAdminExportBundle;
  importWorkspaceBundle: (bundle: Partial<FullAdminExportBundle>) => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { lang, isDarkMode } = useLanguage();
  const { user: authUser, token } = useAuth();

  const [publishedConfig, setPublishedConfig] = useState<SiteConfig>(() => loadPublishedSiteConfig());
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(() => loadDraftSiteConfig());
  const [cmsSyncing, setCmsSyncing] = useState(false);
  const [cmsSyncError, setCmsSyncError] = useState<string | null>(null);

  const [books, setBooks] = useState<Book[]>(() => loadBooks());
  const [series, setSeries] = useState<Series[]>(() => loadSeries());
  const [articles, setArticles] = useState<Article[]>(() => loadArticles());
  const [users, setUsers] = useState<UserRecord[]>(() => loadUsers());
  const [reviewQueue, setReviewQueue] = useState<ReviewItem[]>(() => loadReviewQueue());
  const [teamMembers, setTeamMembers] = useState<AdminTeamMember[]>(() => loadTeamMembers());
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>(() => loadAnalyticsEvents());
  const currentRole: AdminRole = authUser?.role ?? 'analyst';

  const hasUnpublishedChanges = useMemo(() => {
    const pubClone = { ...publishedConfig, updatedAt: '', status: 'published' };
    const draftClone = { ...draftConfig, updatedAt: '', status: 'published' };
    return JSON.stringify(pubClone) !== JSON.stringify(draftClone);
  }, [publishedConfig, draftConfig]);

  const broadcastCmsUpdate = (nextDraft: SiteConfig, nextPublished: SiteConfig) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('zippy_cms_sync');
        ch.postMessage({
          type: 'CMS_SITE_CONFIG_UPDATED',
          draftConfig: nextDraft,
          publishedConfig: nextPublished,
        });
        ch.close();
      }
    } catch {
      // ignore BroadcastChannel unavailability
    }
  };

  // Hydrate published CMS from GET /api/cms on initial mount
  useEffect(() => {
    let active = true;
    fetchPublishedCms()
      .then((res) => {
        if (!active || !res?.siteConfig) return;
        if (!res.siteConfig.updatedAt) return;
        const merged = mergeSiteConfig(res.siteConfig);
        setPublishedConfig(merged);
        savePublishedSiteConfig(merged);
      })
      .catch(() => {
        // Fallback to local state if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Hydrate draft & published CMS from backend when signed in as an admin
  useEffect(() => {
    if (!authUser) return;
    let active = true;
    fetchAdminCmsSiteConfig(token)
      .then((bundle) => {
        if (!active) return;
        if (bundle.publishedConfig?.updatedAt) {
          const mergedPub = mergeSiteConfig(bundle.publishedConfig);
          setPublishedConfig(mergedPub);
          savePublishedSiteConfig(mergedPub);
        }
        if (bundle.draftConfig?.updatedAt) {
          const mergedDraft = mergeSiteConfig(bundle.draftConfig);
          setDraftConfig(mergedDraft);
          saveDraftSiteConfig(mergedDraft);
        }
      })
      .catch(() => {
        // ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [authUser, token]);

  // Listen for cross-tab CMS updates via BroadcastChannel & localStorage events
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('zippy_cms_sync');
        channel.onmessage = (event) => {
          const payload = event.data as {
            type?: string;
            draftConfig?: Partial<SiteConfig>;
            publishedConfig?: Partial<SiteConfig>;
          };
          if (payload?.type !== 'CMS_SITE_CONFIG_UPDATED') return;
          if (payload.publishedConfig) {
            const mergedPub = mergeSiteConfig(payload.publishedConfig);
            setPublishedConfig(mergedPub);
            savePublishedSiteConfig(mergedPub);
          }
          if (payload.draftConfig) {
            const mergedDraft = mergeSiteConfig(payload.draftConfig);
            setDraftConfig(mergedDraft);
            saveDraftSiteConfig(mergedDraft);
          }
        };
      }
    } catch {
      channel = null;
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PUBLISHED_CONFIG && e.newValue) {
        try {
          setPublishedConfig(mergeSiteConfig(JSON.parse(e.newValue) as Partial<SiteConfig>));
        } catch {
          // ignore malformed JSON
        }
      } else if (e.key === STORAGE_KEYS.DRAFT_CONFIG && e.newValue) {
        try {
          setDraftConfig(mergeSiteConfig(JSON.parse(e.newValue) as Partial<SiteConfig>));
        } catch {
          // ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, []);

  // Apply live theme, typography, favicon, and browser tab title from draftConfig so admin sees changes immediately
  useEffect(() => {
    applySiteThemeAndHead(draftConfig, lang, isDarkMode);
  }, [draftConfig, lang, isDarkMode]);

  const updateDraftConfig = (updater: (prev: SiteConfig) => SiteConfig) => {
    setDraftConfig((prev) => {
      const next = updater(prev);
      const stamped: SiteConfig = {
        ...next,
        status: 'draft',
        updatedAt: new Date().toISOString(),
      };
      saveDraftSiteConfig(stamped);
      broadcastCmsUpdate(stamped, publishedConfig);
      return stamped;
    });
  };

  const persistToBackend = async (action: 'save_draft' | 'publish', configToSend: SiteConfig) => {
    if (!authUser) return;
    setCmsSyncing(true);
    setCmsSyncError(null);
    try {
      const bundle = await saveCmsSiteConfig(token, action, configToSend);
      if (bundle.publishedConfig) {
        const mergedPub = mergeSiteConfig(bundle.publishedConfig);
        setPublishedConfig(mergedPub);
        savePublishedSiteConfig(mergedPub);
      }
      if (bundle.draftConfig) {
        const mergedDraft = mergeSiteConfig(bundle.draftConfig);
        setDraftConfig(mergedDraft);
        saveDraftSiteConfig(mergedDraft);
      }
    } catch (err) {
      setCmsSyncError(
        err instanceof Error ? err.message : 'Unable to sync site configuration to server.',
      );
    } finally {
      setCmsSyncing(false);
    }
  };

  const saveDraftChanges = () => {
    const stamped: SiteConfig = {
      ...draftConfig,
      status: 'draft',
      updatedAt: new Date().toISOString(),
    };
    setDraftConfig(stamped);
    saveDraftSiteConfig(stamped);
    broadcastCmsUpdate(stamped, publishedConfig);
    void persistToBackend('save_draft', stamped);
  };

  const publishSiteConfig = () => {
    const published: SiteConfig = {
      ...draftConfig,
      status: 'published',
      updatedAt: new Date().toISOString(),
    };
    setPublishedConfig(published);
    setDraftConfig(published);
    savePublishedSiteConfig(published);
    saveDraftSiteConfig(published);
    broadcastCmsUpdate(published, published);
    void persistToBackend('publish', published);
  };

  const discardDraftChanges = () => {
    const reverted = structuredClone(publishedConfig);
    setDraftConfig(reverted);
    saveDraftSiteConfig(reverted);
    broadcastCmsUpdate(reverted, publishedConfig);
  };

  const resetSiteConfigToDefault = () => {
    const fresh = structuredClone(DEFAULT_SITE_CONFIG);
    fresh.updatedAt = new Date().toISOString();
    setDraftConfig(fresh);
    saveDraftSiteConfig(fresh);
    broadcastCmsUpdate(fresh, publishedConfig);
  };

  // Books CRUD
  const upsertBook = (
    input: Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setBooks((prev) => {
      let next: Book[];
      if (existingId) {
        next = prev.map((b) =>
          b.id === existingId ? { ...b, ...input, updatedAt: now } : b,
        );
      } else {
        const created: Book = {
          ...input,
          id: `book_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          readCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        next = [created, ...prev];
      }
      saveBooks(next);
      return next;
    });
  };

  const toggleBookPublish = (id: string) => {
    const now = new Date().toISOString();
    setBooks((prev) => {
      const next = prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status: (b.status === 'published' ? 'draft' : 'published') as 'draft' | 'published',
              updatedAt: now,
            }
          : b,
      );
      saveBooks(next);
      return next;
    });
  };

  const deleteBook = (id: string) => {
    setBooks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBooks(next);
      return next;
    });
  };

  // Series CRUD
  const upsertSeries = (
    input: Omit<Series, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setSeries((prev) => {
      let next: Series[];
      if (existingId) {
        next = prev.map((s) =>
          s.id === existingId ? { ...s, ...input, updatedAt: now } : s,
        );
      } else {
        const created: Series = {
          ...input,
          id: `series_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: now,
          updatedAt: now,
        };
        next = [created, ...prev];
      }
      saveSeries(next);
      return next;
    });
  };

  const toggleSeriesPublish = (id: string) => {
    const now = new Date().toISOString();
    setSeries((prev) => {
      const next = prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: (s.status === 'published' ? 'draft' : 'published') as 'draft' | 'published',
              updatedAt: now,
            }
          : s,
      );
      saveSeries(next);
      return next;
    });
  };

  const deleteSeries = (id: string) => {
    setSeries((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSeries(next);
      return next;
    });
  };

  // Articles CRUD
  const upsertArticle = (
    input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setArticles((prev) => {
      let next: Article[];
      if (existingId) {
        next = prev.map((a) =>
          a.id === existingId
            ? {
                ...a,
                ...input,
                publishedAt:
                  input.status === 'published' && !a.publishedAt ? now : a.publishedAt,
                updatedAt: now,
              }
            : a,
        );
      } else {
        const created: Article = {
          ...input,
          id: `art_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          publishedAt: input.status === 'published' ? now : undefined,
          createdAt: now,
          updatedAt: now,
        };
        next = [created, ...prev];
      }
      saveArticles(next);
      return next;
    });
  };

  const toggleArticlePublish = (id: string) => {
    const now = new Date().toISOString();
    setArticles((prev) => {
      const next = prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: (a.status === 'published' ? 'draft' : 'published') as 'draft' | 'published',
              publishedAt: a.status === 'draft' && !a.publishedAt ? now : a.publishedAt,
              updatedAt: now,
            }
          : a,
      );
      saveArticles(next);
      return next;
    });
  };

  const deleteArticle = (id: string) => {
    setArticles((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveArticles(next);
      return next;
    });
  };

  // Users CRUD
  const addUser = (input: Omit<UserRecord, 'id' | 'joinedAt' | 'lastActiveAt'>) => {
    const now = new Date().toISOString();
    const created: UserRecord = {
      ...input,
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      joinedAt: now,
      lastActiveAt: now,
    };
    setUsers((prev) => {
      const next = [created, ...prev];
      saveUsers(next);
      return next;
    });
  };

  const toggleUserStatus = (id: string) => {
    setUsers((prev) => {
      const next = prev.map((u) =>
        u.id === id
          ? { ...u, status: (u.status === 'active' ? 'suspended' : 'active') as 'active' | 'suspended' }
          : u,
      );
      saveUsers(next);
      return next;
    });
  };

  const deleteUser = (id: string) => {
    setUsers((prev) => {
      const next = prev.filter((u) => u.id !== id);
      saveUsers(next);
      return next;
    });
  };

  // Review Queue
  const addReviewItem = (input: Omit<ReviewItem, 'id' | 'submittedAt' | 'status'>) => {
    const created: ReviewItem = {
      ...input,
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };
    setReviewQueue((prev) => {
      const next = [created, ...prev];
      saveReviewQueue(next);
      return next;
    });
  };

  const resolveReviewItem = (id: string, status: 'approved' | 'rejected', notes?: string) => {
    setReviewQueue((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, status, notes: notes ?? item.notes } : item,
      );
      saveReviewQueue(next);
      return next;
    });
  };

  const deleteReviewItem = (id: string) => {
    setReviewQueue((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveReviewQueue(next);
      return next;
    });
  };

  // Team & RBAC
  const addTeamMember = (member: Omit<AdminTeamMember, 'id' | 'addedAt'>) => {
    const created: AdminTeamMember = {
      ...member,
      id: `tm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      addedAt: new Date().toISOString(),
    };
    setTeamMembers((prev) => {
      const next = [created, ...prev];
      saveTeamMembers(next);
      return next;
    });
  };

  const updateTeamMemberRole = (id: string, role: AdminRole) => {
    setTeamMembers((prev) => {
      const next = prev.map((m) => (m.id === id ? { ...m, role } : m));
      saveTeamMembers(next);
      return next;
    });
  };

  const removeTeamMember = (id: string) => {
    setTeamMembers((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveTeamMembers(next);
      return next;
    });
  };

  // Analytics
  const trackEvent = (event: Omit<AnalyticsEvent, 'id' | 'timestamp'>) => {
    const next = recordAnalyticsEvent(event);
    setAnalyticsEvents(next);
  };

  const resetAnalytics = () => {
    const next = clearAnalyticsEvents();
    setAnalyticsEvents(next);
  };

  const analyticsSummary = useMemo(
    () => computeAnalyticsSummary(analyticsEvents, books, series, articles, users, lang),
    [analyticsEvents, books, series, articles, users, lang],
  );

  // Export / Import Bundle
  const exportWorkspaceBundle = (): FullAdminExportBundle => ({
    exportedAt: new Date().toISOString(),
    publishedConfig,
    draftConfig,
    books,
    series,
    articles,
    users,
    reviewQueue,
    teamMembers,
  });

  const importWorkspaceBundle = (bundle: Partial<FullAdminExportBundle>) => {
    if (bundle.publishedConfig) {
      const mergedPub = mergeSiteConfig(bundle.publishedConfig);
      setPublishedConfig(mergedPub);
      savePublishedSiteConfig(mergedPub);
    }
    if (bundle.draftConfig) {
      const mergedDraft = mergeSiteConfig(bundle.draftConfig);
      setDraftConfig(mergedDraft);
      saveDraftSiteConfig(mergedDraft);
    }
    if (Array.isArray(bundle.books)) {
      setBooks(bundle.books);
      saveBooks(bundle.books);
    }
    if (Array.isArray(bundle.series)) {
      setSeries(bundle.series);
      saveSeries(bundle.series);
    }
    if (Array.isArray(bundle.articles)) {
      setArticles(bundle.articles);
      saveArticles(bundle.articles);
    }
    if (Array.isArray(bundle.users)) {
      setUsers(bundle.users);
      saveUsers(bundle.users);
    }
    if (Array.isArray(bundle.reviewQueue)) {
      setReviewQueue(bundle.reviewQueue);
      saveReviewQueue(bundle.reviewQueue);
    }
    if (Array.isArray(bundle.teamMembers)) {
      setTeamMembers(bundle.teamMembers);
      saveTeamMembers(bundle.teamMembers);
    }
  };

  return (
    <ContentContext.Provider
      value={{
        publishedConfig,
        draftConfig,
        hasUnpublishedChanges,
        cmsSyncing,
        cmsSyncError,
        clearCmsSyncError: () => setCmsSyncError(null),
        updateDraftConfig,
        saveDraftChanges,
        publishSiteConfig,
        discardDraftChanges,
        resetSiteConfigToDefault,
        books,
        series,
        articles,
        users,
        reviewQueue,
        teamMembers,
        upsertBook,
        toggleBookPublish,
        deleteBook,
        upsertSeries,
        toggleSeriesPublish,
        deleteSeries,
        upsertArticle,
        toggleArticlePublish,
        deleteArticle,
        addUser,
        toggleUserStatus,
        deleteUser,
        addReviewItem,
        resolveReviewItem,
        deleteReviewItem,
        currentRole,
        addTeamMember,
        updateTeamMemberRole,
        removeTeamMember,
        analyticsEvents,
        analyticsSummary,
        trackEvent,
        resetAnalytics,
        exportWorkspaceBundle,
        importWorkspaceBundle,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return ctx;
}
