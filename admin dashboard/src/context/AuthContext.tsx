import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AdminAuthUser,
  activateAdminAccount,
  bootstrapSuperAdmin,
  fetchAuthStatus,
  fetchCurrentSession,
  loginAdmin,
  logoutAdmin,
} from '../modules/auth/authApi';

interface AuthContextValue {
  user: AdminAuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<AdminAuthUser>;
  bootstrap: (name: string, email: string, password: string) => Promise<AdminAuthUser>;
  activate: (email: string, activationCode: string, password: string) => Promise<AdminAuthUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token stays strictly in React state/memory (never localStorage/sessionStorage)
  const [user, setUser] = useState<AdminAuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const status = await fetchAuthStatus();
      setIsInitialized(status.initialized);
    } catch {
      // ignore
    }

    try {
      const session = await fetchCurrentSession(token);
      setUser(session.user);
      setToken(session.token);
      setIsInitialized(true);
    } catch {
      setUser(null);
      setToken(null);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [statusRes, meRes] = await Promise.allSettled([
          fetchAuthStatus(),
          fetchCurrentSession(null),
        ]);
        if (!active) return;

        if (statusRes.status === 'fulfilled') {
          setIsInitialized(statusRes.value.initialized);
        }
        if (meRes.status === 'fulfilled') {
          setUser(meRes.value.user);
          setToken(meRes.value.token);
          setIsInitialized(true);
        } else {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<AdminAuthUser> => {
    const res = await loginAdmin({ email, password });
    setUser(res.user);
    setToken(res.token);
    setIsInitialized(true);
    return res.user;
  };

  const bootstrap = async (
    name: string,
    email: string,
    password: string,
  ): Promise<AdminAuthUser> => {
    const res = await bootstrapSuperAdmin({ name, email, password });
    setUser(res.user);
    setToken(res.token);
    setIsInitialized(true);
    return res.user;
  };

  const activate = async (
    email: string,
    activationCode: string,
    password: string,
  ): Promise<AdminAuthUser> => {
    const res = await activateAdminAccount({ email, activationCode, password });
    setUser(res.user);
    setToken(res.token);
    setIsInitialized(true);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await logoutAdmin(token);
    } catch {
      // always clear local memory state even if request fails
    }
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        isInitialized,
        login,
        bootstrap,
        activate,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
