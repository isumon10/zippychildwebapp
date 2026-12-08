import { formatNum } from '../../data/translations';
import {
  Book,
  BookAccessType,
  BookCommerceFields,
  CurrencyCode,
  Language,
  ProductFormat,
} from '../../types/book';

export interface ResolvedBookCommerceMeta {
  accessType: BookAccessType;
  productFormat: ProductFormat;
  isPurchasable: boolean;
  priceBDT: number;
  discountPriceBDT: number | null;
  effectivePriceBDT: number;
  hasDiscount: boolean;
  sku: string | null;
}

export const DEFAULT_BOOK_COMMERCE_META: Required<BookCommerceFields> = {
  accessType: 'free',
  productFormat: 'digital',
  isPurchasable: false,
  priceBDT: 0,
  discountPriceBDT: null,
  sku: null,
  isFree: true,
};

export function resolveBookCommerceMeta(book: Partial<Book>): ResolvedBookCommerceMeta {
  const accessType: BookAccessType = book.accessType ?? DEFAULT_BOOK_COMMERCE_META.accessType;
  const productFormat: ProductFormat = book.productFormat ?? DEFAULT_BOOK_COMMERCE_META.productFormat;
  const isPurchasable: boolean = book.isPurchasable ?? DEFAULT_BOOK_COMMERCE_META.isPurchasable;
  const priceBDT: number =
    typeof book.priceBDT === 'number' && Number.isFinite(book.priceBDT) && book.priceBDT >= 0
      ? book.priceBDT
      : DEFAULT_BOOK_COMMERCE_META.priceBDT;
  const discountPriceBDT: number | null =
    typeof book.discountPriceBDT === 'number' &&
    Number.isFinite(book.discountPriceBDT) &&
    book.discountPriceBDT >= 0 &&
    book.discountPriceBDT < priceBDT
      ? book.discountPriceBDT
      : null;

  const effectivePriceBDT = discountPriceBDT ?? priceBDT;
  const hasDiscount = discountPriceBDT !== null && discountPriceBDT < priceBDT;
  const sku = typeof book.sku === 'string' && book.sku.trim() ? book.sku.trim() : null;

  return {
    accessType,
    productFormat,
    isPurchasable,
    priceBDT,
    discountPriceBDT,
    effectivePriceBDT,
    hasDiscount,
    sku,
  };
}

/**
 * Formats prices consistently for future digital eBook and physical book eCommerce.
 * Supports BDT (৳) and USD ($), localizing digits into Bangla when lang === 'bn'.
 */
export function formatPrice(
  amount: number,
  currency: CurrencyCode = 'BDT',
  lang: Language = 'en'
): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;

  if (currency === 'USD') {
    const formatted = Number.isInteger(safeAmount)
      ? safeAmount.toString()
      : safeAmount.toFixed(2);
    return `$${lang === 'bn' ? formatNum(formatted, 'bn') : formatted}`;
  }

  const roundedBdt = Math.round(safeAmount);
  const bdtString = roundedBdt.toLocaleString('en-US');
  return `৳${lang === 'bn' ? formatNum(bdtString, 'bn') : bdtString}`;
}
