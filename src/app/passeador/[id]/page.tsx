import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Avatar, Badges, Rating } from "@/components/walker-bits";
import { WeekView } from "@/components/week-view";
import { firstName, requireSession } from "@/lib/auth";
import { todaySP } from "@/lib/dates";
import { brl, cellOf } from "@/lib/labels";
import { REVIEW_CRITERIA, requestNow } from "@/lib/walks";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Passeador" };

type WalkerRow = {
  bio: string | null;
  experience_years: number | null;
  price_30: number | null;
  price_60: number | null;
  tags: string[];
  verification: string;
  is_founder: boolean;
  rating_avg: number;
  rating_count: number;
  profiles: { full_name: string; neighborhood: string | null; city: string | null; avatar_url: string | null } | null;
};
type Review = {
  id: string;
  punctuality: number;
  care: number;
  communication: number;
  route_score: number;
  comment: string | null;
  created_at: string;
  tutor: { full_name: string } | null;
};
type Cell = { day: number; slot: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, profile } = await requireSession();
  const isSelf = profile.id === id;

  const [{ data: w }, { data: free }, { data: mine }, { data: reviews }] = await Promise.all([
    supabase
      .from("walker_profiles")
      .select("bio, experience_years, price_30, price_60, tags, verification, is_founder, rating_avg, rating_count, profiles(full_name, neighborhood, city, avatar_url)")
      .eq("id", id)
      .maybeSingle<WalkerRow>(),
    supabase.from("availability").select("day, slot").eq("walker_id", id).returns<Cell[]>(),
    profile.role === "tutor"
      ? supabase.from("needs").select("day, slot").eq("tutor_id", profile.id).returns<Cell[]>()
      : Promise.resolve({ data: null }),
    supabase
      .from("reviews")
      .select("id, punctuality, care, communication, route_score, comment, created_at, tutor:profiles!reviews_tutor_id_fkey(full_name)")
      .eq("walker_id", id)
      .order("created_at", { ascending: false })
      .limit(10)
      .returns<Review[]>(),
  ]);

  // Só passeadores verificados ficam visíveis; o próprio passeador e o admin sempre veem.
  if (!w?.profiles || (w.verification !== "aprovado" && !isSelf && profile.role !== "admin")) notFound();
  const p = w.profiles;
  const freeSet = new Set((free ?? []).map((c) => cellOf(c.day, c.slot)));
  const mineSet = mine ? new Set(mine.map((c) => cellOf(c.day, c.slot))) : undefined;
  const matches = mineSet ? [...mineSet].filter((c) => freeSet.has(c)).length : 0;

  // Dados do pedido de passeio (só para tutor vendo passeador verificado).
  let request: { pets: { id: string; name: string }[]; intro: boolean; openIntro: string | null } | null = null;
  if (profile.role === "tutor" && w.verification === "aprovado") {
    const [{ data: pets }, { data: introDone }, { data: open }] = await Promise.all([
      supabase.from("pets").select("id, name").eq("tutor_id", profile.id).order("created_at").returns<{ id: string; name: string }[]>(),
      supabase.rpc("intro_done", { p_tutor: profile.id, p_walker: id }),
      supabase
        .from("walks")
        .select("id")
        .eq("tutor_id", profile.id)
        .eq("walker_id", id)
        .eq("kind", "apresentacao")
        .or(`status.eq.aceito,and(status.eq.pendente,scheduled_at.gt.${new Date(requestNow()).toISOString()})`)
        .limit(1)
        .returns<{ id: string }[]>(),
    ]);
    request = { pets: pets ?? [], intro: !introDone, openIntro: open?.[0]?.id ?? null };
  }

  return (
    <AppShell role={profile.role} active={profile.role === "tutor" ? "/buscar" : "/agenda"}>
      {profile.role === "tutor" && (
        <Link href="/buscar" className="mb-4 inline-block text-sm font-bold text-mute hover:text-ink">
          ← Voltar para a busca
        </Link>
      )}
      {isSelf && (
        <p className="mb-4 rounded-2xl bg-card px-4 py-3 text-sm text-mute">
          É assim que os tutores veem seu perfil.{" "}
          {w.verification !== "aprovado" && <b className="text-brand-ink">Ele só aparece na busca depois da verificação.</b>}
        </p>
      )}

      <div className="flex items-start gap-4">
        <Avatar name={p.full_name} url={p.avatar_url} size="size-20" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold">{p.full_name}</h1>
          <p className="text-mute">{[p.neighborhood, p.city].filter(Boolean).join(", ")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {w.verification === "aprovado" && <Badges founder={w.is_founder} />}
            <Rating avg={w.rating_avg} count={w.rating_count} />
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {[
          ["30 minutos", w.price_30],
          ["60 minutos", w.price_60],
        ].map(([label, v]) => (
          <div key={label as string} className="rounded-2xl bg-card p-4">
            <span className="block text-sm text-mute">{label}</span>
            <b className="font-display text-2xl">{brl(v as number | null) ?? "—"}</b>
          </div>
        ))}
      </div>

      {(w.bio || w.experience_years || w.tags.length > 0) && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold">Sobre</h2>
          {w.experience_years ? (
            <p className="mt-1 text-sm font-bold text-mute">
              {w.experience_years} {w.experience_years === 1 ? "ano" : "anos"} de experiência
            </p>
          ) : null}
          {w.bio && <p className="mt-2 whitespace-pre-line">{w.bio}</p>}
          {w.tags.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-1.5">
              {w.tags.map((t) => (
                <span key={t} className="rounded-full bg-card px-3 py-1 text-sm font-semibold">
                  {t}
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold">Agenda da semana</h2>
          {mineSet && mineSet.size > 0 && (
            <span className={`text-sm font-bold ${matches ? "text-park" : "text-mute"}`}>
              {matches ? `Livre em ${matches} de ${mineSet.size} horários seus` : "Sem horários em comum"}
            </span>
          )}
        </div>
        <div className="mt-3 rounded-3xl bg-card p-3 sm:p-5">
          {freeSet.size ? <WeekView free={freeSet} mine={mineSet} /> : <p className="p-3 text-center text-sm text-mute">Agenda ainda não preenchida.</p>}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">Avaliações</h2>
        {reviews && reviews.length > 0 ? (
          <>
            <ul className="mt-3 grid gap-x-6 gap-y-1 rounded-2xl bg-card p-4 text-sm sm:grid-cols-2">
              {REVIEW_CRITERIA.map((c) => {
                const avg = reviews.reduce((sum, r) => sum + r[c.key], 0) / reviews.length;
                return (
                  <li key={c.key} className="flex justify-between gap-2">
                    <span className="text-mute">{c.label}</span>
                    <b>★ {avg.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b>
                  </li>
                );
              })}
            </ul>
            <ul className="mt-3 grid gap-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl bg-card p-4">
                <p className="text-sm font-bold">
                  ★ {((r.punctuality + r.care + r.communication + r.route_score) / 4).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}
                  <span className="ml-2 font-normal text-mute">
                    {r.tutor?.full_name ? `${firstName(r.tutor.full_name)} · ` : ""}
                    {new Date(r.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                  </span>
                </p>
                {r.comment && <p className="mt-1">{r.comment}</p>}
              </li>
            ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 rounded-2xl bg-card p-4 text-sm text-mute">
            Ainda sem avaliações. Todo primeiro passeio começa com um passeio de apresentação, para vocês se conhecerem.
          </p>
        )}
      </section>

      {request && (
        <section id="pedir" className="mt-8 scroll-mt-20">
          <h2 className="mb-3 font-display text-xl font-semibold">{request.intro ? "Conhecer " + firstName(p.full_name) : "Agendar passeio"}</h2>
          {request.openIntro ? (
            <Link href={`/passeios/${request.openIntro}`} className="block rounded-2xl bg-brand-soft p-4 font-semibold text-brand-ink">
              Você já tem um passeio de apresentação com {firstName(p.full_name)} em andamento. Ver pedido →
            </Link>
          ) : request.pets.length === 0 ? (
            <Link href="/pets" className="block rounded-2xl bg-brand-soft p-4 font-semibold text-brand-ink">
              Cadastre seu pet antes de pedir um passeio →
            </Link>
          ) : (
            <RequestForm
              walkerId={id}
              walkerFirstName={firstName(p.full_name)}
              free={[...freeSet]}
              pets={request.pets}
              intro={request.intro}
              price30={w.price_30}
              price60={w.price_60}
              today={todaySP()}
              now={requestNow()}
            />
          )}
        </section>
      )}
    </AppShell>
  );
}
