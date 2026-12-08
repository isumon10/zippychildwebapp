import { Book, Series, Article, PublishStatus } from '../../types/book';
import { DynamicCmsPage } from '../../types/siteConfig';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function createEmptyBookDraft(): Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'> {
  return {
    slug: '',
    title: { en: '', bn: '' },
    subtitle: { en: '', bn: '' },
    description: { en: '', bn: '' },
    author: { en: '', bn: '' },
    illustrator: { en: '', bn: '' },
    coverUrl: '',
    pdfUrl: '',
    pageCount: 0,
    ageGroup: '2-5',
    category: 'Bedtime',
    seriesId: '',
    status: 'draft',
    featured: false,
  };
}

export function validateBookInput(
  input: Omit<Book, 'id' | 'createdAt' | 'updatedAt' | 'readCount'>,
): string | null {
  if (!input.title.en.trim() && !input.title.bn.trim()) {
    return 'Please provide a book title in English or Bengali.';
  }
  if (input.pageCount < 0) {
    return 'Page count cannot be negative.';
  }
  return null;
}

export function createEmptySeriesDraft(): Omit<Series, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    slug: '',
    title: { en: '', bn: '' },
    description: { en: '', bn: '' },
    coverUrl: '',
    ageGroup: '2-8',
    status: 'draft',
  };
}

export function validateSeriesInput(
  input: Omit<Series, 'id' | 'createdAt' | 'updatedAt'>,
): string | null {
  if (!input.title.en.trim() && !input.title.bn.trim()) {
    return 'Please provide a series title in English or Bengali.';
  }
  return null;
}

export function createEmptyArticleDraft(): Omit<Article, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    slug: '',
    title: { en: '', bn: '' },
    excerpt: { en: '', bn: '' },
    content: { en: '', bn: '' },
    coverUrl: '',
    author: '',
    category: 'Parenting',
    readMinutes: 3,
    status: 'draft',
  };
}

export function validateArticleInput(
  input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>,
): string | null {
  if (!input.title.en.trim() && !input.title.bn.trim()) {
    return 'Please provide an article title in English or Bengali.';
  }
  return null;
}

export function createEmptyCmsPage(slug: string, status: PublishStatus = 'draft'): DynamicCmsPage {
  return {
    slug: slugify(slug) || `page-${Date.now()}`,
    title: { en: '', bn: '' },
    subtitle: { en: '', bn: '' },
    lastUpdated: new Date().toISOString().slice(0, 10),
    status,
    isSystemLegal: false,
    fullContent: { en: '', bn: '' },
    sections: [],
  };
}
