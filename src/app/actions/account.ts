"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import type { FormState } from "./types";

/**
 * Exclui a conta do usuário logado (exigência da App Store, da Google Play e da LGPD).
 * 1. o banco confere se pode, marca a conta e lista os arquivos dela;
 * 2. os arquivos saem pela API do Storage (o banco não apaga arquivo direto);
 * 3. o banco apaga o usuário, e o resto cai em cascata.
 */
export async function deleteAccount(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "EXCLUIR") return { error: "Digite EXCLUIR para confirmar." };

  const { data: files, error } = await supabase.rpc("prepare_account_deletion");
  if (error) {
    console.error("[DogTour] Exclusão de conta:", error.code, error.message);
    if (error.code === "P0001") return { error: error.message[0].toUpperCase() + error.message.slice(1) + "." };
    return { error: "Não foi possível excluir agora. Tente de novo em instantes." };
  }

  const byBucket = new Map<string, string[]>();
  for (const f of (files ?? []) as { bucket: string; path: string }[]) byBucket.set(f.bucket, [...(byBucket.get(f.bucket) ?? []), f.path]);
  for (const [bucket, paths] of byBucket) {
    for (let i = 0; i < paths.length; i += 100) {
      const { error: e } = await supabase.storage.from(bucket).remove(paths.slice(i, i + 100));
      // Não trava a exclusão por causa de arquivo: registra para limpar depois.
      if (e) console.error("[DogTour] Arquivos não apagados na exclusão de", profile.id, bucket, e.message);
    }
  }

  const { error: e2 } = await supabase.rpc("delete_my_account");
  if (e2) {
    console.error("[DogTour] Exclusão de conta:", e2.code, e2.message);
    return { error: "Não foi possível excluir agora. Tente de novo em instantes." };
  }
  await supabase.auth.signOut();
  redirect("/conta-excluida");
}
