import { useCallback } from 'react';
import { useContent } from '../context/ContentContext';
import { LocalizedText } from '../types/book';
import {
  DEFAULT_AUTH_POPUP_ALT,
  DEFAULT_AUTH_POPUP_IMAGE_URL,
} from '../types/siteConfig';

export const DEFAULT_AUTH_ILLUSTRATION_URL = DEFAULT_AUTH_POPUP_IMAGE_URL;

export interface AuthIllustrationAssetSpec {
  recommendedWidth: number;
  recommendedHeight: number;
  aspectRatio: string;
  maxSizeMb: number;
  preferredFormats: string[];
}

export interface AuthIllustrationState {
  loginImage: string;
  signupImage: string;
  altText: LocalizedText;
  defaultImage: string;
  updatedAt?: string;
  assetSpec: AuthIllustrationAssetSpec;
}

const AUTH_ASSET_SPEC: AuthIllustrationAssetSpec = {
  recommendedWidth: 900,
  recommendedHeight: 1200,
  aspectRatio: '3:4',
  maxSizeMb: 5,
  preferredFormats: ['image/webp', 'image/png', 'image/jpeg'],
};

export function useAuthIllustration() {
  const { effectiveSiteConfig, isCmsLoading, refreshPublishedCms } = useContent();
  const branding = effectiveSiteConfig.branding;

  const refresh = useCallback(async () => {
    await refreshPublishedCms();
  }, [refreshPublishedCms]);

  return {
    loginImage: branding.authLoginImage || DEFAULT_AUTH_ILLUSTRATION_URL,
    signupImage: branding.authSignupImage || DEFAULT_AUTH_ILLUSTRATION_URL,
    altText: branding.authAltText || DEFAULT_AUTH_POPUP_ALT,
    defaultImage: DEFAULT_AUTH_ILLUSTRATION_URL,
    updatedAt: effectiveSiteConfig.updatedAt,
    assetSpec: AUTH_ASSET_SPEC,
    isLoading: isCmsLoading,
    refresh,
  };
}
