import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { firstName, requireSession } from "@/lib/auth";
import { VERIFICATION, type Verification } from "@/lib/labels";
import { fmtWhen, requestNow } from "@/lib/walks";

export const metadata: Metadata = { title: "Início" };

type Step = { done: boolean; title: string; text: string; href?: string; soon?: boolean };

export default async function Page() {
  const { supabase, profile } = await requireSession();
  let steps: Step[];
  let badge: { label: string; tone: string } | null = null;

  if (profile.role === "admin") {
    const { count } = await supabase.from("verifications").select("id", { count: "exact", head: true }).eq("status", "em_analise");
    const n = count ?? 0;
    return (
      <AppShell role={profile.role} active="/inicio">
        <h1 className="font-display text-3xl font-semibold">Olá, {firstName(profile.full_name)}</h1>
        <p className="mt-1 text-mute">Painel de administração do DogTour.</p>
        <Link href="/admin/verificacoes" className="mt-6 flex items-center justify-between gap-4 rounded-3xl bg-card p-5">
          <span>
            <b className="block text-lg">Verificações de passeadores</b>
            <span className="text-sm text-mute">{n ? `${n} aguardando sua análise` : "Nada pendente agora"}</span>
          </span>
          <span className={`grid size-12 place-items-center rounded-full font-display text-xl font-semibold ${n ? "bg-brand text-white" : "bg-white text-mute"}`}>{n}</span>
        </Link>
      </AppShell>
    );
  }

  if (profile.role === "walker") {
    const { data: w } = await supabase
      .from("walker_profiles")
      .select("bio, price_30, verification")
      .eq("id", profile.id)
      .single<{ bio: string | null; price_30: number | null; verification: Verification }>();
    const { count: slots } = await supabase.from("availability").select("day", { count: "exact", head: true }).eq("walker_id", profile.id);
    const v = w?.verification ?? "pendente";
    badge = VERIFICATION[v];
    steps = [
      { done: !!(w?.bio && w?.price_30), title: "Monte seu perfil profissional", text: "Bio, experiência e preços de 30 e 60 minutos.", href: "/perfil" },
      { done: v === "aprovado", title: v === "em_analise" ? "Documentos em análise" : "Envie seus documentos", text: v === "em_analise" ? "Você será avisado assim que a análise terminar." : "Documento, selfie e certidão de antecedentes. É o que dá confiança ao tutor.", href: "/verificacao" },
      { done: (slots ?? 0) > 0, title: "Abra sua agenda", text: "Marque os horários em que você está livre na semana.", href: "/agenda" },
      { done: false, title: "Cadastre seus percursos", text: "Os tutores veem suas rotas antes de contratar.", soon: true },
    ];
  } else {
    const [{ count }, { count: needs }, { count: walks }] = await Promise.all([
      supabase.from("pets").select("id", { count: "exact", head: true }).eq("tutor_id", profile.id),
      supabase.from("needs").select("day", { count: "exact", head: true }).eq("tutor_id", profile.id),
      supabase.from("walks").select("id", { count: "exact", head: true }).eq("tutor_id", profile.id),
    ]);
    steps = [
      { done: !!profile.neighborhood, title: "Complete seu perfil", text: "Bairro e cidade para mostrar passeadores perto de você.", href: "/perfil" },
      { done: (count ?? 0) > 0, title: "Cadastre seu pet", text: "Porte e temperamento ajudam o passeador a se preparar.", href: "/pets" },
      { done: (needs ?? 0) > 0, title: "Marque a agenda do seu cão", text: "Os horários em que ele precisa passear.", href: "/agenda" },
      { done: (walks ?? 0) > 0, title: "Peça o passeio de apresentação", text: "Encontre um passeador livre nos seus horários e marque 15 minutos grátis para se conhecerem.", href: "/buscar" },
    ];
  }

  const done = steps.filter((s) => s.done).length;

  // Pedidos aguardando resposta do passeador e o próximo passeio confirmado.
  const mine = profile.role === "walker" ? "walker_id" : "tutor_id";
  const now = requestNow();
  const nowIso = new Date(now).toISOString();
  const [{ count: pendingCount }, { data: next }] = await Promise.all([
    supabase.from("walks").select("id", { count: "exact", head: true }).eq(mine, profile.id).eq("status", "pendente").gt("scheduled_at", nowIso),
    supabase
      .from("walks")
      .select("id, scheduled_at, kind, pets(name)")
      .eq(mine, profile.id)
      .eq("status", "aceito")
      .gt("scheduled_at", new Date(now - 2 * 60 * 60 * 1000).toISOString())
      .order("scheduled_at")
      .limit(1)
      .returns<{ id: string; scheduled_at: string; kind: string; pets: { name: string } | null }[]>(),
  ]);
  const pendingN = pendingCount ?? 0;

  // Tutor: último passeio concluído nos últimos 14 dias ainda sem avaliação.
  let toReview: { id: string; walker: string } | null = null;
  if (profile.role === "tutor") {
    const { data: done } = await supabase
      .from("walks")
      .select("id, walker:walker_profiles(profiles(full_name))")
      .eq("tutor_id", profile.id)
      .eq("status", "concluido")
      .gt("finished_at", new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString())
      .order("finished_at", { ascending: false })
      .limit(10)
      .returns<{ id: string; walker: { profiles: { full_name: string } | null } | null }[]>();
    if (done?.length) {
      const { data: reviewed } = await supabase.from("reviews").select("walk_id").in("walk_id", done.map((d) => d.id)).returns<{ walk_id: string }[]>();
      const seen = new Set((reviewed ?? []).map((r) => r.walk_id));
      const first = done.find((d) => !seen.has(d.id));
      if (first) toReview = { id: first.id, walker: first.walker?.profiles?.full_name ?? "o passeador" };
    }
  }
  const nextWalk = next?.[0];

  return (
    <AppShell role={profile.role} active="/inicio">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">Olá, {firstName(profile.full_name)}</h1>
        {badge && (
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${badge.tone === "park" ? "bg-park-soft text-park" : "bg-brand-soft text-brand-ink"}`}>
            {badge.label}
          </span>
        )}
      </div>
      <p className="mt-1 text-mute">
        {profile.role === "walker" ? "Prepare seu perfil para receber pedidos." : "Vamos preparar tudo para o primeiro passeio."}
      </p>

      {(pendingN > 0 || nextWalk || toReview) && (
        <div className="mt-6 grid gap-3">
          {toReview && (
            <Link href={`/passeios/${toReview.id}`} className="flex items-center justify-between gap-4 rounded-3xl bg-brand-soft p-5">
              <span>
                <b className="block text-lg text-brand-ink">Como foi o passeio com {firstName(toReview.walker)}?</b>
                <span className="text-sm text-mute">Veja as fotos e o resumo, e deixe sua avaliação.</span>
              </span>
              <span className="text-2xl text-brand" aria-hidden="true">★</span>
            </Link>
          )}
          {pendingN > 0 && (
            <Link href="/passeios" className="flex items-center justify-between gap-4 rounded-3xl bg-brand p-5 text-white">
              <span>
                <b className="block text-lg">
                  {profile.role === "walker"
                    ? `${pendingN} ${pendingN === 1 ? "pedido novo" : "pedidos novos"}`
                    : `${pendingN} ${pendingN === 1 ? "pedido aguardando" : "pedidos aguardando"} resposta`}
                </b>
                <span className="text-sm opacity-90">{profile.role === "walker" ? "Responda rápido: tutor bem atendido volta." : "O passeador responde por aqui."}</span>
              </span>
              <span className="font-bold">Ver →</span>
            </Link>
          )}
          {nextWalk && (
            <Link href={`/passeios/${nextWalk.id}`} className="flex items-center justify-between gap-4 rounded-3xl bg-park-soft p-5">
              <span>
                <span className="block text-sm font-bold text-park">Próximo passeio{nextWalk.kind === "apresentacao" ? " · apresentação" : ""}</span>
                <b className="block text-lg">{fmtWhen(nextWalk.scheduled_at)}</b>
                {nextWalk.pets?.name && <span className="text-sm text-mute">com {nextWalk.pets.name}</span>}
              </span>
              <span className="font-bold text-park">Ver →</span>
            </Link>
          )}
        </div>
      )}

      <div className="mt-6 rounded-3xl bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold">Primeiros passos</h2>
          <span className="text-sm font-bold text-mute">
            {done} de {steps.length}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-brand" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
        <ol className="mt-5 grid gap-3">
          {steps.map((s) => {
            const body = (
              <div className={`flex items-start gap-3 rounded-2xl bg-white p-4 ${s.soon ? "opacity-60" : ""}`}>
                <span
                  className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-sm font-bold ${s.done ? "bg-park text-white" : "border-2 border-line"}`}
                  aria-hidden="true"
                >
                  {s.done ? "✓" : ""}
                </span>
                <span className="flex-1">
                  <b className="block">{s.title}</b>
                  <span className="text-sm text-mute">{s.text}</span>
                </span>
                {s.soon ? (
                  <span className="whitespace-nowrap rounded-full bg-card px-2 py-1 text-xs font-bold text-mute">Em breve</span>
                ) : (
                  !s.done && <span className="whitespace-nowrap font-bold text-brand-ink">Fazer</span>
                )}
              </div>
            );
            return <li key={s.title}>{s.href && !s.soon ? <Link href={s.href}>{body}</Link> : body}</li>;
          })}
        </ol>
      </div>
    </AppShell>
  );
}
