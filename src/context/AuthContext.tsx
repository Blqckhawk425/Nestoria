'use client';

/**
 * Nestora - Real Auth & Tenant Context (Phase 1)
 * No mockDb. No hard-coded SEED_USERS. Session is httpOnly cookie (nestora_session).
 * Tenant isolation derived server-side; client only stores active org id for UX.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, LoginCredentials, RegisterPayload } from '@/types/auth';
import type { Organization, OrganizationMember, MemberRole } from '@/types/organization';
import { api } from '@/lib/api/client';

interface AuthContextType {
  user: User | null;
  activeOrganization: Organization | null;
  organizations: Organization[];
  currentMember: OrganizationMember | null;
  currentRole: MemberRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  switchOrganization: (orgId: string) => void;
  createOrganization: (name: string, defaultCurrency?: 'NGN' | 'USD' | 'EUR' | 'GBP') => Promise<Organization>;
  hasPermission: (permission: string) => boolean;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganization, setActiveOrganization] = useState<Organization | null>(null);
  const [currentMember, setCurrentMember] = useState<OrganizationMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const me = await api.get<{ user: User }>('/auth/me').catch(() => null);
      if (!me?.user) {
        setUser(null);
        setOrganizations([]);
        setActiveOrganization(null);
        setCurrentMember(null);
        api.setOrganizationId(null);
        return;
      }
      setUser(me.user as unknown as User);
      const orgsRes = await api.get<{ organizations: Organization[] }>('/organizations').catch(() => ({ organizations: [] }));
      const orgs = (orgsRes as unknown as { organizations: Organization[] })?.organizations ?? (Array.isArray(orgsRes) ? (orgsRes as unknown as Organization[]) : []);
      setOrganizations(orgs);
      const stored = typeof window !== 'undefined' ? localStorage.getItem('nestora_active_org') : null;
      const active = orgs.find((o) => o.id === stored) ?? orgs[0] ?? null;
      setActiveOrganization(active);
      if (active) api.setOrganizationId(active.id);
      else api.setOrganizationId(null);

      if (active && me.user) {
        // fetch members to resolve currentMember role; fallback to OWNER if single-org owner
        try {
          const members = await api.get<OrganizationMember[]>(`/organizations/${active.id}/members`);
          const mem = (members as unknown as OrganizationMember[])?.find((m) => m.userId === (me.user as unknown as User).id) ?? null;
          setCurrentMember(mem);
        } catch {
          setCurrentMember(null);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (activeOrganization) {
      api.setOrganizationId(activeOrganization.id);
      localStorage.setItem('nestora_active_org', activeOrganization.id);
      // refresh member for switched org
      if (user) {
        api.get<OrganizationMember[]>(`/organizations/${activeOrganization.id}/members`)
          .then((members) => {
            const mem = (members as unknown as OrganizationMember[])?.find((m) => m.userId === user.id) ?? null;
            setCurrentMember(mem);
          })
          .catch(() => setCurrentMember(null));
      }
    }
  }, [activeOrganization, user]);

  const switchOrganization = useCallback(
    (orgId: string) => {
      const target = organizations.find((o) => o.id === orgId);
      if (target) setActiveOrganization(target);
    },
    [organizations]
  );

  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      const res = await api.post<{ user: User }>('/auth/login', credentials);
      setUser((res as unknown as { user: User }).user ?? (res as unknown as User));
      await refresh();
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setIsLoading(true);
    try {
      await api.post('/auth/register', {
        email: payload.email,
        password: payload.password,
        firstName: payload.firstName,
        lastName: payload.lastName,
      });
      // Auto-create first organization if name provided
      if (payload.organizationName) {
        await api.post('/organizations', { name: payload.organizationName, defaultCurrency: 'NGN' });
      }
      await refresh();
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await api.post('/auth/logout').catch(() => {});
    setUser(null);
    setActiveOrganization(null);
    setCurrentMember(null);
    setOrganizations([]);
    api.setOrganizationId(null);
    if (typeof window !== 'undefined') localStorage.removeItem('nestora_active_org');
  };

  const createOrganization = async (name: string, defaultCurrency: 'NGN' | 'USD' | 'EUR' | 'GBP' = 'NGN'): Promise<Organization> => {
    const res = await api.post<{ organization: Organization }>('/organizations', { name, defaultCurrency });
    const newOrg = (res as unknown as { organization: Organization }).organization ?? (res as unknown as Organization);
    setOrganizations((prev) => [...prev, newOrg]);
    setActiveOrganization(newOrg);
    return newOrg;
  };

  const hasPermission = (permission: string): boolean => {
    if (!currentMember) return false;
    if ((currentMember.role as string) === 'OWNER' || currentMember.permissions.includes('*')) return true;
    return currentMember.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeOrganization,
        organizations,
        currentMember,
        currentRole: (currentMember?.role as MemberRole) || 'VIEWER',
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        switchOrganization,
        createOrganization,
        hasPermission,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
