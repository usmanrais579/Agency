import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Role } from '../types';
import { LocalStorageAdapter, STORAGE_KEYS } from '../lib/storage';

interface AuthContextType {
  user: User | null;
  role: Role;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSupabaseConnected: boolean;
  authMode: 'real_supabase' | 'local_demo';
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  switchUserRole: (role: Role) => void;
  hasPermission: (allowedRoles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_ADMIN: User = {
  id: 'usr_admin_001',
  name: 'Alex Rivera',
  email: 'admin@agencypro.com',
  role: 'Admin',
  isActive: true,
  avatarUrl: 'https://api.dicebear.com/7.x/notionists/svg?seed=Alex',
  createdAt: '2026-01-01T00:00:00Z',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    return LocalStorageAdapter.getItem<User | null>(STORAGE_KEYS.AUTH_USER, DEFAULT_ADMIN);
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    // Local development storage mode: user session is immediately available
    setIsLoading(false);
  }, []);

  const signIn = async (email: string, _password?: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      // Local development authentication
      let assignedRole: Role = 'Admin';
      if (email.includes('manager')) assignedRole = 'Manager';
      else if (email.includes('accountant') || email.includes('finance')) assignedRole = 'Accountant';
      else if (email.includes('design')) assignedRole = 'Designer';
      else if (email.includes('dev')) assignedRole = 'Developer';
      else if (email.includes('staff')) assignedRole = 'Staff';

      const localUser: User = {
        id: `usr_${Date.now()}`,
        name: email.split('@')[0].replace(/[._]/g, ' ').toUpperCase(),
        email,
        role: assignedRole,
        isActive: true,
        avatarUrl: `https://api.dicebear.com/7.x/notionists/svg?seed=${email}`,
        createdAt: new Date().toISOString(),
      };

      setUser(localUser);
      LocalStorageAdapter.setItem(STORAGE_KEYS.AUTH_USER, localUser);
      setIsLoading(false);
      return { success: true };
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: err.message || 'Login failed' };
    }
  };

  const signOut = async (): Promise<void> => {
    setUser(null);
    LocalStorageAdapter.removeItem(STORAGE_KEYS.AUTH_USER);
  };

  const switchUserRole = (role: Role) => {
    if (!user) return;
    const updated = { ...user, role };
    setUser(updated);
    LocalStorageAdapter.setItem(STORAGE_KEYS.AUTH_USER, updated);
  };

  const hasPermission = (allowedRoles: Role[]): boolean => {
    if (!user) return false;
    if (user.role === 'Admin') return true;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'Staff',
        isLoading,
        isAuthenticated: Boolean(user),
        isSupabaseConnected: false,
        authMode: 'local_demo',
        signIn,
        signOut,
        switchUserRole,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
