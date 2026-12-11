import { LocalizedText, PublishStatus } from './book';

export interface SiteNavLink {
  id: string;
  label: LocalizedText;
  href: string;
  visible: boolean;
  openInNewTab?: boolean;
}

export interface FooterColumn {
  id: string;
  heading: LocalizedText;
  links: SiteNavLink[];
}

export interface ThemePalette {
  primary: string;
  primaryHover: string;
  text: string;
  textMuted: string;
  pageBg: string;
  cardBg: string;
  surfaceBg: string;
  border: string;
  buttonBg: string;
  buttonText: string;
  footerBg: string;
  footerText: string;
}

export interface TypographyConfig {
  bnFont: 'Anek Bangla' | 'Baloo Da 2' | 'Hind Siliguri' | 'Noto Sans Bengali';
  enDisplayFont: 'Quicksand' | 'Nunito' | 'Poppins' | 'Inter';
  enBodyFont: 'Nunito' | 'Quicksand' | 'Poppins';
  headingWeight: 600 | 700 | 800;
  bodyWeight: 400 | 500 | 600;
  fontStyle: 'normal' | 'italic';
  scale: number;
}

export interface HeroMediaSlide {
  id: string;
  imageUrl: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  ctaHref: string;
  visible: boolean;
}

export interface PageSectionItem {
  id: string;
  pageKey: 'home' | 'catalog' | 'series' | 'blog' | 'reader';
  sectionKey: string;
  label: LocalizedText;
  heading: LocalizedText;
  subheading: LocalizedText;
  visible: boolean;
}

export interface CmsPageSection {
  id: string;
  heading: LocalizedText;
  body: LocalizedText;
}

export interface DynamicCmsPage {
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  lastUpdated: string;
  status: PublishStatus;
  isSystemLegal?: boolean;
  fullContent: LocalizedText;
  sections: CmsPageSection[];
}

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface SiteConfig {
  id: string;
  status: PublishStatus;
  updatedAt: string;
  branding: {
    siteName: LocalizedText;
    logoUrl: string;
    footerLogoUrl: string;
    heroBannerUrl: string;
    footerBannerUrl: string;
    authLoginImage: string;
    authSignupImage: string;
    authAltText: LocalizedText;
    faviconUrl: string;
    browserTitle: LocalizedText;
  };
  navigation: {
    headerLinks: SiteNavLink[];
    footerExploreHeading: LocalizedText;
    footerInfoHeading: LocalizedText;
    footerExploreLinks: SiteNavLink[];
    footerInfoLinks: SiteNavLink[];
    footerColumns: FooterColumn[];
  };
  theme: {
    light: ThemePalette;
    dark: ThemePalette;
    typography: TypographyConfig;
  };
  social: {
    communityHeading: LocalizedText;
    officialEmail: string;
    youtube: string;
    facebook: string;
    extraLinks: SocialLinkItem[];
  };
  heroSlides: HeroMediaSlide[];
  pageSections: PageSectionItem[];
  dynamicPages: Record<string, DynamicCmsPage>;
}

export const DEFAULT_LIGHT_PALETTE: ThemePalette = {
  primary: '#FF5D1E',
  primaryHover: '#E64D10',
  text: '#331103',
  textMuted: '#7C5B4B',
  pageBg: '#FAF7EE',
  cardBg: '#FFFFFF',
  surfaceBg: '#F5EFE2',
  border: '#EADFD0',
  buttonBg: '#FF5D1E',
  buttonText: '#FFFFFF',
  footerBg: '#331103',
  footerText: '#FAF7EE',
};

export const DEFAULT_DARK_PALETTE: ThemePalette = {
  primary: '#FF753F',
  primaryHover: '#FF5D1E',
  text: '#FAF3E8',
  textMuted: '#CBB8A6',
  pageBg: '#1A0F0A',
  cardBg: '#261710',
  surfaceBg: '#311E15',
  border: '#442B1F',
  buttonBg: '#FF753F',
  buttonText: '#1A0F0A',
  footerBg: '#120905',
  footerText: '#FAF3E8',
};

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  bnFont: 'Anek Bangla',
  enDisplayFont: 'Quicksand',
  enBodyFont: 'Nunito',
  headingWeight: 700,
  bodyWeight: 400,
  fontStyle: 'normal',
  scale: 1,
};

