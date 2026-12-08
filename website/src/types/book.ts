export type Language = 'en' | 'bn';

export interface LocalizedText {
  en: string;
  bn: string;
}

export type BookAccessType = 'free' | 'paid';
export type ProductFormat = 'digital' | 'physical' | 'bundle';
export type CurrencyCode = 'BDT' | 'USD';

export interface ShippingAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode?: string;
  country?: string;
  isDefault?: boolean;
}

export type ContentWorkflowStatus =
  | 'draft'
  | 'pending_review'
  | 'changes_requested'
  | 'delete_requested'
  | 'published';

export interface ContentWorkflowMetadata {
  status?: ContentWorkflowStatus;
  reviewNote?: string | null;
  createdByEmail?: string;
  createdByName?: string;
  updatedAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  authProvider?: 'email' | 'google';
  adminRoles?: string[];
  phone?: string | null;
  shippingAddresses?: ShippingAddress[];
  purchasedBookIds?: string[];
}

export interface StoryPage {
  pageNumber: number;
  illustration: string;
  text: LocalizedText;
  soundCue: LocalizedText;
}

export type StoryTopicId = string;

export type TopicLabel = LocalizedText | string;

export interface StoryTopic {
  id: StoryTopicId;
  slug: string;
  name: TopicLabel;
  bookSlugs?: string[];
  cardClass?: string;
  shadowClass?: string;
}

export function resolveTopicLabel(name: TopicLabel, language: Language): string {
  return typeof name === 'string' ? name : name[language];
}

export interface BookCommerceFields {
  accessType?: BookAccessType;
  productFormat?: ProductFormat;
  isPurchasable?: boolean;
  priceBDT?: number;
  discountPriceBDT?: number | null;
  sku?: string | null;
  isFree?: boolean;
}

export function isBookFree(book: Partial<Book>): boolean {
  if (book.isFree === true) return true;
  if (book.isFree === false) return false;
  if (book.accessType === 'paid' && typeof book.priceBDT === 'number' && book.priceBDT > 0) return false;
  return book.accessType === 'free' || !book.priceBDT || book.priceBDT === 0 || !book.isPurchasable;
}

export interface Book extends BookCommerceFields, ContentWorkflowMetadata {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  author: LocalizedText;
  illustrator: LocalizedText;
  seriesId: string;
  topics: StoryTopicId[];
  ageGroup: '2–4' | '5–8' | string;
  pageCount: number;
  hasAudio: boolean;
  audioUrl?: string;
  audioUrls?: {
    en?: string;
    bn?: string;
  };
  audioDuration?: LocalizedText;
  pdfUrls?: {
    en?: string;
    bn?: string;
  };
  pdfPageCounts?: {
    en?: number;
    bn?: number;
  };
  publishedAt: string;
  covers: {
    en: string;
    bn: string;
  };
  pages: StoryPage[];
  isNew?: boolean;
}

export interface Series extends ContentWorkflowMetadata {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  ageRange: string;
  accentColor: string;
  coverPreview: string;
  bookOrder?: string[];
}

export interface ReadingProgressItem {
  bookSlug: string;
  language: Language;
  currentPage: number;
  totalPages: number;
  lastReadAt: LocalizedText;
}

export interface ShelfItem {
  bookSlug: string;
  language: Language;
  addedAt: string;
  cachedOffline?: boolean;
  lastVerifiedAt?: string;
}

export interface ArticleCategory {
  id: string;
  slug: string;
  name: LocalizedText;
}

export interface BlogArticleSection {
  heading: LocalizedText;
  paragraphs: LocalizedText[];
}

export interface BlogFaqItem {
  question: LocalizedText;
  answer: LocalizedText;
}

export interface BlogPost extends ContentWorkflowMetadata {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  categoryId: string;
  category: LocalizedText;
  publishedDate: LocalizedText;
  readTime: LocalizedText;
  image?: string;
  author: LocalizedText;
  summary90s?: {
    en: string[];
    bn: string[];
  };
  sections?: BlogArticleSection[];
  recommendedBookSlugs?: string[];
  faqs?: BlogFaqItem[];
}
