"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for use in Client Components. Safe to call repeatedly;
 * `createBrowserClient` memoizes internally per the @supabase/ssr package. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
