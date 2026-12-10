import { Language } from '../types/book';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../types/siteConfig';

const DEFAULT_SVG_FAVICON =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%23FF5D1E'/><text x='50%25' y='54%25' text-anchor='middle' dominant-baseline='central' font-family='sans-serif' font-weight='800' font-size='34' fill='%23FFFFFF'>Z</text></svg>";

export function applySiteThemeAndHead(
  config: SiteConfig,
  lang: Language,
  isDarkMode: boolean,
): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.classList.toggle('dark', isDarkMode);
  root.setAttribute('data-lang', lang);
  root.lang = lang;

  const palette = isDarkMode ? config.theme.dark : config.theme.light;
  const typo = config.theme.typography;

  root.style.setProperty('--zippy-primary', palette.primary);
  root.style.setProperty('--zippy-primary-hover', palette.primaryHover);
  root.style.setProperty('--zippy-text', palette.text);
  root.style.setProperty('--zippy-text-muted', palette.textMuted);
  root.style.setProperty('--zippy-page-bg', palette.pageBg);
  root.style.setProperty('--zippy-card-bg', palette.cardBg);
  root.style.setProperty('--zippy-surface-bg', palette.surfaceBg);
  root.style.setProperty('--zippy-border', palette.border);
  root.style.setProperty('--zippy-button-bg', palette.buttonBg);
  root.style.setProperty('--zippy-button-text', palette.buttonText);
  root.style.setProperty('--zippy-footer-bg', palette.footerBg);
  root.style.setProperty('--zippy-footer-text', palette.footerText);

  root.style.setProperty(
    '--zippy-font-bn',
    `'${typo.bnFont}', 'Anek Bangla', 'Noto Sans Bengali', sans-serif`,
  );
  root.style.setProperty(
    '--zippy-font-en-display',
    `'${typo.enDisplayFont}', 'Nunito', 'Quicksand', system-ui, sans-serif`,
  );
  root.style.setProperty(
    '--zippy-font-en-body',
    `'${typo.enBodyFont}', 'Nunito', 'Quicksand', sans-serif`,
  );
  root.style.setProperty('--zippy-heading-weight', String(typo.headingWeight));
  root.style.setProperty('--zippy-body-weight', String(typo.bodyWeight));
  root.style.setProperty('--zippy-font-scale', String(typo.scale || 1));

  // Browser tab title / tooltip
  const localizedTitle =
    config.branding.browserTitle?.[lang]?.trim() ||
    config.branding.browserTitle?.en?.trim() ||
    config.branding.siteName?.[lang]?.trim() ||
    DEFAULT_SITE_CONFIG.branding.browserTitle[lang];
  document.title = localizedTitle;

  // Dynamic Favicon
  const faviconHref = config.branding.faviconUrl?.trim() || DEFAULT_SVG_FAVICON;
  let iconLink = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!iconLink) {
    iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    document.head.appendChild(iconLink);
  }
  iconLink.href = faviconHref;

  const themeColorMeta = document.querySelector<HTMLMetaElement>("meta[name='theme-color']");
  if (themeColorMeta) {
    themeColorMeta.content = palette.primary;
  }
}
