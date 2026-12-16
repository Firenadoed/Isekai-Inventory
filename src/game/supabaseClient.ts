// Shared Supabase client (auth + Realtime presence + REST).
// Enabled by VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (see .env.example).
// The anon/publishable key is safe in browser code; RLS policies in
// supabase/schema.sql are what protect the data. NEVER ship service_role.
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabaseClient: SupabaseClient | null = supabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
