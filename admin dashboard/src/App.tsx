/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ContentProvider } from './context/ContentContext';
import { AdminPage } from './pages/AdminPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AccessDeniedView } from './components/AccessDeniedView';
import { isAuthorizedAdminRole } from './modules/admin/rbac';

function AdminAuthGuard() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const { lang } = useLanguage();

  const hasValidAdminAccess =
    isAuthenticated &&
    user !== null &&
    user.status === 'active' &&
    isAuthorizedAdminRole(user.role);

  useEffect(() => {
    if (isLoading) return;
    const path = window.location.pathname;
    if (!isAuthenticated && path !== '/login' && path !== '/activate') {
      const nextUrl = window.location.search ? `/login${window.location.search}` : '/login';
      window.history.replaceState(null, '', nextUrl);
    } else if (hasValidAdminAccess && (path === '/login' || path === '/activate')) {
      window.history.replaceState(null, '', '/overview');
    }
  }, [isAuthenticated, isLoading, hasValidAdminAccess]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--zippy-page-bg)] text-[var(--zippy-text)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FF5D1E] text-white font-bold flex items-center justify-center text-base animate-pulse">
            Z
          </div>
          <p className="text-xs font-semibold text-[var(--zippy-text-muted)]">
            {lang === 'bn' ? 'সেশন ও রোল যাচাই করা হচ্ছে...' : 'Verifying session and permissions...'}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <AdminLoginPage />;
  }

  if (!hasValidAdminAccess) {
    return (
      <AccessDeniedView
        variant="page"
        email={user.email}
        currentRoleLabel={String(user.role || 'reader')}
        onSignOut={() => {
          void logout();
        }}
      />
    );
  }

  return <AdminPage />;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ContentProvider>
          <AdminAuthGuard />
        </ContentProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
