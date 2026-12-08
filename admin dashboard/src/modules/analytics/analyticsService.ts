import { Book, Series, Article, UserRecord } from '../../types/book';

export interface AnalyticsEvent {
  id: string;
  type: 'page_view' | 'book_open' | 'book_complete' | 'search' | 'signup';
  path: string;
  bookId?: string;
  userId?: string;
  language: 'en' | 'bn';
  device: 'desktop' | 'mobile' | 'tablet';
  timestamp: string;
}

export interface AnalyticsSummary {
  totalPageViews: number;
  totalBookOpens: number;
  totalCompletions: number;
  completionRatePercent: number;
  totalBooks: number;
  publishedBooks: number;
  totalSeries: number;
  totalArticles: number;
  totalUsers: number;
  activeUsers: number;
  eventsByDay: Array<{ date: string; views: number; reads: number }>;
  topBooks: Array<{ bookId: string; title: string; opens: number; completions: number }>;
  languageSplit: { en: number; bn: number };
  deviceSplit: { desktop: number; mobile: number; tablet: number };
}

const ANALYTICS_STORAGE_KEY = 'zippy_real_analytics_events_v1';

export function loadAnalyticsEvents(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAnalyticsEvents(events: AnalyticsEvent[]): void {
  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(events));
  } catch {
    // ignore storage quota errors
  }
}

export function recordAnalyticsEvent(
  event: Omit<AnalyticsEvent, 'id' | 'timestamp'>,
): AnalyticsEvent[] {
  const existing = loadAnalyticsEvents();
  const created: AnalyticsEvent = {
    ...event,
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  const next = [created, ...existing];
  saveAnalyticsEvents(next);
  return next;
}

export function clearAnalyticsEvents(): AnalyticsEvent[] {
  saveAnalyticsEvents([]);
  return [];
}

export function computeAnalyticsSummary(
  events: AnalyticsEvent[],
  books: Book[],
  series: Series[],
  articles: Article[],
  users: UserRecord[],
  lang: 'en' | 'bn',
): AnalyticsSummary {
  const totalPageViews = events.filter((e) => e.type === 'page_view').length;
  const bookOpenEvents = events.filter((e) => e.type === 'book_open');
  const completionEvents = events.filter((e) => e.type === 'book_complete');

  const totalBookOpens =
    bookOpenEvents.length + books.reduce((sum, b) => sum + (b.readCount || 0), 0);
  const totalCompletions = completionEvents.length;
  const completionRatePercent =
    totalBookOpens > 0 ? Math.min(100, Math.round((totalCompletions / totalBookOpens) * 100)) : 0;

  const publishedBooks = books.filter((b) => b.status === 'published').length;
  const activeUsers = users.filter((u) => u.status === 'active').length;

  // Group real events by day (only days that have actual events)
  const dayMap = new Map<string, { views: number; reads: number }>();
  for (const evt of events) {
    const day = evt.timestamp.slice(0, 10);
    const current = dayMap.get(day) || { views: 0, reads: 0 };
    if (evt.type === 'page_view') current.views += 1;
    if (evt.type === 'book_open' || evt.type === 'book_complete') current.reads += 1;
    dayMap.set(day, current);
  }
  const eventsByDay = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, counts]) => ({ date, ...counts }));

  // Top books strictly from real books + real events
  const bookMap = new Map<string, { opens: number; completions: number }>();
  for (const b of books) {
    bookMap.set(b.id, { opens: b.readCount || 0, completions: 0 });
  }
  for (const evt of events) {
    if (!evt.bookId) continue;
    const entry = bookMap.get(evt.bookId) || { opens: 0, completions: 0 };
    if (evt.type === 'book_open') entry.opens += 1;
    if (evt.type === 'book_complete') entry.completions += 1;
    bookMap.set(evt.bookId, entry);
  }

  const topBooks = Array.from(bookMap.entries())
    .map(([bookId, stats]) => {
      const book = books.find((b) => b.id === bookId);
      return {
        bookId,
        title: book ? book.title[lang] || book.title.en || book.slug : bookId,
        opens: stats.opens,
        completions: stats.completions,
      };
    })
    .filter((item) => item.opens > 0 || item.completions > 0)
    .sort((a, b) => b.opens - a.opens)
    .slice(0, 8);

  const languageSplit = {
    en: events.filter((e) => e.language === 'en').length,
    bn: events.filter((e) => e.language === 'bn').length,
  };

  const deviceSplit = {
    desktop: events.filter((e) => e.device === 'desktop').length,
    mobile: events.filter((e) => e.device === 'mobile').length,
    tablet: events.filter((e) => e.device === 'tablet').length,
  };

  return {
    totalPageViews,
    totalBookOpens,
    totalCompletions,
    completionRatePercent,
    totalBooks: books.length,
    publishedBooks,
    totalSeries: series.length,
    totalArticles: articles.length,
    totalUsers: users.length,
    activeUsers,
    eventsByDay,
    topBooks,
    languageSplit,
    deviceSplit,
  };
}
