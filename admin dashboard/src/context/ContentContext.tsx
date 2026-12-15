import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { Book, Series, Article, UserRecord, ReviewItem } from '../types/book';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../types/siteConfig';
import {
  loadPublishedSiteConfig,
  savePublishedSiteConfig,
  loadDraftSiteConfig,
  saveDraftSiteConfig,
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
  deleteAdminContent,
  fetchAdminContent,
  fetchAdminCmsSiteConfig,
  fetchPublishedCms,
  saveAdminContent,
  saveCmsSiteConfig,
  AdminContentCollection,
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
import { apiUrl } from '../modules/apiBase';

export interface ActivitySheetRecord {
  id: string;
  title: { en: string; bn: string };
  subject: string;
  age_group: string | null;
  description: { en: string; bn: string };
  thumbnail_url: string | null;
  pdf_url: string | null;
  status: 'draft' | 'published';
}

interface ContentContextValue {
  // SiteConfig CMS state
  publishedConfig: SiteConfig;
  draftConfig: SiteConfig;
  hasUnpublishedChanges: boolean;
  cmsSyncing: boolean;
  cmsSyncError: string | null;
  getCmsSyncError: () => string | null;
  clearCmsSyncError: () => void;
  updateDraftConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  saveDraftChanges: () => Promise<boolean>;
  publishSiteConfig: () => Promise<boolean>;
  discardDraftChanges: () => Promise<boolean>;
  resetSiteConfigToDefault: () => void;

  // Content & User collections (zero demo data; pure real state)
  books: Book[];
  series: Series[];
  articles: Article[];
  activitySheets: ActivitySheetRecord[];
  users: UserRecord[];
  reviewQueue: ReviewItem[];
  teamMembers: AdminTeamMember[];

  // Book CRUD
  upsertBook: (book: Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'>, existingId?: string) => Promise<boolean>;
  toggleBookPublish: (id: string) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;

  // Series CRUD
  upsertSeries: (item: Omit<Series, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<boolean>;
  toggleSeriesPublish: (id: string) => Promise<void>;
  deleteSeries: (id: string) => Promise<void>;

  // Article CRUD
  upsertArticle: (item: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<boolean>;
  toggleArticlePublish: (id: string) => Promise<void>;
  deleteArticle: (id: string) => Promise<void>;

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
  importWorkspaceBundle: (bundle: Partial<FullAdminExportBundle>) => Promise<boolean>;
}

const ContentContext = createContext<ContentContextValue | null>(null);

function replaceById<T extends { id: string }>(items: T[], saved: T): T[] {
  const index = items.findIndex((item) => item.id === saved.id);
  if (index < 0) return [saved, ...items];
  return items.map((item) => (item.id === saved.id ? saved : item));
}

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { lang, isDarkMode } = useLanguage();
  const { user: authUser, token } = useAuth();

  const [publishedConfig, setPublishedConfig] = useState<SiteConfig>(() => loadPublishedSiteConfig());
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(() => loadDraftSiteConfig());
  const [cmsSyncing, setCmsSyncing] = useState(false);
  const [cmsSyncError, setCmsSyncError] = useState<string | null>(null);
  const cmsSyncErrorRef = useRef<string | null>(null);

  const [books, setBooks] = useState<Book[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [activitySheets, setActivitySheets] = useState<ActivitySheetRecord[]>([]);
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
    fetchAdminContent(token)
      .then((bundle) => {
        if (!active) return;
        if (Array.isArray(bundle.books)) setBooks(bundle.books);
        if (Array.isArray(bundle.series)) setSeries(bundle.series);
        if (Array.isArray(bundle.articles)) setArticles(bundle.articles);
      })
      .catch((err) => {
        if (active) {
          setCmsSyncError(
            err instanceof Error ? err.message : 'Unable to load content from the server.',
          );
        }
      });
    fetch(apiUrl('/api/admin/activity-sheets'), {
      headers: {
        Authorization: `Bearer ${token || ''}`,
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    })
      .then((response) => response.ok ? response.json() : null)
      .then((payload: { activitySheets?: ActivitySheetRecord[] } | null) => {
        if (active && Array.isArray(payload?.activitySheets)) {
          setActivitySheets(payload.activitySheets);
        }
      })
      .catch(() => {
        if (active) setActivitySheets([]);
      });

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

  const persistToBackend = async (
    action: 'save_draft' | 'publish',
    configToSend: SiteConfig,
  ): Promise<boolean> => {
    if (!authUser) {
      setCmsSyncError('Sign in before saving site configuration.');
      return false;
    }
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
      return true;
    } catch (err) {
      setCmsSyncError(
        err instanceof Error ? err.message : 'Unable to sync site configuration to server.',
      );
      return false;
    } finally {
      setCmsSyncing(false);
    }
  };

  const saveDraftChanges = async (): Promise<boolean> => {
    const stamped: SiteConfig = {
      ...draftConfig,
      status: 'draft',
      updatedAt: new Date().toISOString(),
    };
    setDraftConfig(stamped);
    saveDraftSiteConfig(stamped);
    broadcastCmsUpdate(stamped, publishedConfig);
    return persistToBackend('save_draft', stamped);
  };

  const publishSiteConfig = async (): Promise<boolean> => {
    const published: SiteConfig = {
      ...draftConfig,
      status: 'published',
      updatedAt: new Date().toISOString(),
    };
    const pendingDraft = { ...published, status: 'draft' as const };
    setDraftConfig(pendingDraft);
    saveDraftSiteConfig(pendingDraft);
    broadcastCmsUpdate(pendingDraft, publishedConfig);
    return persistToBackend('publish', published);
  };

  const discardDraftChanges = (): Promise<boolean> => {
    const reverted = structuredClone(publishedConfig);
    setDraftConfig(reverted);
    saveDraftSiteConfig(reverted);
    broadcastCmsUpdate(reverted, publishedConfig);
    return persistToBackend('save_draft', reverted);
  };

  const resetSiteConfigToDefault = () => {
    const fresh = structuredClone(DEFAULT_SITE_CONFIG);
    fresh.updatedAt = new Date().toISOString();
    setDraftConfig(fresh);
    saveDraftSiteConfig(fresh);
    broadcastCmsUpdate(fresh, publishedConfig);
  };

  const persistContentRecord = async <T extends Book | Series | Article>(
    collection: AdminContentCollection,
    record: T,
    updateState: (saved: T) => void,
    create = false,
  ): Promise<boolean> => {
    if (!authUser) {
      cmsSyncErrorRef.current = 'Sign in before saving content.';
      setCmsSyncError(cmsSyncErrorRef.current);
      return false;
    }
    setCmsSyncing(true);
    cmsSyncErrorRef.current = null;
    setCmsSyncError(null);
    try {
      const saved = await saveAdminContent(token, collection, record, create);
      updateState(saved);
      return true;
    } catch (err) {
      cmsSyncErrorRef.current =
        err instanceof Error ? err.message : 'Unable to save content to the server.';
      setCmsSyncError(cmsSyncErrorRef.current);
      return false;
    } finally {
      setCmsSyncing(false);
    }
  };

  const removeContentRecord = async (
    collection: AdminContentCollection,
    id: string,
  ): Promise<void> => {
    if (!authUser) {
      setCmsSyncError('Sign in before deleting content.');
      return;
    }
    setCmsSyncing(true);
    setCmsSyncError(null);
    try {
      await deleteAdminContent(token, collection, id);
      if (collection === 'books') setBooks((current) => current.filter((item) => item.id !== id));
      else if (collection === 'series') setSeries((current) => current.filter((item) => item.id !== id));
      else setArticles((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setCmsSyncError(err instanceof Error ? err.message : 'Unable to delete content from the server.');
    } finally {
      setCmsSyncing(false);
    }
  };

  const upsertBook = async (
    input: Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'>,
    existingId?: string,
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    const existing = books.find((book) => book.id === existingId);
    const record: Book = {
      ...input,
      id: existingId || `book_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      readCount: existing?.readCount ?? 0,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    return persistContentRecord(
      'books',
      record,
      (saved) => setBooks((current) => replaceById(current, saved)),
      !existingId,
    );
  };

  const toggleBookPublish = async (id: string): Promise<void> => {
    const book = books.find((item) => item.id === id);
    if (book) {
      await persistContentRecord(
        'books',
        {
          ...book,
          status: book.status === 'published' ? 'draft' : 'published',
          updatedAt: new Date().toISOString(),
        },
        (saved) => setBooks((current) => replaceById(current, saved)),
      );
    }
  };

  const deleteBook = (id: string): Promise<void> => removeContentRecord('books', id);

  const upsertSeries = async (
    input: Omit<Series, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    const existing = series.find((item) => item.id === existingId);
    const record: Series = {
      ...input,
      id: existingId || `series_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    return persistContentRecord(
      'series',
      record,
      (saved) => setSeries((current) => replaceById(current, saved)),
      !existingId,
    );
  };

  const toggleSeriesPublish = async (id: string): Promise<void> => {
    const item = series.find((entry) => entry.id === id);
    if (item) {
      await persistContentRecord(
        'series',
        {
          ...item,
          status: item.status === 'published' ? 'draft' : 'published',
          updatedAt: new Date().toISOString(),
        },
        (saved) => setSeries((current) => replaceById(current, saved)),
      );
    }
  };

  const deleteSeries = (id: string): Promise<void> => removeContentRecord('series', id);

  const upsertArticle = async (
    input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ): Promise<boolean> => {
    const now = new Date().toISOString();
    const existing = articles.find((item) => item.id === existingId);
    const record: Article = {
      ...input,
      id: existingId || `art_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      publishedAt:
        input.status === 'published' && !existing?.publishedAt
          ? now
          : existing?.publishedAt,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    return persistContentRecord(
      'articles',
      record,
      (saved) => setArticles((current) => replaceById(current, saved)),
      !existingId,
    );
  };

  const toggleArticlePublish = async (id: string): Promise<void> => {
    const article = articles.find((item) => item.id === id);
    if (article) {
      const status = article.status === 'published' ? 'draft' : 'published';
      await persistContentRecord(
        'articles',
        {
          ...article,
          status,
          publishedAt: status === 'published' && !article.publishedAt
            ? new Date().toISOString()
            : article.publishedAt,
          updatedAt: new Date().toISOString(),
        },
        (saved) => setArticles((current) => replaceById(current, saved)),
      );
    }
  };

  const deleteArticle = (id: string): Promise<void> => removeContentRecord('articles', id);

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

  const importWorkspaceBundle = async (
    bundle: Partial<FullAdminExportBundle>,
  ): Promise<boolean> => {
    if (!authUser) {
      setCmsSyncError('Sign in before importing content.');
      return false;
    }
    try {
      if (bundle.publishedConfig) {
        const saved = await persistToBackend('publish', mergeSiteConfig(bundle.publishedConfig));
        if (!saved) return false;
      }
      if (bundle.draftConfig) {
        const saved = await persistToBackend('save_draft', mergeSiteConfig(bundle.draftConfig));
        if (!saved) return false;
      }
      const current = await fetchAdminContent(token);
      for (const [collection, records] of [
        ['books', bundle.books],
        ['series', bundle.series],
        ['articles', bundle.articles],
      ] as const) {
        if (!Array.isArray(records)) continue;
        const existingIds = new Set(current[collection].map((record) => record.id));
        for (const record of records) {
          await saveAdminContent(token, collection, record, !existingIds.has(record.id));
          existingIds.add(record.id);
        }
      }
      const savedContent = await fetchAdminContent(token);
      setBooks(savedContent.books);
      setSeries(savedContent.series);
      setArticles(savedContent.articles);
    } catch (err) {
      setCmsSyncError(err instanceof Error ? err.message : 'Unable to import content to the server.');
      return false;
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
    return true;
  };

  return (
    <ContentContext.Provider
      value={{
        publishedConfig,
        draftConfig,
        hasUnpublishedChanges,
        cmsSyncing,
        cmsSyncError,
        getCmsSyncError: () => cmsSyncErrorRef.current,
        clearCmsSyncError: () => {
          cmsSyncErrorRef.current = null;
          setCmsSyncError(null);
        },
        updateDraftConfig,
        saveDraftChanges,
        publishSiteConfig,
        discardDraftChanges,
        resetSiteConfigToDefault,
        books,
        series,
        articles,
        activitySheets,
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
