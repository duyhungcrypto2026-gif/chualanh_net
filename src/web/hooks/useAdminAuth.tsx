import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, type AuthStatusResponse } from '../services/api';

interface AdminAuthContextValue {
  adminToken: string | null;
  isAuthenticated: boolean;
  isModalOpen: boolean;
  authStatus: AuthStatusResponse | null;
  openAdminModal: (onSuccess?: () => void) => void;
  closeAdminModal: () => void;
  loginWithToken: (token: string) => Promise<void>;
  setupInitialToken: (token: string) => Promise<void>;
  logout: () => void;
  handleUnauthorized: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Keep admin bearer token strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await apiClient.getAuthStatus();
      setAuthStatus(status);
    } catch {
      setAuthStatus(null);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const openAdminModal = useCallback(
    (onSuccess?: () => void) => {
      refreshStatus();
      setPendingCallback(() => onSuccess || null);
      setIsModalOpen(true);
    },
    [refreshStatus]
  );

  const closeAdminModal = useCallback(() => {
    setIsModalOpen(false);
    setPendingCallback(null);
  }, []);

  const loginWithToken = useCallback(
    async (token: string) => {
      const clean = token.trim();
      await apiClient.verifyAdminToken(clean);
      setAdminToken(clean);
      setIsModalOpen(false);
      if (pendingCallback) {
        pendingCallback();
        setPendingCallback(null);
      }
    },
    [pendingCallback]
  );

  const setupInitialToken = useCallback(
    async (token: string) => {
      const clean = token.trim();
      await apiClient.setupFirstAdmin(clean);
      setAdminToken(clean);
      await refreshStatus();
      setIsModalOpen(false);
      if (pendingCallback) {
        pendingCallback();
        setPendingCallback(null);
      }
    },
    [pendingCallback, refreshStatus]
  );

  const logout = useCallback(() => {
    setAdminToken(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    setAdminToken(null);
    refreshStatus();
    setIsModalOpen(true);
  }, [refreshStatus]);

  return (
    <AdminAuthContext.Provider
      value={{
        adminToken,
        isAuthenticated: Boolean(adminToken),
        isModalOpen,
        authStatus,
        openAdminModal,
        closeAdminModal,
        loginWithToken,
        setupInitialToken,
        logout,
        handleUnauthorized,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
