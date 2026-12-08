import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-semibold leading-tight">Entrar</h1>
      <p className="mb-6 mt-1 text-mute">Bom te ver de novo.</p>
      {erro === "link" && (
        <p className="mb-4 rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">
          O link de confirmação expirou ou já foi usado. Entre com seu e-mail e senha.
        </p>
      )}
      <LoginForm />
      <p className="mt-6 text-center text-sm text-mute">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-bold text-brand-ink">
          Criar conta
        </Link>
      </p>
    </>
  );
}
