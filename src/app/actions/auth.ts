"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";
import type { FormState } from "./types";

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONFIG_ERROR = "O DogTour está sem conexão com o banco de dados. Abra /status para ver o diagnóstico.";

/** Cria o cliente sem derrubar a página se a configuração estiver errada. */
async function client() {
  try {
    return await createClient();
  } catch (e) {
    unstable_rethrow(e);
    console.error("[DogTour] Falha ao conectar no Supabase. Confira as variáveis de ambiente.", e);
    return null;
  }
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!EMAIL.test(email) || !password) return { error: "Preencha e-mail e senha." };

  const supabase = await client();
  if (!supabase) return { error: CONFIG_ERROR };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 0 || error.name === "AuthRetryableFetchError") {
      console.error("[DogTour] Supabase não respondeu no login.", error);
      return { error: CONFIG_ERROR };
    }
    if (error.code === "email_not_confirmed") return { error: "Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada." };
    return { error: "E-mail ou senha incorretos." };
  }
  redirect("/inicio");
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const role = text(fd, "role");
  const full_name = text(fd, "full_name");
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const neighborhood = text(fd, "neighborhood");
  const city = text(fd, "city");
  const phone = text(fd, "phone");

  if (role !== "tutor" && role !== "walker") return { error: "Escolha se você é tutor ou passeador." };
  if (full_name.length < 2) return { error: "Informe seu nome completo." };
  if (!EMAIL.test(email)) return { error: "Informe um e-mail válido." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (!neighborhood || !city) return { error: "Informe seu bairro e sua cidade." };
  if (fd.get("terms") !== "on") return { error: "Para criar a conta, aceite os termos de uso." };

  const supabase = await client();
  if (!supabase) return { error: CONFIG_ERROR };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name, neighborhood, city, phone },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/inicio`,
    },
  });
  if (error) {
    console.error("[DogTour] Erro no cadastro:", error.code, error.status, error.message);
    if (error.status === 0 || error.name === "AuthRetryableFetchError") return { error: CONFIG_ERROR };
    if (error.code === "user_already_exists") return { error: "Já existe uma conta com esse e-mail. Tente entrar." };
    if (error.code === "over_email_send_rate_limit" || error.status === 429)
      return { error: "Muitos cadastros em pouco tempo. Aguarde alguns minutos e tente de novo." };
    if (error.code === "weak_password") return { error: "Senha fraca. Use letras e números, com pelo menos 8 caracteres." };
    return { error: "Não foi possível criar a conta agora. Tente de novo em instantes." };
  }
  if (data.session) redirect("/inicio");
  return { ok: `Conta criada! Enviamos um link de confirmação para ${email}. Abra o e-mail para ativar sua conta.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
