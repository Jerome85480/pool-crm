import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

export function createClient() {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase non configuré. Copiez .env.local.example en .env.local et remplissez vos clés Supabase."
    );
  }
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!);
}
