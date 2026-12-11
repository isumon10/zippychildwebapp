import { ContentWorkflowMetadata, LocalizedText } from './book';

export interface SiteNavLink {
  id: string;
  href: string;
  label: LocalizedText;
  iconKey?: 'home' | 'books' | 'series' | 'blog' | 'activity' | 'link';
  visible?: boolean;
  openInNewTab?: boolean;
}

export interface FooterColumn {
  id: string;
  heading: LocalizedText;
  links: SiteNavLink[];
}

export interface SiteSocialLink {
  id: string;
  label: LocalizedText;
  url: string;
  enabled?: boolean;
}

export interface SiteThemePalette {
  primary: string;
  primaryHover: string;
  text: string;
  pageBg: string;
  sectionBg: string;
  cardBg: string;
  buttonBg: string;
  buttonText: string;
  secondaryButtonBg: string;
  secondaryButtonText: string;
  accentTeal: string;
  footerBg: string;
}

export type BanglaFontFamily =
  | 'Anek Bangla'
  | 'Hind Siliguri'
  | 'Noto Sans Bengali'
  | 'Baloo Da 2';

export type EnglishDisplayFontFamily =
  | 'Quicksand'
  | 'Fredoka'
  | 'Nunito'
  | 'Poppins'
  | 'Inter';

export type EnglishBodyFontFamily =
  | 'Nunito'
  | 'Quicksand'
  | 'Poppins'
  | 'Inter';

export interface SiteTypographyConfig {
  bnFont: BanglaFontFamily;
  enDisplayFont: EnglishDisplayFontFamily;
  enBodyFont: EnglishBodyFontFamily;
  headingWeight: '600' | '700' | '800';
  headingStyle: 'normal' | 'italic';
  headingTransform: 'none' | 'uppercase';
  headingScale: number;
  subtitleWeight: '400' | '500' | '600' | '700';
  subtitleStyle: 'normal' | 'italic';
  subtitleScale: number;
  bodyWeight: '400' | '500' | '600';
  bodyStyle: 'normal' | 'italic';
  bodyScale: number;
}

export interface SiteBrandingConfig {
  siteName: LocalizedText;
  browserTitle?: LocalizedText;
  faviconUrl?: string;
  logoUrl: string;
  footerLogoUrl: string;
  heroBannerUrl: string;
  footerBannerUrl: string;
  authLoginImage: string;
  authSignupImage: string;
  authAltText: LocalizedText;
}

export interface SiteNavigationConfig {
  headerLinks: SiteNavLink[];
  footerExploreHeading: LocalizedText;
  footerExploreLinks: SiteNavLink[];
  footerInfoHeading: LocalizedText;
  footerInfoLinks: SiteNavLink[];
  footerColumns: FooterColumn[];
}

export interface SiteSocialConfig {
  communityHeading: LocalizedText;
  officialEmail: string;
  youtube: {
    label: LocalizedText;
    url: string;
    enabled: boolean;
  };
  facebook: {
    label: LocalizedText;
    url: string;
    enabled: boolean;
  };
  extraLinks: SiteSocialLink[];
}

export interface HeroBannerSlide {
  id: string;
  visible: boolean;
  imageUrl: string;
  alt: LocalizedText;
  subtitle: LocalizedText;
  heading: LocalizedText;
  paragraph: LocalizedText;
  primaryCtaText: LocalizedText;
  primaryCtaHref: string;
  secondaryCtaText: LocalizedText;
  secondaryCtaHref: string;
}

export interface CustomContentBlock {
  id: string;
  heading: LocalizedText;
  body: LocalizedText;
  badge?: LocalizedText;
  ctaLabel?: LocalizedText;
  ctaHref?: string;
}

export interface FeatureCardBlock {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  buttonLabel: LocalizedText;
  action: 'books' | 'reader' | 'bedtime' | 'link';
  href: string;
}

