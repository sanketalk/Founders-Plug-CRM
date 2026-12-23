import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Employee } from '../types/crm';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  employee: Employee | null;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: string | null; message?: string }>;
  signOut: () => Promise<void>;
  refreshEmployee: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadEmployee = useCallback(async (authUser: User | null) => {
    if (!authUser) {
      setEmployee(null);
      setAuthError(null);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('crm_employees')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setEmployee(data as Employee);
        setAuthError(null);
        return;
      }

      // Fallback: check if an unlinked employee row matches email
      if (authUser.email) {
        const { data: byEmail } = await supabase
          .from('crm_employees')
          .select('*')
          .ilike('email', authUser.email)
          .maybeSingle();
        if (byEmail) {
          setEmployee(byEmail as Employee);
          setAuthError(null);
          return;
        }
      }

      setEmployee(null);
      setAuthError(
        `Signed in as ${authUser.email}, but no employee profile is linked to this email yet. Ask an Admin to add your email in Team Management or sign up with a seeded Founders Plug email.`
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load employee profile');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!mounted) return;
      setSession(s);
      setUser(s?.user ?? null);
      await loadEmployee(s?.user ?? null);
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (!mounted) return;
      // Avoid resetting app state / forms when switching browser tabs refreshes the token
      if (event === 'TOKEN_REFRESHED') {
        setSession(s);
        return;
      }
      setSession((prev) => (prev?.access_token === s?.access_token ? prev : s));
      setUser((prev) => (prev?.id === s?.user?.id ? prev : s?.user ?? null));
      if (event === 'SIGNED_OUT') {
        setEmployee(null);
        setAuthError(null);
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION') {
        await loadEmployee(s?.user ?? null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadEmployee]);

  const signIn = async (email: string, password: string) => {
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName || '' } },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return {
        error: null,
        message: 'Account created! Please check your email inbox to confirm your address before signing in.',
      };
    }
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setEmployee(null);
    setSession(null);
    setUser(null);
  };

  const refreshEmployee = async () => {
    await loadEmployee(user);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        employee,
        loading,
        authError,
        signIn,
        signUp,
        signOut,
        refreshEmployee,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
