"use server";

import { requireSession } from "@/lib/auth";

/** Guarda o aparelho para receber avisos (chamado pelo app nativo). */
export async function registerPushToken(token: string, platform: string) {
  const { supabase } = await requireSession();
  if (typeof token !== "string" || token.length < 10 || token.length > 4096) return;
  if (platform !== "android" && platform !== "ios") return;
  const { error } = await supabase.rpc("register_push_token", { p_token: token, p_platform: platform });
  if (error) console.error("[DogTour] Aparelho não registrado:", error.code, error.message);
}
