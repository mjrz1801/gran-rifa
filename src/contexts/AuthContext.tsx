import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const DEMO_SESSION_KEY = 'gran_rifa_demo_auth_v1';

// Credenciales por defecto del modo demo local (cuando aún no se conectan variables de Supabase)
export const DEMO_ADMIN_EMAIL = 'mjrz1801@gmail.com';
export const DEMO_ADMIN_PASS = 'RifaAdmin2027!';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  isDemo: boolean;
}

function resolveDisplayName(email: string, metadata?: Record<string, unknown>): string {
  const custom = typeof metadata?.display_name === 'string' ? metadata.display_name.trim() : '';
  if (custom) return custom;
  const full = typeof metadata?.full_name === 'string' ? metadata.full_name.trim() : '';
  if (full) return `${full} (Admin)`;
  if (email.toLowerCase() === DEMO_ADMIN_EMAIL.toLowerCase()) {
    return 'Mauricio Rios (Admin)';
  }
  return email;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemoMode = !isSupabaseConfigured;

  useEffect(() => {
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          const email = data.session.user.email ?? 'admin';
          setUser({
            id: data.session.user.id,
            email,
            displayName: resolveDisplayName(email, data.session.user.user_metadata),
            isDemo: false,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const email = session.user.email ?? 'admin';
          setUser({
            id: session.user.id,
            email,
            displayName: resolveDisplayName(email, session.user.user_metadata),
            isDemo: false,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    }

    // Modo demo local
    try {
      const saved = window.sessionStorage.getItem(DEMO_SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved) as AuthUser);
      }
    } catch {
      // Ignore storage errors
    }
    setLoading(false);
    return undefined;
  }, []);

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        throw new Error(
          error.message === 'Invalid login credentials'
            ? 'Correo o contraseña incorrectos.'
            : error.message
        );
      }
      return;
    }

    // Validación de acceso en Modo Demo Local
    if (cleanEmail === DEMO_ADMIN_EMAIL.toLowerCase() && password === DEMO_ADMIN_PASS) {
      const demoUser: AuthUser = {
        id: 'demo-admin',
        email: DEMO_ADMIN_EMAIL,
        displayName: 'Mauricio Rios (Admin)',
        isDemo: true,
      };
      window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
      setUser(demoUser);
      return;
    }

    throw new Error('Credenciales inválidas. Verifica el correo y la contraseña de administrador.');
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setUser(null);
      return;
    }

    window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isDemoMode, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return ctx;
}
