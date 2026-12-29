import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const isTestMode = import.meta.env?.MODE === 'test';
const supabaseUrl = isTestMode
  ? ''
  : ((import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '');
const supabaseAnonKey = isTestMode
  ? ''
  : ((import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '');

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('TU-PROYECTO') &&
    !supabaseAnonKey.includes('tu_anon_public_key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
