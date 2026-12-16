"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import type { FormState } from "./types";

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** As regras do banco já respondem em português; só deixamos a primeira letra maiúscula. */
function dbError(error: { code?: string; message: string }, fallback: string) {
  console.error("[DogTour] Erro no passeio:", error.code, error.message);
  if (error.code === "P0001" && error.message) return error.message[0].toUpperCase() + error.message.slice(1) + ".";
  return fallback;
}

export async function requestWalk(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor") return { error: "Só tutores pedem passeios." };

  const walker = text(fd, "walker");
  const pet = text(fd, "pet");
  const date = text(fd, "date");
  const time = text(fd, "time");
  const duration = Number(text(fd, "duration"));
  const meeting = text(fd, "meeting");
  const message = text(fd, "message");

  if (!UUID.test(walker)) return { error: "Passeador inválido. Recarregue a página." };
  if (!UUID.test(pet)) return { error: "Escolha o pet." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Escolha o dia e o horário." };
  if (![15, 30, 60].includes(duration)) return { error: "Escolha a duração." };
  if (!meeting) return { error: "Informe o ponto de encontro." };
  if (meeting.length > 200) return { error: "Ponto de encontro muito longo (até 200 caracteres)." };
  if (message.length > 500) return { error: "Mensagem muito longa (até 500 caracteres)." };

  // Brasil não tem horário de verão desde 2019: São Paulo é sempre UTC-3.
  const { data: id, error } = await supabase.rpc("request_walk", {
    p_walker: walker,
    p_pet: pet,
    p_at: `${date}T${time}:00-03:00`,
    p_duration: duration,
    p_meeting: meeting,
    p_message: message || null,
  });
  if (error) return { error: dbError(error, "Não foi possível enviar o pedido. Tente de novo.") };

  revalidatePath("/passeios");
  revalidatePath("/inicio");
  redirect(`/passeios/${id}?enviado=1`);
}

export async function walkAction(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireSession();
  const id = text(fd, "id");
  const op = text(fd, "op");
  const note = text(fd, "note");
  if (!UUID.test(id)) return { error: "Passeio inválido." };
  if (note.length > 300) return { error: "Texto muito longo (até 300 caracteres)." };

  let result;
  let ok: string;
  switch (op) {
    case "accept":
      result = await supabase.rpc("respond_walk", { p_walk: id, p_accept: true, p_note: note || null });
      ok = "Passeio confirmado! O tutor já vê seu contato.";
      break;
    case "refuse":
      result = await supabase.rpc("respond_walk", { p_walk: id, p_accept: false, p_note: note || null });
      ok = "Pedido recusado.";
      break;
    case "cancel":
      result = await supabase.rpc("cancel_walk", { p_walk: id, p_reason: note || null });
      ok = "Passeio cancelado.";
      break;
    case "complete":
      result = await supabase.rpc("complete_walk", { p_walk: id });
      ok = "Passeio concluído. Bom trabalho!";
      break;
    default:
      return { error: "Ação inválida." };
  }
  if (result.error) return { error: dbError(result.error, "Não foi possível atualizar o passeio. Tente de novo.") };

  revalidatePath("/passeios");
  revalidatePath(`/passeios/${id}`);
  revalidatePath("/inicio");
  return { ok };
}

/** Passeador registra o início (a foto já foi enviada direto ao armazenamento). */
export async function startWalk(input: { id: string; photo: string }): Promise<FormState> {
  const { supabase } = await requireSession();
  if (!UUID.test(input.id)) return { error: "Passeio inválido." };
  const { error } = await supabase.rpc("start_walk", { p_walk: input.id, p_photo: input.photo });
  if (error) return { error: dbError(error, "Não foi possível iniciar o passeio. Tente de novo.") };
  revalidatePath(`/passeios/${input.id}`);
  revalidatePath("/passeios");
  revalidatePath("/inicio");
  return { ok: "Passeio iniciado! O tutor já vê a foto." };
}

export async function finishWalk(input: { id: string; photo: string; summary: string }): Promise<FormState> {
  const { supabase } = await requireSession();
  if (!UUID.test(input.id)) return { error: "Passeio inválido." };
  const summary = input.summary.trim();
  if (summary.length < 10) return { error: "Conte em poucas palavras como foi o passeio." };
  if (summary.length > 1000) return { error: "Resumo muito longo (até 1000 caracteres)." };
  const { error } = await supabase.rpc("finish_walk", { p_walk: input.id, p_photo: input.photo, p_summary: summary });
  if (error) return { error: dbError(error, "Não foi possível finalizar o passeio. Tente de novo.") };
  revalidatePath(`/passeios/${input.id}`);
  revalidatePath("/passeios");
  revalidatePath("/inicio");
  return { ok: "Passeio finalizado. Bom trabalho!" };
}

export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor") return { error: "Só o tutor avalia o passeio." };
  const id = text(fd, "id");
  if (!UUID.test(id)) return { error: "Passeio inválido." };
  const keys = ["punctuality", "care", "communication", "route_score"] as const;
  const scores = Object.fromEntries(keys.map((k) => [k, Number(text(fd, k))]));
  if (keys.some((k) => !Number.isInteger(scores[k]) || scores[k] < 1 || scores[k] > 5)) return { error: "Dê de 1 a 5 estrelas em cada item." };
  const comment = text(fd, "comment");
  if (comment.length > 1000) return { error: "Comentário muito longo (até 1000 caracteres)." };

  const { data: walk } = await supabase.from("walks").select("walker_id").eq("id", id).eq("tutor_id", profile.id).maybeSingle<{ walker_id: string }>();
  if (!walk) return { error: "Passeio não encontrado." };

  const { error } = await supabase.from("reviews").insert({ walk_id: id, tutor_id: profile.id, walker_id: walk.walker_id, ...scores, comment: comment || null });
  if (error) {
    console.error("[DogTour] Erro na avaliação:", error.code, error.message);
    if (error.code === "23505") return { error: "Você já avaliou esse passeio." };
    if (error.code === "42501") return { error: "O prazo para avaliar esse passeio (14 dias) acabou." };
    return { error: "Não foi possível salvar a avaliação. Tente de novo." };
  }
  revalidatePath(`/passeios/${id}`);
  revalidatePath(`/passeador/${walk.walker_id}`);
  revalidatePath("/buscar");
  revalidatePath("/inicio");
  return { ok: "Obrigado! Sua avaliação ajuda outros tutores." };
}