export interface OfflineStepBlock {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface PolicySectionBlock {
  id: string;
  heading: LocalizedText;
  paragraphs: LocalizedText[];
}

export interface DynamicCmsSection {
  id: string;
  type: 'paragraph' | 'bullet_list' | 'faq_qa' | 'callout' | 'heading';
  heading?: LocalizedText;
  body?: LocalizedText;
  items?: LocalizedText[];
}

export interface DynamicCmsPage {
  slug: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  fullContent?: LocalizedText;
  lastUpdated?: string;
  sections: DynamicCmsSection[];
  isCustom?: boolean;
}

export type CmsPageKey =
  | 'landing'
  | 'catalog'
  | 'series'
  | 'bookDetail'
  | 'blog'
  | 'shelfProfile'
  | 'staticPages';

export interface SitePageSectionsConfig {
  landing: {
    hero: {
      visible: boolean;
      badgeIllustrated: LocalizedText;
      badgeSound: LocalizedText;
      badgeBedtime: LocalizedText;
    };
    continueReading: {
      visible: boolean;
      cheerfulGreeting: LocalizedText;
      title: LocalizedText;
      subtitle: LocalizedText;
      resumeBtn: LocalizedText;
    };
    myShelfPromo: {
      visible: boolean;
      eyebrow: LocalizedText;
      title: LocalizedText;
      subtitle: LocalizedText;
      primaryCta: LocalizedText;
      secondaryCta: LocalizedText;
    };
    features: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      viewAllBtn: LocalizedText;
      cards: FeatureCardBlock[];
    };
    offline: {
      visible: boolean;
      eyebrow: LocalizedText;
      title: LocalizedText;
      subtitle: LocalizedText;
      steps: OfflineStepBlock[];
    };
    latestBooks: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      viewAllBtn: LocalizedText;
      newBadge: LocalizedText;
      readStoryBtn: LocalizedText;
    };
    seriesShowcase: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      exploreSeriesBtn: LocalizedText;
    };
    storyTopics: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      allTopicsBadge: LocalizedText;
      categoryCtaBtn: LocalizedText;
    };
    screenTime: {
      visible: boolean;
      heading: LocalizedText;
      subtitle: LocalizedText;
      customBlocks: CustomContentBlock[];
    };
    blogTeaser: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      allArticlesBtn: LocalizedText;
      allCategoriesBadge: LocalizedText;
      readArticleBtn: LocalizedText;
    };
    footer: {
      visible: boolean;
    };
    customBlocks: CustomContentBlock[];
  };
  catalog: {
    header: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      searchPlaceholder: LocalizedText;
      allTopicsBadge: LocalizedText;
      mobileFilterBtn: LocalizedText;
    };
    grid: {
      visible: boolean;
      emptyTitle: LocalizedText;
      emptyBody: LocalizedText;
      resetFiltersBtn: LocalizedText;
    };
    customBlocks: CustomContentBlock[];
  };
  series: {
    header: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      allSeriesTab: LocalizedText;
    };
    list: {
      visible: boolean;
      singleSeriesHeading: LocalizedText;
      allSeriesHeading: LocalizedText;
      exploreSeriesBtn: LocalizedText;
      readStoryBtn: LocalizedText;
    };
    customBlocks: CustomContentBlock[];
  };
  bookDetail: {
    header: {
      visible: boolean;
      backToBooksBtn: LocalizedText;
      audioIncludedBadge: LocalizedText;
      illustratedStoryBadge: LocalizedText;
      minUnit: LocalizedText;
      pagesUnit: LocalizedText;
    };
    actions: {
      readStoryBtn: LocalizedText;
      addToShelfBtn: LocalizedText;
      savedToShelfBtn: LocalizedText;
    };
    related: {
      visible: boolean;
      sameSeriesTitle: LocalizedText;
      relatedStoriesTitle: LocalizedText;
    };
    customBlocks: CustomContentBlock[];
  };
  blog: {
    header: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      allCategoriesBadge: LocalizedText;
      readArticleBtn: LocalizedText;
    };
    detail: {
      visible: boolean;
      backToBlogBtn: LocalizedText;
      summaryHeading: LocalizedText;
      recommendedBooksHeading: LocalizedText;
      faqHeading: LocalizedText;
    };
    customBlocks: CustomContentBlock[];
  };
  shelfProfile: {
    myShelf: {
      visible: boolean;
      title: LocalizedText;
      offlineGuideText: LocalizedText;
      exploreBooksBtn: LocalizedText;
      saveToDeviceBtn: LocalizedText;
      readyOfflineBadge: LocalizedText;
      emptyTitle: LocalizedText;
      emptyBody: LocalizedText;
      loggedOutTitle: LocalizedText;
      loggedOutBody: LocalizedText;
    };
    profile: {
      visible: boolean;
      myProfileEyebrow: LocalizedText;
      myReadingTitle: LocalizedText;
      myReadingSubtitle: LocalizedText;
      continueReadingBtn: LocalizedText;
      readAgainBtn: LocalizedText;
      viewMyShelfBtn: LocalizedText;
      loggedOutTitle: LocalizedText;
      loggedOutBody: LocalizedText;
    };
    customBlocks: CustomContentBlock[];
  };
  staticPages: {
    about: {
      visible: boolean;
      eyebrow: LocalizedText;
      title: LocalizedText;
      paragraphs: LocalizedText[];
      primaryCta: LocalizedText;
      secondaryCta: LocalizedText;
      pillars: FeatureCardBlock[];
    };
    contact: {
      visible: boolean;
      title: LocalizedText;
      subtitle: LocalizedText;
      sendMessageBtn: LocalizedText;
      officialEmailHeading: LocalizedText;
      officialEmailDesc: LocalizedText;
      communityDesc: LocalizedText;
    };
    privacy: {
      visible: boolean;
      title: LocalizedText;
      lastUpdatedBadge: LocalizedText;
      sections: PolicySectionBlock[];
    };
    terms: {
      visible: boolean;
      title: LocalizedText;
      lastUpdatedBadge: LocalizedText;
      sections: PolicySectionBlock[];
    };
  };
}

export interface SiteCopyConfig {
  hero: {
    eyebrow: LocalizedText;
    title: LocalizedText;
    subtitle: LocalizedText;
    primaryCta: LocalizedText;
    secondaryCta: LocalizedText;
    badgeIllustrated: LocalizedText;
    badgeSound: LocalizedText;
    badgeBedtime: LocalizedText;
  };
  sections: {
    featureTitle: LocalizedText;
    featureSubtitle: LocalizedText;
    offlineEyebrow: LocalizedText;
    offlineTitle: LocalizedText;
    offlineSubtitle: LocalizedText;
    latestTitle: LocalizedText;
    latestSubtitle: LocalizedText;
    seriesTitle: LocalizedText;
    seriesSubtitle: LocalizedText;
    topicsTitle: LocalizedText;
    topicsSubtitle: LocalizedText;
    blogTitle: LocalizedText;
    blogSubtitle: LocalizedText;
  };
  footer: {
    tagline: LocalizedText;
    ctaStorybooks: LocalizedText;
    ctaArticles: LocalizedText;
    copyright: LocalizedText;
  };
  pages: {
    aboutEyebrow: LocalizedText;
    aboutTitle: LocalizedText;
    aboutP1: LocalizedText;
    aboutP2: LocalizedText;
    contactTitle: LocalizedText;
    contactSubtitle: LocalizedText;
    privacyTitle: LocalizedText;
    termsTitle: LocalizedText;
  };
}

export interface SiteThemeConfig {
  light: SiteThemePalette;
  dark: SiteThemePalette;
  typography: SiteTypographyConfig;
}

export interface SiteConfig extends ContentWorkflowMetadata {
  id: string;
  branding: SiteBrandingConfig;
  navigation: SiteNavigationConfig;
  social: SiteSocialConfig;
  theme: SiteThemeConfig;
  copy: SiteCopyConfig;
  heroSlides: HeroBannerSlide[];
  pageSections: SitePageSectionsConfig;
  dynamicPages: Record<string, DynamicCmsPage>;
}

