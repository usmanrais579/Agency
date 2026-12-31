import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const supabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) ||
  '';

export const supabaseAnonKey =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) ||
  '';

const isPlaceholderString = (str: string): boolean => {
  const upper = str.toUpperCase();
  return (
    upper.includes('APNI_') ||
    upper.includes('YOUR_') ||
    upper.includes('EXAMPLE') ||
    upper.includes('PLACEHOLDER') ||
    upper.includes('PROJECT_ID') ||
    upper.includes('ABCDEFGH')
  );
};

const isValidAnonKey = (key: string): boolean => {
  if (!key || isPlaceholderString(key)) return false;
  // Supabase public anon keys are JWTs (3 dot-separated segments starting with eyJ) or official sb_/sbp_ keys
  const isJwt = key.startsWith('eyJ') && key.split('.').length === 3;
  const isSbKey = key.startsWith('sb_') || key.startsWith('sbp_');
  return isJwt || isSbKey;
};

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  !isPlaceholderString(supabaseUrl) &&
  isValidAnonKey(supabaseAnonKey)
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

export function getSupabaseConfigStatus() {
  return {
    isConfigured: isSupabaseConfigured,
    url: supabaseUrl || null,
    hasKey: Boolean(supabaseAnonKey),
    mode: isSupabaseConfigured ? ('supabase' as const) : ('demo' as const),
  };
}
