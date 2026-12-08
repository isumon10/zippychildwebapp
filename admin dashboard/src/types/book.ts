export type Language = 'en' | 'bn';

export interface LocalizedText {
  en: string;
  bn: string;
}

export type PublishStatus = 'draft' | 'published';

export interface Book {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  description: LocalizedText;
  author: LocalizedText;
  illustrator?: LocalizedText;
  coverUrl: string;
  pdfUrl?: string;
  pageCount: number;
  ageGroup: string;
  category: string;
  seriesId?: string;
  status: PublishStatus;
  featured: boolean;
  readCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Series {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  coverUrl: string;
  ageGroup: string;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  coverUrl: string;
  author: string;
  category: string;
  readMinutes: number;
  status: PublishStatus;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  preferredLanguage: Language;
  booksSaved: number;
  storiesRead: number;
  status: 'active' | 'suspended';
  joinedAt: string;
  lastActiveAt: string;
}

export interface ReviewItem {
  id: string;
  entityType: 'book' | 'series' | 'article' | 'page';
  entityId: string;
  title: LocalizedText;
  submittedBy: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
}
