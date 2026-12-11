import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/auth";
import { cellOf } from "@/lib/labels";
import { AgendaForm } from "./agenda-form";

export const metadata: Metadata = { title: "Agenda" };

export default async function Page() {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor" && profile.role !== "walker") redirect("/inicio");
  const isWalker = profile.role === "walker";

  const { data: rows } = isWalker
    ? await supabase.from("availability").select("day, slot").eq("walker_id", profile.id)
    : await supabase.from("needs").select("day, slot").eq("tutor_id", profile.id);
  const initial = (rows ?? []).map((r: { day: number; slot: number }) => cellOf(r.day, r.slot));

  let verified = true;
  if (isWalker) {
    const { data } = await supabase.from("walker_profiles").select("verification").eq("id", profile.id).single<{ verification: string }>();
    verified = data?.verification === "aprovado";
  }

  return (
    <AppShell role={profile.role} active="/agenda">
      <h1 className="font-display text-3xl font-semibold">{isWalker ? "Sua agenda" : "Agenda do seu cão"}</h1>
      <p className="mb-6 mt-1 text-mute">
        {isWalker
          ? "Marque as faixas em que você pode passear toda semana. Os tutores do seu bairro encontram você por esses horários."
          : "Marque quando seu cão precisa passear. A gente mostra só os passeadores livres nesses horários."}
      </p>

      {isWalker && !verified && (
        <p className="mb-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">
          Sua agenda só aparece na busca depois da verificação.{" "}
          <Link href="/verificacao" className="underline">
            Ver verificação
          </Link>
        </p>
      )}

      <AgendaForm initial={initial} role={profile.role} />

      <p className="mt-4 text-center text-sm text-mute">
        Dica: toque no nome do dia ou na faixa de horário para marcar a coluna ou a linha inteira.
      </p>
      {isWalker && (
        <p className="mt-2 text-center text-sm">
          <Link href={`/passeador/${profile.id}`} className="font-bold text-brand-ink underline">
            Ver meu perfil como o tutor vê
          </Link>
        </p>
      )}
    </AppShell>
  );
}
