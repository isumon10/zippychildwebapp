import { useEffect, useState } from 'react';
import { Language, TopicLabel, resolveTopicLabel } from '../types/book';
import { apiUrl } from '../utils/api';

export interface ScreenTimeBenefitItem {
  id: string;
  order: string;
  title: TopicLabel;
  description: TopicLabel;
  image: string;
  imageWidth: number;
  imageHeight: number;
  bgColor: string;
  darkBgColor: string;
}

export interface IllustrationAssetSpec {
  recommendedWidth: number;
  recommendedHeight: number;
  aspectRatio: string;
  preferredFormats: string[];
}

interface ScreenTimeBenefitsPayload {
  headline: TopicLabel;
  subtitle: TopicLabel;
  assetSpec: IllustrationAssetSpec;
  benefits: ScreenTimeBenefitItem[];
}

export function useScreenTimeBenefits(language: Language) {
  const [payload, setPayload] = useState<ScreenTimeBenefitsPayload>({
    headline: '',
    subtitle: '',
    assetSpec: {
      recommendedWidth: 1200,
      recommendedHeight: 1000,
      aspectRatio: '6:5',
      preferredFormats: ['image/webp', 'image/png', 'image/jpeg'],
    },
    benefits: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBenefits() {
      try {
        const res = await fetch(apiUrl('/api/screen-time-benefits'), { signal: controller.signal });
        if (!res.ok) {
          setPayload((prev) => ({ ...prev, headline: '', subtitle: '', benefits: [] }));
          return;
        }
        const data = (await res.json()) as Partial<ScreenTimeBenefitsPayload>;
        setPayload((prev) => ({
          headline: data.headline ?? prev.headline,
          subtitle: data.subtitle ?? prev.subtitle,
          assetSpec: data.assetSpec ?? prev.assetSpec,
          benefits:
            Array.isArray(data.benefits)
              ? data.benefits.map((item, idx) => ({
                  ...item,
                  order: item.order || String(idx + 1).padStart(2, '0'),
                  imageWidth: item.imageWidth || 1200,
                  imageHeight: item.imageHeight || 1000,
                }))
              : [],
        }));
      } catch {
        if (!controller.signal.aborted) {
          setPayload((prev) => ({ ...prev, headline: '', subtitle: '', benefits: [] }));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadBenefits();
    return () => controller.abort();
  }, []);

  return {
    isLoading,
    assetSpec: payload.assetSpec,
    headline: resolveTopicLabel(payload.headline, language),
    subtitle: resolveTopicLabel(payload.subtitle, language),
    benefits: payload.benefits.map((item, index) => ({
      id: item.id,
      order: item.order || String(index + 1).padStart(2, '0'),
      title: resolveTopicLabel(item.title, language),
      description: resolveTopicLabel(item.description, language),
      image: item.image,
      imageWidth: item.imageWidth,
      imageHeight: item.imageHeight,
      bgColor: item.bgColor,
      darkBgColor: item.darkBgColor,
    })),
  };
}
