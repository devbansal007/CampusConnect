import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../services/api.ts';
import { getHapticsEnabled, setHapticsEnabled, triggerHaptic } from '../utils/haptics.ts';
import type { User } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  adminClaimed: boolean;
  hapticsEnabled: boolean;
  toggleHaptics: (enabled: boolean) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    rollNumber: string;
    department: string;
    academicYear: string;
  }) => Promise<User>;
  claimAdmin: (payload: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [hapticsEnabled, setHapticsState] = useState<boolean>(() => getHapticsEnabled());

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await authApi.getAdminStatus();
      setAdminClaimed(status.adminClaimed);
    } catch {
      // Ignore transient errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sessionRes, adminRes] = await Promise.allSettled([authApi.session(), authApi.getAdminStatus()]);
        if (!active) return;
        if (sessionRes.status === 'fulfilled') setUser(sessionRes.value.user);
        if (adminRes.status === 'fulfilled') setAdminClaimed(adminRes.value.adminClaimed);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleHaptics = useCallback((enabled: boolean) => {
    setHapticsEnabled(enabled);
    setHapticsState(enabled);
    if (enabled) triggerHaptic('light');
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    setUser(data.user);
    triggerHaptic('success');
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      rollNumber: string;
      department: string;
      academicYear: string;
    }) => {
      const data = await authApi.register(payload);
      setUser(data.user);
      triggerHaptic('success');
      return data.user;
    },
    []
  );

  const claimAdmin = useCallback(async (payload: { name: string; email: string; password: string }) => {
    const data = await authApi.setupAdmin(payload);
    setUser(data.user);
    setAdminClaimed(true);
    triggerHaptic('success');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    triggerHaptic('light');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        adminClaimed,
        hapticsEnabled,
        toggleHaptics,
        login,
        register,
        claimAdmin,
        logout,
        refreshUser,
        refreshAdminStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
