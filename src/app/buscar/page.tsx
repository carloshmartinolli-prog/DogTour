import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Avatar, Badges, Rating } from "@/components/walker-bits";
import { requireSession } from "@/lib/auth";
import { brl } from "@/lib/labels";

export const metadata: Metadata = { title: "Buscar passeador" };

type Walker = {
  id: string;
  full_name: string;
  neighborhood: string | null;
  city: string | null;
  avatar_url: string | null;
  bio: string | null;
  experience_years: number | null;
  price_30: number | null;
  price_60: number | null;
  tags: string[];
  is_founder: boolean;
  rating_avg: number;
  rating_count: number;
  matches: number;
  same_neighborhood: boolean;
};

export default async function Page({ searchParams }: { searchParams: Promise<{ todos?: string }> }) {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor") redirect("/inicio");
  const all = (await searchParams).todos === "1";

  const [{ data, error }, { count: needCount }] = await Promise.all([
    supabase.rpc("search_walkers", { p_all: all }),
    supabase.from("needs").select("day", { count: "exact", head: true }).eq("tutor_id", profile.id),
  ]);
  if (error) console.error("[DogTour] Erro na busca:", error.code, error.message);
  const walkers = (data ?? []) as Walker[];
  const needs = needCount ?? 0;

  return (
    <AppShell role={profile.role} active="/buscar">
      <h1 className="font-display text-3xl font-semibold">Passeadores</h1>
      <p className="mt-1 text-mute">
        {profile.city ? `Verificados em ${profile.city}` : "Passeadores verificados"}
        {needs > 0 && !all ? ", livres nos horários do seu cão." : "."}
      </p>

      {!profile.city && (
        <Link href="/perfil" className="mt-4 block rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">
          Informe seu bairro e cidade no perfil para ver quem está perto de você →
        </Link>
      )}
      {needs === 0 && (
        <Link href="/agenda" className="mt-4 block rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">
          Marque a agenda do seu cão para ver primeiro quem está livre nos horários dele →
        </Link>
      )}

      {needs > 0 && (
        <div className="mt-5 flex gap-2 text-sm font-bold">
          <Link href="/buscar" className={`rounded-full px-4 py-2 ${!all ? "bg-ink text-white" : "bg-card text-mute"}`}>
            Livres nos meus horários
          </Link>
          <Link href="/buscar?todos=1" className={`rounded-full px-4 py-2 ${all ? "bg-ink text-white" : "bg-card text-mute"}`}>
            Todos
          </Link>
        </div>
      )}

      {walkers.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-card p-6 text-center">
          <p className="font-bold">
            {needs > 0 && !all ? "Ninguém livre nos seus horários por enquanto." : "Ainda não há passeadores verificados na sua cidade."}
          </p>
          <p className="mt-1 text-sm text-mute">
            {needs > 0 && !all ? (
              <>
                Tente abrir mais horários na{" "}
                <Link href="/agenda" className="font-bold text-brand-ink underline">
                  agenda
                </Link>{" "}
                ou veja{" "}
                <Link href="/buscar?todos=1" className="font-bold text-brand-ink underline">
                  todos os passeadores
                </Link>
                .
              </>
            ) : (
              "Estamos chegando aos poucos, bairro por bairro. Volte em breve."
            )}
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3">
          {walkers.map((w) => (
            <li key={w.id}>
              <Link href={`/passeador/${w.id}`} className="flex gap-4 rounded-3xl bg-card p-4 transition hover:bg-line/60 sm:p-5">
                <Avatar name={w.full_name} url={w.avatar_url} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <b className="text-lg">{w.full_name}</b>
                    <Badges founder={w.is_founder} />
                  </div>
                  <p className="text-sm text-mute">
                    {[w.neighborhood, w.experience_years ? `${w.experience_years} ${w.experience_years === 1 ? "ano" : "anos"} de experiência` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="mt-1">
                    <Rating avg={w.rating_avg} count={w.rating_count} />
                  </div>
                  {needs > 0 && (
                    <p className={`mt-2 text-sm font-bold ${w.matches ? "text-park" : "text-mute"}`}>
                      {w.matches
                        ? `Livre em ${w.matches} de ${needs} ${needs === 1 ? "horário seu" : "horários seus"}`
                        : "Sem horários em comum"}
                      {w.same_neighborhood && " · seu bairro"}
                    </p>
                  )}
                  {w.tags.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-1">
                      {w.tags.slice(0, 4).map((t) => (
                        <span key={t} className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-mute">
                          {t}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
                {w.price_30 != null && (
                  <span className="shrink-0 text-right">
                    <span className="block text-xs text-mute">30 min</span>
                    <b className="font-display text-lg">{brl(w.price_30)}</b>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
