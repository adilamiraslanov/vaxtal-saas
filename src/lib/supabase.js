import { createClient } from '@supabase/supabase-js';

// Ortam değişkenindeki boşlukları ve yanlışlıkla eklenmiş tırnakları temizle
const clean = (value) => (value || '').trim().replace(/^['"]|['"]$/g, '').trim();

const isValidHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const supabaseUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
const supabaseAnonKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl)
);

if (!isSupabaseConfigured && (supabaseUrl || supabaseAnonKey)) {
  console.warn(
    '[supabase] NEXT_PUBLIC_SUPABASE_URL veya NEXT_PUBLIC_SUPABASE_ANON_KEY geçersiz; Supabase devre dışı.'
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
