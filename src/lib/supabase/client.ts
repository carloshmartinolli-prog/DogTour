"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Cliente Supabase para o navegador (usado para enviar arquivos direto ao Storage). */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createBrowserClient(url, key);
}
