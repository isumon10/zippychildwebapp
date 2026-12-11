import React, { useLayoutEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ShelfLimitModal } from './components/ShelfLimitModal';
import { ContentProvider, useContent } from './context/ContentContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AdminPage } from './pages/AdminPage';
import { BlogPage } from './pages/BlogPage';
import { ActivitySheetsPage } from './pages/ActivitySheetsPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { HomePage } from './pages/HomePage';
import { MyShelfPage } from './pages/MyShelfPage';
import { ProfilePage } from './pages/ProfilePage';
import { SeriesPage } from './pages/SeriesPage';
import { DynamicCmsPage } from './pages/DynamicCmsPage';
import { StoryReaderPage } from './pages/StoryReaderPage';
import { applySiteThemeToDocument } from './utils/siteTheme';

function AppShell() {
  const { pathname } = useRouter();
  const { language, bedtimeMode, toastMessage, toastAction, dismissToast } = useLanguage();
  const { effectiveSiteConfig } = useContent();

  useLayoutEffect(() => {
    applySiteThemeToDocument(effectiveSiteConfig, bedtimeMode, language);
  }, [effectiveSiteConfig, bedtimeMode, language]);

  const renderRoute = () => {
    if (pathname === '/' || pathname === '') {
      return <HomePage />;
    }
    if (pathname === '/books' || pathname === '/catalog') {
      return <CatalogPage />;
    }
    if (pathname.startsWith('/books/')) {
      const parts = pathname.replace('/books/', '').split('/').filter(Boolean);
      const slug = parts[0];
      if (parts[1] === 'read' && slug) {
        return <StoryReaderPage slug={slug} />;
      }
      return <BookDetailPage slug={slug || ''} />;
    }
    if (pathname === '/series') {
      return <SeriesPage />;
    }
    if (pathname === '/blog') {
      return <BlogPage />;
    }
    if (pathname === '/activity-sheets') {
      return <ActivitySheetsPage />;
    }
    if (pathname.startsWith('/blog/')) {
      const slug = pathname.replace('/blog/', '').split('/')[0];
      return <BlogPage slug={slug} />;
    }
    if (pathname.startsWith('/page/')) {
      const slug = pathname.replace('/page/', '').split('/')[0];
      return <DynamicCmsPage slug={slug} />;
    }
    if (pathname === '/about' || pathname === '/privacy' || pathname === '/terms' || pathname === '/contact' || pathname === '/faq') {
      const slug = pathname.replace('/', '');
      return <DynamicCmsPage slug={slug} />;
    }
    if (pathname === '/admin') {
      return <AdminPage />;
    }
    if (pathname === '/profile') {
      return <ProfilePage />;
    }
    if (pathname === '/my-shelf') {
      return <MyShelfPage />;
    }
    return <HomePage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--zippy-page-bg)] pb-[72px] sm:pb-[78px] lg:pb-0 text-[var(--zippy-text)] transition-colors duration-300">
      <Navbar />
      <main className="flex-1">{renderRoute()}</main>
      <Footer />

      <AuthModal />
      <ShelfLimitModal />
      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-4 sm:right-5 lg:bottom-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border-2 border-[#331103]/10 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-4 py-3 text-[15px] font-medium text-[#331103] dark:text-slate-100 shadow-xl"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0D6E66] dark:text-teal-300" aria-hidden="true" />
          <span className="flex-1">{toastMessage}</span>
          {toastAction && (
            <button
              type="button"
              onClick={() => {
                toastAction.onClick();
                dismissToast();
              }}
              className="rounded-full bg-[#FFF3EB] dark:bg-slate-800 px-3 py-1 text-xs font-bold text-[#FF5D1E] dark:text-[#FF8E5E] hover:bg-[#FFE4D8] dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {toastAction.label}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label={language === 'bn' ? 'নোটিফিকেশন বন্ধ করুন' : 'Dismiss notification'}
            className="rounded-md p-1 text-[#331103]/75 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 hover:text-[#331103] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <LanguageProvider>
        <RouterProvider>
          <AppShell />
        </RouterProvider>
      </LanguageProvider>
    </ContentProvider>
  );
}
