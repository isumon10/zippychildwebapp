import { Book, UserProfile } from '../../types/book';
import { resolveBookCommerceMeta } from '../books/commerce';
import { hasPurchasedBook } from '../shelf/shelfPolicy';

export const FREE_PREVIEW_PAGE_LIMIT = 6;

export type ReaderAccessTier = 'guest' | 'free_member' | 'paid_unpurchased' | 'paid_owned';
export type ReaderGateMode = 'none' | 'auth' | 'purchase';

export interface BookAccessEvaluation {
  tier: ReaderAccessTier;
  gateMode: ReaderGateMode;
  isFullAccessGranted: boolean;
  requiresAuth: boolean;
  requiresPurchase: boolean;
  previewPageLimit: number;
  getUnlockedPageCount: (totalPages: number) => number;
}

/**
 * Evaluates 3-tier storybook reader access:
 * 1. Guest (logged out): up to FREE_PREVIEW_PAGE_LIMIT pages, then Login / Sign Up gate.
 * 2. Logged in + Free book: full access granted immediately.
 * 3. Logged in + Paid book: full access if purchased (user.purchasedBookIds), otherwise Purchase gate.
 */
export function evaluateBookAccess(
  book: Book | undefined,
  user: UserProfile | null,
  isAuthenticated: boolean
): BookAccessEvaluation {
  if (!isAuthenticated || !user) {
    return {
      tier: 'guest',
      gateMode: 'auth',
      isFullAccessGranted: false,
      requiresAuth: true,
      requiresPurchase: false,
      previewPageLimit: FREE_PREVIEW_PAGE_LIMIT,
      getUnlockedPageCount: (totalPages: number) =>
        Math.min(FREE_PREVIEW_PAGE_LIMIT, Math.max(1, totalPages)),
    };
  }

  const commerce = book ? resolveBookCommerceMeta(book) : null;
  if (!book || !commerce || commerce.accessType === 'free') {
    return {
      tier: 'free_member',
      gateMode: 'none',
      isFullAccessGranted: true,
      requiresAuth: false,
      requiresPurchase: false,
      previewPageLimit: FREE_PREVIEW_PAGE_LIMIT,
      getUnlockedPageCount: (totalPages: number) => Math.max(1, totalPages),
    };
  }

  const isOwned = hasPurchasedBook(user, book);
  if (isOwned) {
    return {
      tier: 'paid_owned',
      gateMode: 'none',
      isFullAccessGranted: true,
      requiresAuth: false,
      requiresPurchase: false,
      previewPageLimit: FREE_PREVIEW_PAGE_LIMIT,
      getUnlockedPageCount: (totalPages: number) => Math.max(1, totalPages),
    };
  }

  return {
    tier: 'paid_unpurchased',
    gateMode: 'purchase',
    isFullAccessGranted: false,
    requiresAuth: false,
    requiresPurchase: true,
    previewPageLimit: FREE_PREVIEW_PAGE_LIMIT,
    getUnlockedPageCount: (totalPages: number) =>
      Math.min(FREE_PREVIEW_PAGE_LIMIT, Math.max(1, totalPages)),
  };
}
