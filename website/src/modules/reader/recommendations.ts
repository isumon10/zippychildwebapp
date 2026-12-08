import { sortBooksBySeriesOrder } from '../../context/ContentContext';
import { Book, LocalizedText, Series } from '../../types/book';

export interface RecommendedBookEntry {
  book: Book;
  reason: 'series_next' | 'new_release';
  seriesName?: LocalizedText;
  seriesPartNumber?: number;
}

/**
 * Builds up to 3 end-of-book recommendations:
 * 1. If the finished book belongs to a series, prioritize the next books
 *    in sequence from that series (following `series.bookOrder`).
 * 2. If the book has no series or fewer than 3 remaining books in its series,
 *    fill up to `limit` (3) with the latest released stories (`publishedAt` desc),
 *    always excluding the just-finished book itself.
 */
export function getEndOfBookRecommendations(
  finishedBook: Book,
  publishedBooks: Book[],
  publishedSeries: Series[],
  limit = 3
): RecommendedBookEntry[] {
  const result: RecommendedBookEntry[] = [];
  const usedIds = new Set<string>([finishedBook.id]);
  const usedSlugs = new Set<string>([finishedBook.slug]);

  const currentSeries = finishedBook.seriesId
    ? publishedSeries.find((s) => s.id === finishedBook.seriesId) || null
    : null;

  if (currentSeries) {
    const seriesBooks = sortBooksBySeriesOrder(
      publishedBooks.filter((b) => b.seriesId === currentSeries.id),
      currentSeries
    );
    const currentIdx = seriesBooks.findIndex(
      (b) => b.id === finishedBook.id || b.slug === finishedBook.slug
    );
    const nextInSeries = currentIdx >= 0 ? seriesBooks.slice(currentIdx + 1) : [];

    for (const candidate of nextInSeries) {
      if (result.length >= limit) break;
      if (usedIds.has(candidate.id) || usedSlugs.has(candidate.slug)) continue;
      usedIds.add(candidate.id);
      usedSlugs.add(candidate.slug);
      const partIdx = seriesBooks.findIndex((b) => b.id === candidate.id);
      result.push({
        book: candidate,
        reason: 'series_next',
        seriesName: currentSeries.name,
        seriesPartNumber: partIdx >= 0 ? partIdx + 1 : undefined,
      });
    }
  }

  if (result.length < limit) {
    const latestReleases = [...publishedBooks]
      .filter((b) => !usedIds.has(b.id) && !usedSlugs.has(b.slug))
      .sort((a, b) => {
        const dateCmp = (b.publishedAt || '').localeCompare(a.publishedAt || '');
        if (dateCmp !== 0) return dateCmp;
        return Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
      });

    for (const candidate of latestReleases) {
      if (result.length >= limit) break;
      usedIds.add(candidate.id);
      usedSlugs.add(candidate.slug);
      const candidateSeries = candidate.seriesId
        ? publishedSeries.find((s) => s.id === candidate.seriesId)
        : undefined;
      result.push({
        book: candidate,
        reason: 'new_release',
        seriesName: candidateSeries?.name,
      });
    }
  }

  return result;
}
