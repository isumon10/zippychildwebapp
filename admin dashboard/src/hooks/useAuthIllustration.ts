import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_SITE_CONFIG } from '../types/siteConfig';
import { LocalizedText } from '../types/book';

export interface AuthIllustrationState {
  authLoginImage: string;
  authSignupImage: string;
  authAltText: LocalizedText;
  altText: string;
}

export function useAuthIllustration(
  source: 'published' | 'draft' = 'published',
): AuthIllustrationState {
  const { publishedConfig, draftConfig } = useContent();
  const { lang } = useLanguage();

  const config = source === 'draft' ? draftConfig : publishedConfig;
  const branding = config.branding;

  const authLoginImage = branding.authLoginImage || '';
  const authSignupImage = branding.authSignupImage || '';
  const authAltText: LocalizedText = {
    en:
      branding.authAltText?.en ||
      DEFAULT_SITE_CONFIG.branding.authAltText.en,
    bn:
      branding.authAltText?.bn ||
      DEFAULT_SITE_CONFIG.branding.authAltText.bn,
  };

  const altText =
    authAltText[lang]?.trim() ||
    authAltText.en?.trim() ||
    DEFAULT_SITE_CONFIG.branding.authAltText[lang];

  return {
    authLoginImage,
    authSignupImage,
    authAltText,
    altText,
  };
}
