"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { PET_SIZES } from "@/lib/labels";
import type { FormState } from "./types";

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function addPet(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor") return { error: "Só tutores cadastram pets." };

  const name = text(fd, "name");
  const size = text(fd, "size");
  const yearRaw = text(fd, "birth_year");
  const birth_year = yearRaw ? Number(yearRaw) : null;
  const thisYear = new Date().getFullYear();

  if (!name) return { error: "Informe o nome do pet." };
  if (!(size in PET_SIZES)) return { error: "Escolha o porte." };
  if (birth_year !== null && (Number.isNaN(birth_year) || birth_year < 1990 || birth_year > thisYear))
    return { error: `Ano de nascimento entre 1990 e ${thisYear}.` };

  const { error } = await supabase.from("pets").insert({
    tutor_id: profile.id,
    name,
    size,
    birth_year,
    breed: text(fd, "breed") || null,
    temperament: text(fd, "temperament") || null,
    notes: text(fd, "notes") || null,
  });
  if (error) return { error: "Não foi possível cadastrar o pet. Tente de novo." };

  revalidatePath("/pets");
  revalidatePath("/inicio");
  return { ok: `${name} foi cadastrado.` };
}

export async function deletePet(fd: FormData) {
  const { supabase, profile } = await requireSession();
  const id = text(fd, "id");
  if (id) await supabase.from("pets").delete().eq("id", id).eq("tutor_id", profile.id);
  revalidatePath("/pets");
  revalidatePath("/inicio");
}
