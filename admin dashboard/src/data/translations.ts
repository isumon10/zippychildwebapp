import { Language } from '../types/book';

export const ADMIN_TRANSLATIONS: Record<
  Language,
  {
    appTitle: string;
    adminWorkspace: string;
    sidebar: {
      groupDashboard: string;
      groupContent: string;
      groupSiteManager: string;
      groupAccess: string;
      overview: string;
      analytics: string;
      books: string;
      activitySheets: string;
      series: string;
      articles: string;
      reviewQueue: string;
      siteCustomizer: string;
      heroMedia: string;
      allPagesCms: string;
      footerPages: string;
      users: string;
      team: string;
    };
    actions: {
      saveDraft: string;
      publish: string;
      discardDraft: string;
      livePreview: string;
      exportJson: string;
      importJson: string;
      addNew: string;
      edit: string;
      remove: string;
      reset: string;
      uploadFile: string;
      save: string;
      cancel: string;
      lightMode: string;
      bedtimeMode: string;
      signOut: string;
    };
    status: {
      published: string;
      draft: string;
      unsavedChanges: string;
      synced: string;
      empty: string;
    };
  }
> = {
  en: {
    appTitle: 'Admin & Site Manager',
    adminWorkspace: 'Control Center',
    sidebar: {
      groupDashboard: 'Dashboard',
      groupContent: 'Catalog & Editorial',
      groupSiteManager: 'Site Manager',
      groupAccess: 'Access & Users',
      overview: 'Overview',
      analytics: 'Analytics',
      books: 'Books',
      activitySheets: 'Activity Sheets',
      series: 'Series',
      articles: 'Articles',
      reviewQueue: 'Review Queue',
      siteCustomizer: 'Header, Head & Theme',
      heroMedia: 'Hero & Media',
      allPagesCms: 'All Pages CMS',
      footerPages: 'Footer & Legal Pages',
      users: 'Users',
      team: 'Team & RBAC',
    },
    actions: {
      saveDraft: 'Save Draft',
      publish: 'Publish Changes',
      discardDraft: 'Discard Draft',
      livePreview: 'Live Preview',
      exportJson: 'Export Backup',
      importJson: 'Import Backup',
      addNew: 'Add New',
      edit: 'Edit',
      remove: 'Remove',
      reset: 'Reset',
      uploadFile: 'Upload File',
      save: 'Save',
      cancel: 'Cancel',
      lightMode: 'Day Mode',
      bedtimeMode: 'Bedtime Mode',
      signOut: 'Sign Out',
    },
    status: {
      published: 'Published',
      draft: 'Draft',
      unsavedChanges: 'Draft Changes Pending',
      synced: 'All Changes Published',
      empty: 'No records yet',
    },
  },
  bn: {
    appTitle: 'অ্যাডমিন ও সাইট ম্যানেজার',
    adminWorkspace: 'নিয়ন্ত্রণ কেন্দ্র',
    sidebar: {
      groupDashboard: 'ড্যাশবোর্ড',
      groupContent: 'ক্যাটালগ ও সম্পাদকীয়',
      groupSiteManager: 'সাইট ম্যানেজার',
      groupAccess: 'অ্যাক্সেস ও ইউজার',
      overview: 'ওভারভিউ',
      analytics: 'অ্যানালিটিক্স',
      books: 'বই সমূহ',
      activitySheets: 'Activity Sheets',
      series: 'সিরিজ',
      articles: 'আর্টিকেল',
      reviewQueue: 'রিভিউ কিউ',
      siteCustomizer: 'হেডার, হেড ও থিম',
      heroMedia: 'হিরো ও মিডিয়া',
      allPagesCms: 'সব পেজ CMS',
      footerPages: 'ফুটার ও লিগ্যাল পেজ',
      users: 'ইউজার তালিকা',
      team: 'টিম ও রোল (RBAC)',
    },
    actions: {
      saveDraft: 'ড্রাফট সেভ',
      publish: 'পাবলিশ করুন',
      discardDraft: 'ড্রাফট বাতিল',
      livePreview: 'লাইভ প্রিভিউ',
      exportJson: 'ব্যাকআপ এক্সপোর্ট',
      importJson: 'ব্যাকআপ ইমপোর্ট',
      addNew: 'নতুন যোগ করুন',
      edit: 'এডিট',
      remove: 'রিমুভ',
      reset: 'রিসেট',
      uploadFile: 'ফাইল আপলোড',
      save: 'সেভ করুন',
      cancel: 'বাতিল',
      lightMode: 'ডে মোড',
      bedtimeMode: 'বেডটাইম মোড',
      signOut: 'সাইন আউট',
    },
    status: {
      published: 'পাবলিশড',
      draft: 'ড্রাফট',
      unsavedChanges: 'পাবলিশের অপেক্ষায়',
      synced: 'সব পরিবর্তন পাবলিশড',
      empty: 'এখনো কোনো ডাটা নেই',
    },
  },
};
