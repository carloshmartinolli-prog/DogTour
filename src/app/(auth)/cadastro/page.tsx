import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Page({ searchParams }: { searchParams: Promise<{ perfil?: string }> }) {
  const { perfil } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-semibold leading-tight">Criar conta</h1>
      <p className="mb-6 mt-1 text-mute">Leva menos de um minuto.</p>
      <SignUpForm initialRole={perfil === "passeador" ? "walker" : "tutor"} />
      <p className="mt-6 text-center text-sm text-mute">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-bold text-brand-ink">
          Entrar
        </Link>
      </p>
    </>
  );
}