export const DEFAULT_DYNAMIC_PAGES: Record<string, DynamicCmsPage> = {
  about: {
    slug: 'about',
    title: { en: 'About Us', bn: 'আমাদের সম্পর্কে' },
    subtitle: {
      en: 'Learn about our mission, editorial standards, and story team.',
      bn: 'আমাদের লক্ষ্য, সম্পাদকীয় মান এবং টিম সম্পর্কে জানুন।',
    },
    lastUpdated: '',
    status: 'published',
    isSystemLegal: true,
    fullContent: { en: '', bn: '' },
    sections: [],
  },
  'privacy-policy': {
    slug: 'privacy-policy',
    title: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
    subtitle: {
      en: 'How we protect reader privacy and handle account information.',
      bn: 'আমরা কীভাবে পাঠকের গোপনীয়তা ও অ্যাকাউন্ট তথ্য সুরক্ষিত রাখি।',
    },
    lastUpdated: '',
    status: 'published',
    isSystemLegal: true,
    fullContent: { en: '', bn: '' },
    sections: [],
  },
  'terms-of-use': {
    slug: 'terms-of-use',
    title: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলী' },
    subtitle: {
      en: 'Guidelines and terms governing access to our digital books.',
      bn: 'আমাদের ডিজিটাল বই ব্যবহারের নিয়ম ও শর্তাবলী।',
    },
    lastUpdated: '',
    status: 'published',
    isSystemLegal: true,
    fullContent: { en: '', bn: '' },
    sections: [],
  },
  contact: {
    slug: 'contact',
    title: { en: 'Contact', bn: 'যোগাযোগ' },
    subtitle: {
      en: 'Reach out to our editorial and support team.',
      bn: 'আমাদের সম্পাদকীয় ও সাপোর্ট টিমের সাথে যোগাযোগ করুন।',
    },
    lastUpdated: '',
    status: 'published',
    isSystemLegal: true,
    fullContent: { en: '', bn: '' },
    sections: [],
  },
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 'site-config-primary',
  status: 'published',
  updatedAt: '',
  branding: {
    siteName: { en: 'Zippy', bn: 'জিপি' },
    logoUrl: '/assets/aistudio/ZIPPY_Logo_247225f6.png',
    footerLogoUrl: '/assets/aistudio/ZIPPY_Logo_247225f6.png',
    heroBannerUrl: '',
    footerBannerUrl: '',
    authLoginImage: '',
    authSignupImage: '',
    authAltText: { en: 'Storybook reading illustration', bn: 'গল্পের বই পড়ার ইলাস্ট্রেশন' },
    faviconUrl: '',
    browserTitle: {
      en: 'Zippy — Admin Dashboard & Site Manager',
      bn: 'জিপি — অ্যাডমিন ড্যাশবোর্ড ও সাইট ম্যানেজার',
    },
  },
  navigation: {
    headerLinks: [
      { id: 'nav-stories', label: { en: 'Stories', bn: 'গল্প' }, href: '/catalog', visible: true },
      { id: 'nav-series', label: { en: 'Series', bn: 'সিরিজ' }, href: '/series', visible: true },
      { id: 'nav-blog', label: { en: 'Articles', bn: 'আর্টিকেল' }, href: '/blog', visible: true },
      { id: 'nav-activity-sheets', label: { en: 'Activity Sheet', bn: 'অ্যাক্টিভিটি শিট' }, href: '/activity-sheets', visible: true },
      { id: 'nav-about', label: { en: 'About', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
    ],
    footerExploreHeading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
    footerInfoHeading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
    footerExploreLinks: [
      { id: 'f-exp-home', label: { en: 'Home', bn: 'হোম' }, href: '/', visible: true },
      { id: 'f-exp-books', label: { en: 'Storybooks', bn: 'গল্পের বই' }, href: '/books', visible: true },
      { id: 'f-exp-series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' }, href: '/series', visible: true },
      { id: 'f-exp-blog', label: { en: 'Articles', bn: 'পড়ার কথা' }, href: '/blog', visible: true },
    ],
    footerInfoLinks: [
      { id: 'f-info-about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
      { id: 'f-info-privacy', label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' }, href: '/privacy', visible: true },
      { id: 'f-info-terms', label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' }, href: '/terms', visible: true },
      { id: 'f-info-4', label: { en: 'Contact', bn: 'যোগাযোগ' }, href: '/contact', visible: true },
    ],
    footerColumns: [
      {
        id: 'col-explore',
        heading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
        links: [
          { id: 'f-exp-home', label: { en: 'Home', bn: 'হোম' }, href: '/', visible: true },
          { id: 'f-exp-books', label: { en: 'Storybooks', bn: 'গল্পের বই' }, href: '/books', visible: true },
          { id: 'f-exp-series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' }, href: '/series', visible: true },
          { id: 'f-exp-blog', label: { en: 'Articles', bn: 'পড়ার কথা' }, href: '/blog', visible: true },
        ],
      },
      {
        id: 'col-legal',
        heading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
        links: [
          { id: 'f-info-about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
          { id: 'f-info-privacy', label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' }, href: '/privacy', visible: true },
          { id: 'f-info-terms', label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' }, href: '/terms', visible: true },
          { id: 'f-info-4', label: { en: 'Contact', bn: 'যোগাযোগ' }, href: '/contact', visible: true },
        ],
      },
    ],
  },
  theme: {
    light: DEFAULT_LIGHT_PALETTE,
    dark: DEFAULT_DARK_PALETTE,
    typography: DEFAULT_TYPOGRAPHY,
  },
  social: {
    communityHeading: { en: 'Watch & Follow', bn: 'দেখুন ও অনুসরণ করুন' },
    officialEmail: '',
    youtube: '',
    facebook: '',
    extraLinks: [],
  },
  heroSlides: [],
  pageSections: [
    {
      id: 'sec-home-hero',
      pageKey: 'home',
      sectionKey: 'hero_banner',
      label: { en: 'Home Hero Banner', bn: 'হোম হিরো ব্যানার' },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    },
    {
      id: 'sec-home-featured',
      pageKey: 'home',
      sectionKey: 'featured_stories',
      label: { en: 'Featured Stories Shelf', bn: 'নির্বাচিত গল্পের তাক' },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    },
    {
      id: 'sec-catalog-grid',
      pageKey: 'catalog',
      sectionKey: 'catalog_header',
      label: { en: 'Catalog Header & Filters', bn: 'ক্যাটালগ হেডার ও ফিল্টার' },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    },
    {
      id: 'sec-series-grid',
      pageKey: 'series',
      sectionKey: 'series_header',
      label: { en: 'Series Collection Header', bn: 'সিরিজ কালেকশন হেডার' },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    },
    {
      id: 'sec-blog-list',
      pageKey: 'blog',
      sectionKey: 'blog_header',
      label: { en: 'Articles Header', bn: 'আর্টিকেল হেডার' },
      heading: { en: '', bn: '' },
      subheading: { en: '', bn: '' },
      visible: true,
    },
  ],
  dynamicPages: DEFAULT_DYNAMIC_PAGES,
};
