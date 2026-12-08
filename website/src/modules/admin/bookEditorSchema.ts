import {
  Book,
  BookAccessType,
  ContentWorkflowStatus,
  ProductFormat,
  StoryPage,
  StoryTopicId,
  isBookFree,
} from '../../types/book';
import { resolveBookCommerceMeta } from '../books/commerce';

/**
 * Keeps optional commerce fields hidden/disabled in the Admin Book Upload / Edit UI
 * while the platform operates in Free Digital Storybook mode.
 */
export const ENABLE_ADMIN_COMMERCE_FIELDS = false;

export interface AdminBookEditorDraft {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  authorEn: string;
  authorBn: string;
  illustratorEn: string;
  illustratorBn: string;
  seriesId: string;
  topics: StoryTopicId[];
  ageGroup: string;
  coverEn: string;
  coverBn: string;
  pdfUrlEn: string;
  pdfUrlBn: string;
  pdfPageCountEn: number;
  pdfPageCountBn: number;
  audioUrl: string;
  audioUrlEn: string;
  audioUrlBn: string;
  audioDurationEn: string;
  audioDurationBn: string;
  hasAudio: boolean;
  pages: StoryPage[];
  status: ContentWorkflowStatus;
  reviewNote: string | null;
  // Reserved Commerce Fields (safe defaults for Free mode)
  accessType: BookAccessType;
  productFormat: ProductFormat;
  isPurchasable: boolean;
  priceBDT: number;
  discountPriceBDT: number | null;
  sku: string | null;
  isFree: boolean;
}

export function slugifyText(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

export function createAdminBookEditorDraft(book?: Book | null): AdminBookEditorDraft {
  const commerce = resolveBookCommerceMeta(book || {});
  if (!book) {
    return {
      id: `book-${Date.now()}`,
      slug: '',
      titleEn: '',
      titleBn: '',
      subtitleEn: '',
      subtitleBn: '',
      descriptionEn: '',
      descriptionBn: '',
      authorEn: 'Zippy Editorial Desk',
      authorBn: 'জিপি সম্পাদকীয় দল',
      illustratorEn: 'Zippy Studio',
      illustratorBn: 'জিপি স্টুডিও',
      seriesId: '',
      topics: ['moral'],
      ageGroup: '2–4',
      coverEn: '',
      coverBn: '',
      pdfUrlEn: '',
      pdfUrlBn: '',
      pdfPageCountEn: 0,
      pdfPageCountBn: 0,
      audioUrl: '',
      audioUrlEn: '',
      audioUrlBn: '',
      audioDurationEn: '',
      audioDurationBn: '',
      hasAudio: false,
      pages: [
        {
          pageNumber: 1,
          illustration: '',
          text: { en: '', bn: '' },
          soundCue: { en: '', bn: '' },
        },
      ],
      status: 'draft',
      reviewNote: null,
      accessType: commerce.accessType,
      productFormat: commerce.productFormat,
      isPurchasable: commerce.isPurchasable,
      priceBDT: commerce.priceBDT,
      discountPriceBDT: commerce.discountPriceBDT,
      sku: commerce.sku,
      isFree: true,
    };
  }

  const legacyAudioUrl = book.audioUrl || '';
  const audioUrlEn = book.audioUrls?.en || legacyAudioUrl;
  const audioUrlBn = book.audioUrls?.bn || '';
  const hasAudio =
    Boolean(audioUrlEn.trim()) ||
    Boolean(audioUrlBn.trim()) ||
    Boolean(legacyAudioUrl.trim()) ||
    Boolean(book.hasAudio);

  const pdfUrlEn = book.pdfUrls?.en || '';
  const pdfUrlBn = book.pdfUrls?.bn || '';
  const pdfPageCountEn =
    typeof book.pdfPageCounts?.en === 'number' && book.pdfPageCounts.en > 0
      ? book.pdfPageCounts.en
      : 0;
  const pdfPageCountBn =
    typeof book.pdfPageCounts?.bn === 'number' && book.pdfPageCounts.bn > 0
      ? book.pdfPageCounts.bn
      : 0;

  return {
    id: book.id,
    slug: book.slug,
    titleEn: book.title.en,
    titleBn: book.title.bn,
    subtitleEn: book.subtitle.en,
    subtitleBn: book.subtitle.bn,
    descriptionEn: book.description.en,
    descriptionBn: book.description.bn,
    authorEn: book.author.en,
    authorBn: book.author.bn,
    illustratorEn: book.illustrator.en,
    illustratorBn: book.illustrator.bn,
    seriesId: book.seriesId || '',
    topics: [...book.topics],
    ageGroup: book.ageGroup || '2–4',
    coverEn: book.covers.en,
    coverBn: book.covers.bn,
    pdfUrlEn,
    pdfUrlBn,
    pdfPageCountEn,
    pdfPageCountBn,
    audioUrl: legacyAudioUrl,
    audioUrlEn,
    audioUrlBn,
    audioDurationEn: book.audioDuration?.en || '',
    audioDurationBn: book.audioDuration?.bn || '',
    hasAudio,
    pages: book.pages.map((p) => ({
      pageNumber: p.pageNumber,
      illustration: p.illustration,
      text: { ...p.text },
      soundCue: { ...p.soundCue },
    })),
    status: book.status || 'published',
    reviewNote: book.reviewNote ?? null,
    accessType: commerce.accessType,
    productFormat: commerce.productFormat,
    isPurchasable: commerce.isPurchasable,
    priceBDT: commerce.priceBDT,
    discountPriceBDT: commerce.discountPriceBDT,
    sku: commerce.sku,
    isFree: isBookFree(book),
  };
}
