import "server-only";
import { redirect, unstable_rethrow } from "next/navigation";
import { createClient } from "./supabase/server";

export type Role = "tutor" | "walker" | "admin";

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  neighborhood: string | null;
  city: string | null;
  avatar_url: string | null;
};

/** Usuário logado e seu perfil, ou null. */
export async function getSession() {
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (e) {
    unstable_rethrow(e); // sinais internos do Next (ex.: rota dinâmica no build) não são erro
    console.error("[DogTour] Falha ao conectar no Supabase. Confira as variáveis de ambiente.", e);
    return null;
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, neighborhood, city, avatar_url")
    .eq("id", user.id)
    .single<Profile>();
  if (!profile) return null;
  return { supabase, user, profile };
}

/** Igual a getSession, mas manda para o login se não houver sessão. */
export async function requireSession() {
  const s = await getSession();
  if (!s) redirect("/entrar");
  return s;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0];
