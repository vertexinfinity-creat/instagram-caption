"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

export { isSupabaseConfigured } from "./config";

let supabase: SupabaseClient | undefined;

export function createClient() {
  if (!isSupabaseConfigured()) return null;

  if (!supabase) {
    const { url, key } = getSupabaseConfig();
    supabase = createBrowserClient(url, key);
  }

  return supabase;
}
