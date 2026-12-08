import { LocalizedText } from '../../types/book';

export type ProfileTabId = 'reading' | 'settings' | 'purchases';

export interface ProfileTabDefinition {
  id: ProfileTabId;
  tabButtonId: string;
  panelId: string;
  label: LocalizedText;
  /** Controlled cleanly so future Purchased Books / My Orders tab can be activated without rewriting layout */
  enabled: boolean;
}

export const PROFILE_TABS: ProfileTabDefinition[] = [
  {
    id: 'reading',
    tabButtonId: 'tab-my-reading',
    panelId: 'panel-my-reading',
    label: {
      en: 'My Reading',
      bn: 'আমার পড়া',
    },
    enabled: true,
  },
  {
    id: 'purchases',
    tabButtonId: 'tab-my-purchases',
    panelId: 'panel-my-purchases',
    label: {
      en: 'Purchased Books / My Orders',
      bn: 'কেনা বই ও অর্ডারসমূহ',
    },
    enabled: false,
  },
  {
    id: 'settings',
    tabButtonId: 'tab-account-settings',
    panelId: 'panel-account-settings',
    label: {
      en: 'Account Settings',
      bn: 'অ্যাকাউন্ট সেটিংস',
    },
    enabled: true,
  },
];

export function getVisibleProfileTabs(includeDisabled = false): ProfileTabDefinition[] {
  return includeDisabled ? PROFILE_TABS : PROFILE_TABS.filter((tab) => tab.enabled);
}
