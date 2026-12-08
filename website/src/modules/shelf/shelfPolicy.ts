import { Book, Language, ShelfItem, UserProfile } from '../../types/book';
import { MAX_SHELF_BOOKS } from '../../utils/offlineStorage';

export interface ShelfCapacitySummary {
  freeShelfCount: number;
  freeShelfLimit: number;
  isFreeShelfFull: boolean;
  remainingFreeSlots: number;
  ownedBooksCount: number;
}

/**
 * Checks whether a signed-in user already owns a paid book.
 * Owned/purchased books are unlimited and never count against the 10-book free My Shelf cap.
 */
export function hasPurchasedBook(
  user: UserProfile | null | undefined,
  bookOrIdentifier: Pick<Book, 'id' | 'slug'> | string | null | undefined
): boolean {
  if (!user || !Array.isArray(user.purchasedBookIds) || !bookOrIdentifier) {
    return false;
  }
  const owned = new Set(user.purchasedBookIds);
  if (typeof bookOrIdentifier === 'string') {
    return owned.has(bookOrIdentifier);
  }
  return owned.has(bookOrIdentifier.id) || owned.has(bookOrIdentifier.slug);
}

/**
 * Determines if a free book-language pair can be added under the strict 10-book My Shelf limit.
 */
export function canAddToFreeShelf(
  shelf: ShelfItem[],
  bookSlug: string,
  editionLang: Language
): { allowed: boolean; reason?: 'already_saved' | 'limit_reached' } {
  const alreadyExists = shelf.some(
    (item) => item.bookSlug === bookSlug && item.language === editionLang
  );
  if (alreadyExists) {
    return { allowed: false, reason: 'already_saved' };
  }
  if (shelf.length >= MAX_SHELF_BOOKS) {
    return { allowed: false, reason: 'limit_reached' };
  }
  return { allowed: true };
}

export function getShelfCapacitySummary(
  shelf: ShelfItem[],
  purchasedBookIds: string[] = []
): ShelfCapacitySummary {
  const freeShelfCount = shelf.length;
  return {
    freeShelfCount,
    freeShelfLimit: MAX_SHELF_BOOKS,
    isFreeShelfFull: freeShelfCount >= MAX_SHELF_BOOKS,
    remainingFreeSlots: Math.max(0, MAX_SHELF_BOOKS - freeShelfCount),
    ownedBooksCount: purchasedBookIds.length,
  };
}
