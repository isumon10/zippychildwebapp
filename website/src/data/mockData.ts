import { ArticleCategory, BlogPost, Book, ReadingProgressItem, Series, StoryTopic } from '../types/book';

export const HERO_BANNER_IMAGE = '';

export const STORY_TOPICS: StoryTopic[] = [
  {
    id: 'moral',
    slug: 'moral-stories',
    name: {
      en: 'Moral Stories',
      bn: 'নৈতিক গল্প',
    },
    cardClass: 'bg-[#FFF2BF] border border-[#D97706]/20 dark:border-slate-700 dark:bg-[#2E2A4F]',
    shadowClass: 'shadow-[0_8px_0_0_rgba(217,119,6,0.12)] dark:shadow-[0_8px_0_0_rgba(15,23,42,0.35)]',
  },
  {
    id: 'islamic',
    slug: 'islamic-stories',
    name: {
      en: 'Islamic Stories',
      bn: 'ইসলামি গল্প',
    },
    cardClass: 'bg-[#E3F5F3] border border-[#0D6E66]/20 dark:border-slate-700 dark:bg-[#172C33]',
    shadowClass: 'shadow-[0_8px_0_0_rgba(13,110,102,0.12)] dark:shadow-[0_8px_0_0_rgba(15,23,42,0.35)]',
  },
  {
    id: 'animal',
    slug: 'animal-stories',
    name: {
      en: 'Animal Stories',
      bn: 'পশুপাখির গল্প',
    },
    cardClass: 'bg-[#DCF1EE] border border-[#0D6E66]/20 dark:border-slate-700 dark:bg-[#162C2B]',
    shadowClass: 'shadow-[0_8px_0_0_rgba(13,110,102,0.14)] dark:shadow-[0_8px_0_0_rgba(15,23,42,0.35)]',
  },
  {
    id: 'adventure',
    slug: 'adventure-and-imagination',
    name: {
      en: 'Adventure & Imagination',
      bn: 'অভিযান ও কল্পনার গল্প',
    },
    cardClass: 'bg-[#FFE4D8] border border-[#FF5D1E]/20 dark:border-slate-700 dark:bg-[#2A1E1B]',
    shadowClass: 'shadow-[0_8px_0_0_rgba(255,93,30,0.14)] dark:shadow-[0_8px_0_0_rgba(15,23,42,0.35)]',
  },
  {
    id: 'everyday',
    slug: 'everyday-life-stories',
    name: {
      en: 'Everyday Life Stories',
      bn: 'দৈনন্দিন জীবনের গল্প',
    },
    cardClass: 'bg-[#EDE4FE] border border-[#7C3AED]/20 dark:border-slate-700 dark:bg-[#241E38]',
    shadowClass: 'shadow-[0_8px_0_0_rgba(124,58,237,0.14)] dark:shadow-[0_8px_0_0_rgba(15,23,42,0.35)]',
  },
];

export const SERIES_LIST: Series[] = [];

export const BOOKS: Book[] = [];

export const INITIAL_READING_PROGRESS: ReadingProgressItem[] = [];

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  {
    id: 'homeschooling',
    slug: 'homeschooling',
    name: {
      en: 'Homeschooling',
      bn: 'ঘরে শেখা (Homeschooling)',
    },
  },
  {
    id: 'preschool',
    slug: 'preschool-activities',
    name: {
      en: 'Preschool Activities',
      bn: 'প্রি-স্কুলের কার্যক্রম',
    },
  },
  {
    id: 'reading-storytelling',
    slug: 'reading-and-storytelling',
    name: {
      en: 'Reading & Storytelling',
      bn: 'বই পড়া ও গল্প বলা',
    },
  },
  {
    id: 'islamic-parenting',
    slug: 'islamic-parenting',
    name: {
      en: 'Islamic Parenting',
      bn: 'ইসলামি মূল্যবোধে সন্তান লালন-পালন',
    },
  },
];

export const BLOG_POSTS: BlogPost[] = [];
