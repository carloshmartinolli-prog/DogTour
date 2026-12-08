"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import type { FormState } from "./types";

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const money = (v: string) => (v ? Number(v.replace(",", ".")) : null);

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  const full_name = text(fd, "full_name");
  if (full_name.length < 2) return { error: "Informe seu nome completo." };

  const { error: e1 } = await supabase
    .from("profiles")
    .update({ full_name, neighborhood: text(fd, "neighborhood") || null, city: text(fd, "city") || null })
    .eq("id", profile.id);
  const { error: e2 } = await supabase.from("profile_private").update({ phone: text(fd, "phone") || null }).eq("id", profile.id);
  if (e1 || e2) return { error: "Não foi possível salvar. Confira os campos e tente de novo." };

  if (profile.role === "walker") {
    const price_30 = money(text(fd, "price_30"));
    const price_60 = money(text(fd, "price_60"));
    const expRaw = text(fd, "experience_years");
    const experience_years = expRaw ? Number(expRaw) : null;
    if ([price_30, price_60, experience_years].some((n) => n !== null && (Number.isNaN(n) || n < 0)))
      return { error: "Preços e experiência precisam ser números positivos." };
    const tags = text(fd, "tags")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    const { error } = await supabase
      .from("walker_profiles")
      .update({ bio: text(fd, "bio") || null, experience_years, price_30, price_60, tags })
      .eq("id", profile.id);
    if (error) return { error: "Não foi possível salvar o perfil profissional." };
  }

  revalidatePath("/perfil");
  revalidatePath("/inicio");
  return { ok: "Perfil salvo." };
}