export const BANGLA_FONT_OPTIONS: { value: BanglaFontFamily; label: string }[] = [
  { value: 'Anek Bangla', label: 'Anek Bangla (Default)' },
  { value: 'Hind Siliguri', label: 'Hind Siliguri' },
  { value: 'Noto Sans Bengali', label: 'Noto Sans Bengali' },
  { value: 'Baloo Da 2', label: 'Baloo Da 2' },
];

export const ENGLISH_DISPLAY_FONT_OPTIONS: {
  value: EnglishDisplayFontFamily;
  label: string;
}[] = [
  { value: 'Quicksand', label: 'Quicksand (Default)' },
  { value: 'Fredoka', label: 'Fredoka' },
  { value: 'Nunito', label: 'Nunito' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Inter', label: 'Inter' },
];

export const ENGLISH_BODY_FONT_OPTIONS: {
  value: EnglishBodyFontFamily;
  label: string;
}[] = [
  { value: 'Nunito', label: 'Nunito (Default)' },
  { value: 'Quicksand', label: 'Quicksand' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Inter', label: 'Inter' },
];

export const DEFAULT_LOGO_URL = '/assets/aistudio/ZIPPY_Logo_247225f6.png';
export const DEFAULT_FOOTER_LOGO_URL = '/assets/aistudio/zippy-logo-white_fcb10ab4.png';
export const DEFAULT_HERO_BANNER_URL = '/assets/aistudio/hero-banner_17f13bbd.png';
export const DEFAULT_FOOTER_BANNER_URL =
  '/assets/aistudio/Zippy_s_Cozy_Moonlit_Bedtime_2156cfd2.png';
export const DEFAULT_AUTH_POPUP_IMAGE_URL = '';
export const DEFAULT_AUTH_POPUP_ALT: LocalizedText = {
  en: 'Zippy holding an open picture book and welcoming you',
  bn: 'হাতে গল্পের বই নিয়ে জিপ্পি আপনাকে স্বাগত জানাচ্ছে',
};

export const DEFAULT_THEME_CONFIG: SiteThemeConfig = {
  light: {
    primary: '#FF5D1E',
    primaryHover: '#E54E12',
    text: '#331103',
    pageBg: '#FAF7EE',
    sectionBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    buttonBg: '#FF5D1E',
    buttonText: '#331103',
    secondaryButtonBg: '#FFFFFF',
    secondaryButtonText: '#331103',
    accentTeal: '#0D6E66',
    footerBg: '#FF5D1E',
  },
  dark: {
    primary: '#FF5D1E',
    primaryHover: '#FF8E5E',
    text: '#F1F5F9',
    pageBg: '#0F172A',
    sectionBg: '#111A2E',
    cardBg: '#162038',
    buttonBg: '#FF5D1E',
    buttonText: '#331103',
    secondaryButtonBg: '#1E293B',
    secondaryButtonText: '#F1F5F9',
    accentTeal: '#5EEAD4',
    footerBg: '#B83B0B',
  },
  typography: {
    bnFont: 'Anek Bangla',
    enDisplayFont: 'Quicksand',
    enBodyFont: 'Nunito',
    headingWeight: '700',
    headingStyle: 'normal',
    headingTransform: 'none',
    headingScale: 1,
    subtitleWeight: '600',
    subtitleStyle: 'normal',
    subtitleScale: 1,
    bodyWeight: '400',
    bodyStyle: 'normal',
    bodyScale: 1,
  },
};

export function createDefaultSiteConfig(): SiteConfig {
  const heroEyebrow: LocalizedText = {
    en: 'Picture Books for Ages 2–8',
    bn: '২ থেকে ৮ বছরের শিশুদের জন্য',
  };
  const heroTitle: LocalizedText = {
    en: 'Read Stories, Listen Together, and Spend Time with Your Child.',
    bn: 'বাচ্চার সাথে গল্প পড়ুন, শুনুন এবং সময় কাটান।',
  };
  const heroSubtitle: LocalizedText = {
    en: 'Explore fun, beautifully illustrated stories in Bangla and English, filled with moral lessons and Islamic values. Read together or listen to the stories.',
    bn: 'বাংলা ও ইংরেজিতে মজার, শিক্ষণীয় ও ইসলামি মূল্যবোধভিত্তিক ছবির গল্পের বই। নিজেরা পড়ুন অথবা বাচ্চাদের পড়ে শোনান।',
  };
  const heroPrimaryCta: LocalizedText = { en: 'Explore Storybooks', bn: 'গল্পের বই দেখুন' };
  const heroSecondaryCta: LocalizedText = { en: 'Read Articles', bn: 'পড়ার কথা পড়ুন' };

  const aboutP1: LocalizedText = { en: '', bn: '' };
  const aboutP2: LocalizedText = { en: '', bn: '' };

  return {
    id: 'site-config',
    status: 'published',
    reviewNote: null,
    branding: {
      siteName: { en: 'Zippy', bn: 'জিপি' },
      browserTitle: {
        en: "Zippy — Children's Picture Stories & Interactive Read-Aloud",
        bn: 'জিপি — শিশুদের ছবির গল্প ও অডিও',
      },
      faviconUrl: '/icon.svg',
      logoUrl: DEFAULT_LOGO_URL,
      footerLogoUrl: DEFAULT_FOOTER_LOGO_URL,
      heroBannerUrl: DEFAULT_HERO_BANNER_URL,
      footerBannerUrl: DEFAULT_FOOTER_BANNER_URL,
      authLoginImage: DEFAULT_AUTH_POPUP_IMAGE_URL,
      authSignupImage: DEFAULT_AUTH_POPUP_IMAGE_URL,
      authAltText: { ...DEFAULT_AUTH_POPUP_ALT },
    },
    navigation: {
      headerLinks: [
        { id: 'nav-home', href: '/', label: { en: 'Home', bn: 'হোম' }, iconKey: 'home' },
        {
          id: 'nav-books',
          href: '/books',
          label: { en: 'Explore Books', bn: 'গল্পের বই' },
          iconKey: 'books',
        },
        {
          id: 'nav-series',
          href: '/series',
          label: { en: 'Story Series', bn: 'গল্পের সিরিজ' },
          iconKey: 'series',
        },
        {
          id: 'nav-blog',
          href: '/blog',
          label: { en: 'Articles', bn: 'পড়ার কথা' },
          iconKey: 'blog',
        },
        {
          id: 'nav-activity-sheets',
          href: '/activity-sheets',
          label: { en: 'Activity Sheet', bn: 'অ্যাক্টিভিটি শিট' },
          iconKey: 'activity',
        },
      ],
      footerExploreHeading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
      footerExploreLinks: [
        { id: 'f-exp-home', href: '/', label: { en: 'Home', bn: 'হোম' } },
        { id: 'f-exp-books', href: '/books', label: { en: 'Storybooks', bn: 'গল্পের বই' } },
        { id: 'f-exp-series', href: '/series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' } },
        { id: 'f-exp-blog', href: '/blog', label: { en: 'Articles', bn: 'পড়ার কথা' } },
      ],
      footerInfoHeading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
      footerInfoLinks: [
        { id: 'f-info-about', href: '/about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' } },
        {
          id: 'f-info-privacy',
          href: '/privacy',
          label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
        },
        {
          id: 'f-info-terms',
          href: '/terms',
          label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' },
        },
        { id: 'f-info-contact', href: '/contact', label: { en: 'Contact', bn: 'যোগাযোগ' } },
      ],
      footerColumns: [
        {
          id: 'col-explore',
          heading: { en: 'Explore', bn: 'ঘুরে দেখুন' },
          links: [
            { id: 'f-exp-home', href: '/', label: { en: 'Home', bn: 'হোম' } },
            { id: 'f-exp-books', href: '/books', label: { en: 'Storybooks', bn: 'গল্পের বই' } },
            { id: 'f-exp-series', href: '/series', label: { en: 'Story Series', bn: 'গল্পের সিরিজ' } },
            { id: 'f-exp-blog', href: '/blog', label: { en: 'Articles', bn: 'পড়ার কথা' } },
          ],
        },
        {
          id: 'col-information',
          heading: { en: 'Information', bn: 'তথ্য ও সহায়তা' },
          links: [
            { id: 'f-info-about', href: '/about', label: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' } },
            { id: 'f-info-privacy', href: '/privacy', label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' } },
            { id: 'f-info-terms', href: '/terms', label: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' } },
            { id: 'f-info-contact', href: '/contact', label: { en: 'Contact', bn: 'যোগাযোগ' } },
          ],
        },
      ],
    },
    social: {
      communityHeading: { en: 'Watch & Follow', bn: 'যুক্ত থাকুন' },
      officialEmail: 'hello@zippystorybooks.com',
      youtube: {
        label: { en: 'YouTube Channel', bn: 'ইউটিউব চ্যানেল' },
        url: 'https://www.youtube.com/@zippystorybooks',
        enabled: true,
      },
      facebook: {
        label: { en: 'Facebook Page', bn: 'ফেসবুক পেজ' },
        url: 'https://www.facebook.com/zippystorybooks',
        enabled: true,
      },
      extraLinks: [],
    },
    theme: {
      light: { ...DEFAULT_THEME_CONFIG.light },
      dark: { ...DEFAULT_THEME_CONFIG.dark },
      typography: { ...DEFAULT_THEME_CONFIG.typography },
    },
    copy: {
      hero: {
        eyebrow: { ...heroEyebrow },
        title: { ...heroTitle },
        subtitle: { ...heroSubtitle },
        primaryCta: { ...heroPrimaryCta },
        secondaryCta: { ...heroSecondaryCta },
        badgeIllustrated: { en: 'Story Illustrations', bn: 'গল্পের ছবি' },
        badgeSound: { en: 'Story Audio', bn: 'গল্পের অডিও' },
        badgeBedtime: { en: 'Dark Mode', bn: 'ডার্ক মোড' },
      },
      sections: {
        featureTitle: {
          en: 'Read Stories and Listen Together',
          bn: 'বাচ্চার সঙ্গে গল্প পড়ুন, গল্প শুনুন',
        },
        featureSubtitle: {
          en: 'Choose Bangla or English, read with your child, explore the illustrations, or listen to the stories together.',
          bn: 'বই খুলে বাংলা বা ইংরেজি বেছে নিন। বাচ্চার সঙ্গে পড়ুন, ছবি দেখিয়ে কথা বলুন, অথবা গল্প শুনুন।',
        },
        offlineEyebrow: { en: 'How My Shelf Works', bn: 'মাই শেলফ কীভাবে কাজ করে' },
        offlineTitle: {
          en: 'Read Your Favorite Stories Offline',
          bn: 'ইন্টারনেট ছাড়াও পড়ুন পছন্দের গল্প',
        },
        offlineSubtitle: {
          en: 'Save your favorite books to My Shelf. Once saved, you can read them on that device even without an internet connection.',
          bn: 'পছন্দের বই মাই শেলফে রাখুন। একবার সংরক্ষণ করলে ইন্টারনেট ছাড়াও সেই ডিভাইসে বইটি পড়তে পারবেন।',
        },
        latestTitle: {
          en: 'Find a Story to Enjoy Together',
          bn: 'খুঁজে নিন একসাথে উপভোগ করার মতো গল্প',
        },
        latestSubtitle: {
          en: 'Discover new stories and choose a book by its cover.',
          bn: 'নতুন নতুন গল্প খুঁজুন এবং প্রচ্ছদ দেখে পছন্দের বই বেছে নিন।',
        },
        seriesTitle: {
          en: 'Explore More Stories in a Series',
          bn: 'একই সিরিজের আরও গল্প দেখুন',
        },
        seriesSubtitle: {
          en: 'Discover books grouped around the same story world or characters.',
          bn: 'একই গল্পের জগৎ বা চরিত্র নিয়ে সাজানো সিরিজের বইগুলো ঘুরে দেখুন।',
        },
        topicsTitle: {
          en: 'What Kind of Stories Would You Like to Explore?',
          bn: 'কোন ধরনের গল্প ঘুরে দেখতে চান?',
        },
        topicsSubtitle: {
          en: 'Discover stories on different topics and find something your child will enjoy.',
          bn: 'নানা বিষয়ের গল্প থেকে আপনার শিশুর পছন্দের গল্পটি বেছে নিন।',
        },
        blogTitle: {
          en: 'Learn More About Raising and Growing Together',
          bn: 'শিশুদের বেড়ে ওঠা ও অভিভাবকত্ব নিয়ে জানুন',
        },
        blogSubtitle: {
          en: 'Simple and helpful articles for parents on child development, learning, play, and everyday parenting.',
          bn: 'শিশুর বিকাশ, শেখা, খেলাধুলা ও দৈনন্দিন অভিভাবকত্ব নিয়ে সহজ ও দরকারি লেখা।',
        },
      },
      footer: {
        tagline: {
          en: 'Picture storybooks for children in Bangla and English. Read together, explore the illustrations, or listen to stories in a human voice.',
          bn: 'বাংলা ও ইংরেজিতে শিশুদের জন্য ছবির গল্পের বই। একসাথে পড়ুন, ছবি দেখুন, বা মানুষের কণ্ঠে গল্প শুনুন।',
        },
        ctaStorybooks: { en: 'Explore Storybooks', bn: 'গল্পের বই দেখুন' },
        ctaArticles: { en: 'Read Articles', bn: 'পড়ার কথা পড়ুন' },
        copyright: {
          en: '© 2026 Zippy. All rights reserved.',
          bn: '© ২০২৬ জিপি। সর্বস্বত্ব সংরক্ষিত।',
        },
      },
      pages: {
        aboutEyebrow: {
          en: 'Bilingual Storytime for Ages 2–8',
          bn: '২ থেকে ৮ বছরের শিশুদের জন্য',
        },
        aboutTitle: { en: 'About Zippy Storybooks', bn: 'আমাদের সম্পর্কে' },
        aboutP1: { ...aboutP1 },
        aboutP2: { ...aboutP2 },
        contactTitle: { en: 'Contact Us', bn: 'যোগাযোগ করুন' },
        contactSubtitle: {
          en: 'Have a story idea, school library question, or feedback for our team? Send us a message below.',
          bn: 'নতুন গল্পের পরামর্শ, স্কুল লাইব্রেরি বা কোনো সহায়তার জন্য নিচের ফর্মের মাধ্যমে আমাদের লিখুন।',
        },
        privacyTitle: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
        termsTitle: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' },
      },
    },
    heroSlides: [
      {
        id: 'hero-slide-1',
        visible: true,
        imageUrl: DEFAULT_HERO_BANNER_URL,
        alt: {
          en: 'Zippy reading a storybook outdoors in a sunny meadow',
          bn: 'রোদঝলমল মাঠে বসে গল্পের বই পড়ছে জিপি',
        },
        subtitle: { ...heroEyebrow },
        heading: { ...heroTitle },
        paragraph: { ...heroSubtitle },
        primaryCtaText: { ...heroPrimaryCta },
        primaryCtaHref: '/books',
        secondaryCtaText: { ...heroSecondaryCta },
        secondaryCtaHref: '/blog',
      },
    ],
    pageSections: {
      landing: {
        hero: {
          visible: true,
          badgeIllustrated: { en: 'Story Illustrations', bn: 'গল্পের ছবি' },
          badgeSound: { en: 'Story Audio', bn: 'গল্পের অডিও' },
          badgeBedtime: { en: 'Dark Mode', bn: 'ডার্ক মোড' },
        },
        continueReading: {
          visible: true,
          cheerfulGreeting: { en: 'Good to see you,', bn: 'আবারও স্বাগতম,' },
          title: { en: 'Continue Your Story', bn: 'আগের গল্পটি পড়া চালিয়ে যান' },
          subtitle: {
            en: 'Pick up right where you left off and continue reading from the last page.',
            bn: 'গতবার যে পাতায় পড়া থেমেছিল, বইটি সেখান থেকেই খুলবে।',
          },
          resumeBtn: { en: 'Continue Reading', bn: 'পড়া চালিয়ে যান' },
        },
        myShelfPromo: {
          visible: false,
          eyebrow: { en: 'Offline Family Library', bn: 'অফলাইন পারিবারিক লাইব্রেরি' },
          title: {
            en: 'Keep Up to 10 Favorite Books Ready Offline',
            bn: 'প্রিয় ১০টি বই রাখুন হাতের মুঠোয়',
          },
          subtitle: {
            en: 'Save your child’s favorite Bangla and English editions to My Shelf and read anywhere without internet.',
            bn: 'বাংলা বা ইংরেজি পছন্দের বইগুলো মাই শেলফে সংরক্ষণ করুন এবং ইন্টারনেট ছাড়াই যেকোনো সময় পড়ুন।',
          },
          primaryCta: { en: 'Open My Shelf', bn: 'মাই শেলফ দেখুন' },
          secondaryCta: { en: 'Browse Storybooks', bn: 'গল্পের বই দেখুন' },
        },
        features: {
          visible: true,
          title: {
            en: 'Read Stories and Listen Together',
            bn: 'বাচ্চার সঙ্গে গল্প পড়ুন, গল্প শুনুন',
          },
          subtitle: {
            en: 'Choose Bangla or English, read with your child, explore the illustrations, or listen to the stories together.',
            bn: 'বই খুলে বাংলা বা ইংরেজি বেছে নিন। বাচ্চার সঙ্গে পড়ুন, ছবি দেখিয়ে কথা বলুন, অথবা গল্প শুনুন।',
          },
          viewAllBtn: { en: 'Explore All Storybooks', bn: 'সব গল্প দেখুন' },
          cards: [
            {
              id: 'feat-1',
              title: {
                en: 'Explore Pictures and Talk About the Story',
                bn: 'ছবি দেখুন, গল্প নিয়ে কথা বলুন',
              },
              description: {
                en: 'Explore the illustrations together. Ask your child what they see in the pictures or what they think might happen next.',
                bn: 'গল্পের ছবিগুলো একসঙ্গে দেখুন। বাচ্চাকে জিজ্ঞেস করুন, ছবিতে কী দেখছে বা গল্পে এরপর কী হতে পারে।',
              },
              buttonLabel: { en: 'Explore Storybooks', bn: 'গল্পের বই দেখুন' },
              action: 'books',
              href: '/books',
            },
            {
              id: 'feat-2',
              title: {
                en: 'Read Along or Listen to Stories',
                bn: 'গল্প পড়ুন, অথবা শুনুন',
              },
              description: {
                en: 'Your child can explore the book while listening to the story. Choose Bangla or English and turn the audio on or off whenever you like.',
                bn: 'বাচ্চা বই দেখবে, আর গল্প শুনবে। বাংলা বা ইংরেজি বেছে নিয়ে অডিও চালু বা বন্ধ করতে পারবেন।',
              },
              buttonLabel: { en: 'Read Story', bn: 'গল্প পড়ুন' },
              action: 'reader',
              href: '/books',
            },
            {
              id: 'feat-3',
              title: {
                en: 'Read at Night with Dark Mode',
                bn: 'রাতে পড়ুন ডার্ক মোডে',
              },
              description: {
                en: 'Turn on Dark Mode when reading at night. Switch the screen from a bright white background to a darker appearance.',
                bn: 'রাতে গল্প পড়ার সময় ডার্ক মোড চালু করুন। স্ক্রিনের সাদা ব্যাকগ্রাউন্ড বদলে গাঢ় রঙে পড়ুন।',
              },
              buttonLabel: { en: 'Toggle Dark Mode', bn: 'ডার্ক মোড চালু করুন' },
              action: 'bedtime',
              href: '/',
            },
          ],
        },
        offline: {
          visible: true,
          eyebrow: { en: 'How My Shelf Works', bn: 'মাই শেলফ কীভাবে কাজ করে' },
          title: {
            en: 'Read Your Favorite Stories Offline',
            bn: 'ইন্টারনেট ছাড়াও পড়ুন পছন্দের গল্প',
          },
          subtitle: {
            en: 'Save your favorite books to My Shelf. Once saved, you can read them on that device even without an internet connection.',
            bn: 'পছন্দের বই মাই শেলফে রাখুন। একবার সংরক্ষণ করলে ইন্টারনেট ছাড়াও সেই ডিভাইসে বইটি পড়তে পারবেন।',
          },
          steps: [
            {
              id: 'off-1',
              title: { en: 'Log In to Your Account', bn: 'লগইন করুন' },
              description: {
                en: 'You need to log in to your account to use My Shelf.',
                bn: 'মাই শেলফ ব্যবহার করতে আপনার অ্যাকাউন্টে লগইন করতে হবে।',
              },
            },
            {
              id: 'off-2',
              title: { en: 'Save Books on Your Device', bn: 'নিজের ডিভাইসে বই রাখুন' },
              description: {
                en: 'Books can be read offline only on the phone or tablet where they were saved.',
                bn: 'যে ফোন বা ট্যাবলেটে বই রাখবেন, বইটি সেই ডিভাইসেই পড়তে পারবেন।',
              },
            },
            {
              id: 'off-3',
              title: { en: 'Save Up to 10 Books', bn: 'সর্বোচ্চ ১০টি বই রাখুন' },
              description: {
                en: 'You can save up to 10 books to My Shelf per account.',
                bn: 'এক অ্যাকাউন্টে সর্বোচ্চ ১০টি বই মাই শেলফে রাখা যাবে।',
              },
            },
            {
              id: 'off-4',
              title: {
                en: 'Connect to the Internet Once Every 30 Days',
                bn: '৩০ দিনে একবার ইন্টারনেটে যুক্ত হন',
              },
              description: {
                en: 'To continue reading your saved books offline, connect your device to the internet at least once every 30 days.',
                bn: 'অফলাইনে বই পড়া চালিয়ে যেতে প্রতি ৩০ দিনের মধ্যে অন্তত একবার ইন্টারনেটে যুক্ত হতে হবে।',
              },
            },
          ],
        },
        latestBooks: {
          visible: true,
          title: {
            en: 'Find a Story to Enjoy Together',
            bn: 'খুঁজে নিন একসাথে উপভোগ করার মতো গল্প',
          },
          subtitle: {
            en: 'Discover new stories and choose a book by its cover.',
            bn: 'নতুন নতুন গল্প খুঁজুন এবং প্রচ্ছদ দেখে পছন্দের বই বেছে নিন।',
          },
          viewAllBtn: { en: 'Explore All Storybooks', bn: 'সব গল্প দেখুন' },
          newBadge: { en: 'New', bn: 'নতুন' },
          readStoryBtn: { en: 'Read Story', bn: 'গল্প পড়ুন' },
        },
        seriesShowcase: {
          visible: true,
          title: {
            en: 'Explore More Stories in a Series',
            bn: 'একই সিরিজের আরও গল্প দেখুন',
          },
          subtitle: {
            en: 'Discover books grouped around the same story world or characters.',
            bn: 'একই গল্পের জগৎ বা চরিত্র নিয়ে সাজানো সিরিজের বইগুলো ঘুরে দেখুন।',
          },
          exploreSeriesBtn: { en: 'Explore Series', bn: 'সিরিজ দেখুন' },
        },
        storyTopics: {
          visible: true,
          title: {
            en: 'What Kind of Stories Would You Like to Explore?',
            bn: 'কোন ধরনের গল্প ঘুরে দেখতে চান?',
          },
          subtitle: {
            en: 'Discover stories on different topics and find something your child will enjoy.',
            bn: 'নানা বিষয়ের গল্প থেকে আপনার শিশুর পছন্দের গল্পটি বেছে নিন।',
          },
          allTopicsBadge: { en: 'All Topics', bn: 'সব বিষয়' },
          categoryCtaBtn: { en: 'Explore Stories', bn: 'গল্পগুলো দেখুন' },
        },
        screenTime: {
          visible: true,
          heading: {
            en: 'Calm Screen Time Built Around Storytime',
            bn: 'শান্ত ও অর্থবহ স্ক্রিন টাইম—গল্পের সাথে',
          },
          subtitle: {
            en: 'Thoughtful illustrations, optional gentle voice narration, and dark mode designed to protect young eyes.',
            bn: 'মসৃণ ছবি, মানুষের কণ্ঠে গল্প ও রাতের ডার্ক মোড—শিশুর চোখের আরামের কথা ভেবেই তৈরি।',
          },
          customBlocks: [],
        },
        blogTeaser: {
          visible: true,
          title: {
            en: 'Learn More About Raising and Growing Together',
            bn: 'শিশুদের বেড়ে ওঠা ও অভিভাবকত্ব নিয়ে জানুন',
          },
          subtitle: {
            en: 'Simple and helpful articles for parents on child development, learning, play, and everyday parenting.',
            bn: 'শিশুর বিকাশ, শেখা, খেলাধুলা ও দৈনন্দিন অভিভাবকত্ব নিয়ে সহজ ও দরকারি লেখা।',
          },
          allArticlesBtn: { en: 'Explore All Articles', bn: 'সব আর্টিকেল পড়ুন' },
          allCategoriesBadge: { en: 'All Categories', bn: 'সব বিভাগ' },
          readArticleBtn: { en: 'Read article', bn: 'আর্টিকেল পড়ুন' },
        },
        footer: {
          visible: true,
        },
        customBlocks: [],
      },
      catalog: {
        header: {
          visible: true,
          title: { en: 'Explore Picture Books', bn: 'গল্পের ভুবন ঘুরে দেখুন' },
          subtitle: {
            en: 'Browse by story topic or language—enjoy gentle voice read-alouds and illustrated tales.',
            bn: 'গল্পের বিষয় বা ভাষা অনুযায়ী বেছে নিন—বাংলা ও ইংরেজি ছবির গল্প আর অডিও শুনুন একসাথে।',
          },
          searchPlaceholder: {
            en: 'Search by story title, author, or theme...',
            bn: 'গল্পের নাম, লেখক বা বিষয় দিয়ে খুঁজুন...',
          },
          allTopicsBadge: { en: 'All Topics', bn: 'সব বিষয়' },
          mobileFilterBtn: { en: 'Filter', bn: 'ফিল্টার' },
        },
        grid: {
          visible: true,
          emptyTitle: {
            en: 'Even Zippy could not spot that book.',
            bn: 'জিপি খুঁজেও এই নামে কোনো বই পেল না।',
          },
          emptyBody: {
            en: 'Try another keyword or clear your filters to browse every story on the shelf.',
            bn: 'অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা ফিল্টার সরিয়ে সব গল্প দেখুন।',
          },
          resetFiltersBtn: { en: 'Show All Stories', bn: 'সব গল্প দেখুন' },
        },
        customBlocks: [],
      },
      series: {
        header: {
          visible: true,
          title: { en: 'Story Series', bn: 'গল্পের সিরিজ' },
          subtitle: {
            en: 'Browse our story collections by mood, setting, and favorite characters',
            bn: 'একই চরিত্র বা গল্পের জগতের সবগুলো বই একসাথে খুঁজে নিন',
          },
          allSeriesTab: { en: 'All Series', bn: 'সব সিরিজ' },
        },
        list: {
          visible: true,
          singleSeriesHeading: { en: 'Books in This Series', bn: 'এই সিরিজের বইয়ের তালিকা' },
          allSeriesHeading: { en: 'All Series Storybooks', bn: 'সিরিজ অনুযায়ী সব গল্পের বই' },
          exploreSeriesBtn: { en: 'Explore Series', bn: 'সিরিজ দেখুন' },
          readStoryBtn: { en: 'Read Story', bn: 'গল্প পড়ুন' },
        },
        customBlocks: [],
      },
      bookDetail: {
        header: {
          visible: true,
          backToBooksBtn: { en: 'Back to Books', bn: 'সব গল্পে ফিরে যান' },
          audioIncludedBadge: { en: 'Audio Included', bn: 'অডিওসহ' },
          illustratedStoryBadge: { en: 'Illustrated Story', bn: 'সচিত্র গল্প' },
          minUnit: { en: 'min', bn: 'মিনিট' },
          pagesUnit: { en: 'pages', bn: 'পৃষ্ঠা' },
        },
        actions: {
          readStoryBtn: { en: 'Read Story', bn: 'গল্প পড়ুন' },
          addToShelfBtn: { en: 'Add to My Shelf', bn: 'মাই শেলফে রাখুন' },
          savedToShelfBtn: { en: 'Saved to My Shelf ✓', bn: 'মাই শেলফে রাখা হয়েছে ✓' },
        },
        related: {
          visible: true,
          sameSeriesTitle: { en: 'More from This Series', bn: 'এই সিরিজের আরও বই' },
          relatedStoriesTitle: { en: 'Related Stories', bn: 'আরও কিছু গল্প' },
        },
        customBlocks: [],
      },
      blog: {
        header: {
          visible: true,
          title: {
            en: 'Learn More About Raising and Growing Together',
            bn: 'শিশুদের বেড়ে ওঠা ও অভিভাবকত্ব নিয়ে জানুন',
          },
          subtitle: {
            en: 'Simple and helpful articles for parents on child development, learning, play, and everyday parenting.',
            bn: 'শিশুর বিকাশ, শেখা, খেলাধুলা ও দৈনন্দিন অভিভাবকত্ব নিয়ে সহজ ও দরকারি লেখা।',
          },
          allCategoriesBadge: { en: 'All Categories', bn: 'সব বিভাগ' },
          readArticleBtn: { en: 'Read article', bn: 'আর্টিকেল পড়ুন' },
        },
        detail: {
          visible: true,
          backToBlogBtn: { en: 'Back to Articles', bn: 'সব আর্টিকেলে ফিরুন' },
          summaryHeading: { en: '90-Second Summary', bn: '৯০ সেকেন্ডে সারকথা' },
          recommendedBooksHeading: {
            en: 'Recommended Storybooks to Read Together',
            bn: 'এই লেখার সাথে মিল রেখে পড়ার মতো বই',
          },
          faqHeading: {
            en: 'Frequently Asked Questions',
            bn: 'সাধারণ জিজ্ঞাসা (FAQ)',
          },
        },
        customBlocks: [],
      },
      shelfProfile: {
        myShelf: {
          visible: true,
          title: { en: 'My Shelf', bn: 'মাই শেলফ' },
          offlineGuideText: {
            en: 'Books saved to your device can be read and listened to without internet.',
            bn: 'ডিভাইসে সংরক্ষিত বইগুলো ইন্টারনেট ছাড়াই পড়া ও শোনা যাবে।',
          },
          exploreBooksBtn: { en: 'Explore Books', bn: 'আরও বই খুঁজুন' },
          saveToDeviceBtn: { en: 'Save to Device', bn: 'ডিভাইসে রাখুন' },
          readyOfflineBadge: { en: 'Ready Offline ✓', bn: 'অফলাইনে প্রস্তুত ✓' },
          emptyTitle: { en: 'Your My Shelf is empty', bn: 'আপনার মাই শেলফ এখনো খালি' },
          emptyBody: {
            en: 'Open any storybook and tap "Add to My Shelf" to keep up to 10 book editions ready for offline reading and listening.',
            bn: 'ইন্টারনেট ছাড়াই গল্প পড়া ও শোনার জন্য যেকোনো গল্পের বই থেকে "মাই শেলফে রাখুন" বাটনে ট্যাপ করুন। সর্বোচ্চ ১০টি বই-ভাষা সংস্করণ সংরক্ষণ করা যাবে।',
          },
          loggedOutTitle: {
            en: 'Sign in to open My Shelf',
            bn: 'মাই শেলফ ব্যবহার করতে লগইন করুন',
          },
          loggedOutBody: {
            en: 'Save up to 10 favorite storybooks to read and listen offline—even without an internet connection.',
            bn: 'ইন্টারনেট ছাড়াই গল্পের বই ও অডিও পড়া ও শোনার জন্য আপনার পছন্দের ১০টি বই মাই শেলফে সংরক্ষণ করুন।',
          },
        },
        profile: {
          visible: true,
          myProfileEyebrow: { en: 'My Profile', bn: 'আমার প্রোফাইল' },
          myReadingTitle: { en: 'My Reading', bn: 'আমার পড়া' },
          myReadingSubtitle: {
            en: 'All storybooks you have started reading (added once you reach Page 2)',
            bn: 'আপনার পড়া সব বইয়ের তালিকা (ন্যূনতম ২য় পৃষ্ঠায় গেলে এখানে যুক্ত হয়)',
          },
          continueReadingBtn: { en: 'Continue Reading', bn: 'পড়া চালিয়ে যান' },
          readAgainBtn: { en: 'Read Again', bn: 'আবার পড়ুন' },
          viewMyShelfBtn: { en: 'View My Shelf', bn: 'মাই শেলফ দেখুন' },
          loggedOutTitle: {
            en: 'Sign in to view My Profile',
            bn: 'আপনার প্রোফাইল দেখতে লগইন করুন',
          },
          loggedOutBody: {
            en: 'Sign in to view your reading history, saved shelf, and account settings.',
            bn: 'আপনার পড়া গল্প, অগ্রগতি, শেলফ এবং অ্যাকাউন্ট সেটিংস দেখতে অনুগ্রহ করে লগইন করুন।',
          },
        },
        customBlocks: [],
      },
      staticPages: {
        about: {
          visible: true,
          eyebrow: { en: '', bn: '' },
          title: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' },
          paragraphs: [],
          primaryCta: { ...heroPrimaryCta },
          secondaryCta: { ...heroSecondaryCta },
          pillars: [],
        },
        contact: {
          visible: true,
          title: { en: 'Contact Us', bn: 'যোগাযোগ করুন' },
          subtitle: { en: '', bn: '' },
          sendMessageBtn: { en: 'Send Message', bn: 'বার্তা পাঠান' },
          officialEmailHeading: { en: 'Official Email', bn: 'সরাসরি ইমেইল' },
          officialEmailDesc: { en: '', bn: '' },
          communityDesc: { en: '', bn: '' },
        },
        privacy: {
          visible: true,
          title: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
          lastUpdatedBadge: { en: '', bn: '' },
          sections: [],
        },
        terms: {
          visible: true,
          title: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' },
          lastUpdatedBadge: { en: '', bn: '' },
          sections: [],
        },
      },
    },
    dynamicPages: {
      about: {
        slug: 'about',
        title: { en: 'About Zippy', bn: 'আমাদের সম্পর্কে' },
        subtitle: { en: '', bn: '' },
        fullContent: { en: '', bn: '' },
        lastUpdated: '',
        sections: [],
      },
      privacy: {
        slug: 'privacy',
        title: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
        subtitle: { en: '', bn: '' },
        fullContent: { en: '', bn: '' },
        lastUpdated: '',
        sections: [],
      },
      terms: {
        slug: 'terms',
        title: { en: 'Terms of Use', bn: 'ব্যবহারের শর্তাবলি' },
        subtitle: { en: '', bn: '' },
        fullContent: { en: '', bn: '' },
        lastUpdated: '',
        sections: [],
      },
      contact: {
        slug: 'contact',
        title: { en: 'Contact', bn: 'যোগাযোগ' },
        subtitle: { en: '', bn: '' },
        fullContent: { en: '', bn: '' },
        lastUpdated: '',
        sections: [],
      },
      faq: {
        slug: 'faq',
        title: { en: 'FAQ', bn: 'সাধারণ জিজ্ঞাসা' },
        subtitle: { en: '', bn: '' },
        fullContent: { en: '', bn: '' },
        lastUpdated: '',
        sections: [],
      },
    },
  };
}

export const DEFAULT_SITE_CONFIG: SiteConfig = createDefaultSiteConfig();
