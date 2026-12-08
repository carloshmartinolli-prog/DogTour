"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { addDays, todaySP } from "@/lib/dates";
import type { FormState } from "./types";

export type VerificationInput = {
  document_path: string;
  selfie_path: string;
  background_check_path: string;
  background_check_date: string;
};

export async function submitVerification(input: VerificationInput): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "walker") return { error: "Só passeadores enviam verificação." };

  const prefix = `${profile.id}/`;
  const paths = [input.document_path, input.selfie_path, input.background_check_path];
  if (paths.some((p) => typeof p !== "string" || !p.startsWith(prefix) || p.includes(".."))) return { error: "Arquivos inválidos. Envie de novo." };

  const date = String(input.background_check_date ?? "");
  const today = todaySP();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Informe a data de emissão da certidão." };
  if (date > today) return { error: "A data de emissão da certidão não pode ser no futuro." };
  if (date < addDays(today, -90)) return { error: "A certidão precisa ter sido emitida nos últimos 90 dias. Emita uma nova, é gratuito." };

  const { error } = await supabase.from("verifications").insert({ walker_id: profile.id, ...input, background_check_date: date });
  if (error) {
    if (error.code === "23505") return { error: "Você já tem documentos em análise. Aguarde o resultado." };
    return { error: "Não foi possível enviar agora. Tente de novo em instantes." };
  }
  revalidatePath("/verificacao");
  revalidatePath("/inicio");
  return { ok: "Documentos enviados! A análise costuma levar até 2 dias úteis." };
}

export async function reviewVerification(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "admin") return { error: "Apenas administradores." };

  const id = String(fd.get("id") ?? "");
  const decision = String(fd.get("decision") ?? "");
  const note = String(fd.get("note") ?? "").trim();
  if (decision !== "aprovado" && decision !== "recusado") return { error: "Escolha aprovar ou recusar." };
  if (decision === "recusado" && !note) return { error: "Explique o motivo da recusa. O passeador verá essa mensagem." };

  const { error } = await supabase.rpc("review_verification", { p_id: id, p_status: decision, p_note: note || null });
  if (error) return { error: error.message.includes("já analisada") ? "Essa verificação já foi analisada." : "Não foi possível salvar a decisão." };

  revalidatePath("/admin/verificacoes");
  revalidatePath("/inicio");
  return { ok: decision === "aprovado" ? "Passeador aprovado." : "Verificação recusada." };
}
