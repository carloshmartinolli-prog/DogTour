"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { CELL_COUNT } from "@/lib/labels";
import type { FormState } from "./types";

export async function saveWeek(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor" && profile.role !== "walker") return { error: "Só tutores e passeadores têm agenda." };

  const cells = [...new Set(fd.getAll("cells").map((v) => Number(v)))];
  if (cells.some((c) => !Number.isInteger(c) || c < 0 || c >= CELL_COUNT)) return { error: "Horário inválido. Recarregue a página." };

  const { error } = await supabase.rpc("set_my_week", { p_cells: cells });
  if (error) {
    console.error("[DogTour] Erro ao salvar agenda:", error.code, error.message);
    return { error: "Não foi possível salvar a agenda. Tente de novo." };
  }

  revalidatePath("/agenda");
  revalidatePath("/inicio");
  revalidatePath("/buscar");
  if (cells.length === 0) return { ok: "Agenda salva, sem horários marcados." };
  return { ok: profile.role === "walker" ? "Agenda salva! Os tutores já veem seus horários." : "Agenda salva! Veja quem está livre nesses horários." };
}
