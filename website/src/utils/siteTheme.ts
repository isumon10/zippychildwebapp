import { Language } from '../types/book';
import { DEFAULT_THEME_CONFIG, SiteConfig } from '../types/siteConfig';
import { apiUrl } from './api';

export function applySiteThemeToDocument(
  siteConfig: SiteConfig,
  bedtimeMode: boolean,
  language: Language = 'en'
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const palette = bedtimeMode ? siteConfig.theme.dark : siteConfig.theme.light;
  const typo = siteConfig.theme.typography;
  const defaultTypo = DEFAULT_THEME_CONFIG.typography;

  // Dynamic Browser Tab Title & Favicon
  const siteTitle =
    siteConfig.branding?.siteName?.[language]?.trim() ||
    siteConfig.branding?.siteName?.en?.trim() ||
    'Zippy';
  const browserTitle =
    siteConfig.branding?.browserTitle?.[language]?.trim() ||
    siteConfig.branding?.browserTitle?.en?.trim() ||
    siteTitle;
  document.title = browserTitle;

  const appTitleMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-title"]'
  );
  if (appTitleMeta) {
    appTitleMeta.content = siteTitle;
  }
  const ogTitleMeta = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
  if (ogTitleMeta) {
    ogTitleMeta.content = browserTitle;
  }

  const rawFavicon = (siteConfig.branding?.faviconUrl || '').trim();
  const faviconHref = rawFavicon
    ? rawFavicon.startsWith('/api/')
      ? apiUrl(rawFavicon)
      : rawFavicon
    : '/icon.svg';
  let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!iconLink) {
    iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    document.head.appendChild(iconLink);
  }
  if (iconLink.getAttribute('href') !== faviconHref) {
    iconLink.setAttribute('href', faviconHref);
  }
  if (faviconHref.endsWith('.svg') || faviconHref.startsWith('data:image/svg+xml')) {
    iconLink.setAttribute('type', 'image/svg+xml');
  } else {
    iconLink.removeAttribute('type');
  }

  const appleIconLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleIconLink) {
    const appleHref = rawFavicon ? faviconHref : '/apple-touch-icon.png';
    if (appleIconLink.getAttribute('href') !== appleHref) {
      appleIconLink.setAttribute('href', appleHref);
    }
  }

  root.style.setProperty('--zippy-primary', palette.primary);
  root.style.setProperty('--zippy-primary-hover', palette.primaryHover);
  root.style.setProperty('--zippy-text', palette.text);
  root.style.setProperty('--zippy-page-bg', palette.pageBg);
  root.style.setProperty('--zippy-section-bg', palette.sectionBg);
  root.style.setProperty('--zippy-card-bg', palette.cardBg);
  root.style.setProperty('--zippy-btn-bg', palette.buttonBg);
  root.style.setProperty('--zippy-btn-text', palette.buttonText);
  root.style.setProperty('--zippy-sec-btn-bg', palette.secondaryButtonBg);
  root.style.setProperty('--zippy-sec-btn-text', palette.secondaryButtonText);
  root.style.setProperty('--zippy-teal', palette.accentTeal);
  root.style.setProperty('--zippy-footer-bg', palette.footerBg);

  root.style.setProperty('--font-display-bn', `"${typo.bnFont}", "Anek Bangla", sans-serif`);
  root.style.setProperty('--font-body-bn', `"${typo.bnFont}", "Anek Bangla", sans-serif`);
  root.style.setProperty(
    '--font-display-en',
    `"${typo.enDisplayFont}", "Nunito", system-ui, sans-serif`
  );
  root.style.setProperty(
    '--font-body-en',
    `"${typo.enBodyFont}", "Quicksand", system-ui, sans-serif`
  );

  root.style.setProperty('--zippy-heading-weight', typo.headingWeight);
  root.style.setProperty('--zippy-heading-style', typo.headingStyle);
  root.style.setProperty('--zippy-heading-transform', typo.headingTransform);
  root.style.setProperty('--zippy-heading-scale', String(typo.headingScale));
  root.style.setProperty('--zippy-subtitle-weight', typo.subtitleWeight);
  root.style.setProperty('--zippy-subtitle-style', typo.subtitleStyle);
  root.style.setProperty('--zippy-subtitle-scale', String(typo.subtitleScale));
  root.style.setProperty('--zippy-body-weight', typo.bodyWeight);
  root.style.setProperty('--zippy-body-style', typo.bodyStyle);
  root.style.setProperty('--zippy-body-scale', String(typo.bodyScale));

  const setFlag = (attr: string, active: boolean) => {
    if (active) {
      root.setAttribute(attr, 'true');
    } else {
      root.removeAttribute(attr);
    }
  };

  setFlag('data-custom-heading-weight', typo.headingWeight !== defaultTypo.headingWeight);
  setFlag('data-custom-heading-style', typo.headingStyle !== defaultTypo.headingStyle);
  setFlag('data-custom-heading-transform', typo.headingTransform !== defaultTypo.headingTransform);
  setFlag('data-custom-heading-scale', Math.abs(typo.headingScale - defaultTypo.headingScale) > 0.001);

  setFlag('data-custom-subtitle-weight', typo.subtitleWeight !== defaultTypo.subtitleWeight);
  setFlag('data-custom-subtitle-style', typo.subtitleStyle !== defaultTypo.subtitleStyle);
  setFlag(
    'data-custom-subtitle-scale',
    Math.abs(typo.subtitleScale - defaultTypo.subtitleScale) > 0.001
  );

  setFlag('data-custom-body-weight', typo.bodyWeight !== defaultTypo.bodyWeight);
  setFlag('data-custom-body-style', typo.bodyStyle !== defaultTypo.bodyStyle);
}
