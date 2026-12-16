import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/auth";
import { brl } from "@/lib/labels";
import { STATUS, fmtWhen, shownStatus, type WalkKind, type WalkStatus } from "@/lib/walks";

export const metadata: Metadata = { title: "Passeios" };

type Row = {
  id: string;
  kind: WalkKind;
  status: WalkStatus;
  scheduled_at: string;
  duration_min: number;
  price: number;
  start_photo_path: string | null;
  pets: { name: string } | null;
  tutor: { full_name: string } | null;
  walker: { profiles: { full_name: string } | null } | null;
};

export default async function Page() {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor" && profile.role !== "walker") redirect("/inicio");
  const isWalker = profile.role === "walker";

  const { data } = await supabase
    .from("walks")
    .select("id, kind, status, scheduled_at, duration_min, price, start_photo_path, pets(name), tutor:profiles!walks_tutor_id_fkey(full_name), walker:walker_profiles(profiles(full_name))")
    .eq(isWalker ? "walker_id" : "tutor_id", profile.id)
    .order("scheduled_at", { ascending: true })
    .limit(200)
    .returns<Row[]>();
  const rows = (data ?? []).map((r) => ({ ...r, shown: shownStatus(r.status, r.scheduled_at, undefined, r.start_photo_path) }));

  const groups = [
    { title: isWalker ? "Precisam da sua resposta" : "Aguardando resposta", items: rows.filter((r) => r.shown === "pendente") },
    { title: "Confirmados", items: rows.filter((r) => r.shown === "aceito" || r.shown === "andamento") },
    { title: "Histórico", items: rows.filter((r) => !["pendente", "aceito", "andamento"].includes(r.shown)).reverse() },
  ];

  return (
    <AppShell role={profile.role} active="/passeios">
      <h1 className="font-display text-3xl font-semibold">Passeios</h1>
      <p className="mt-1 text-mute">{isWalker ? "Pedidos dos tutores e sua agenda confirmada." : "Seus pedidos e passeios marcados."}</p>

      {rows.length === 0 && (
        <div className="mt-6 rounded-3xl bg-card p-6 text-center">
          <p className="font-bold">Nenhum passeio ainda.</p>
          <p className="mt-1 text-sm text-mute">
            {isWalker ? (
              <>
                Mantenha sua{" "}
                <Link href="/agenda" className="font-bold text-brand-ink underline">
                  agenda
                </Link>{" "}
                em dia: os pedidos chegam aqui.
              </>
            ) : (
              <>
                <Link href="/buscar" className="font-bold text-brand-ink underline">
                  Encontre um passeador
                </Link>{" "}
                e peça o passeio de apresentação.
              </>
            )}
          </p>
        </div>
      )}

      {groups.map(
        (g) =>
          g.items.length > 0 && (
            <section key={g.title} className="mt-8">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
                {g.title}
                <span className="rounded-full bg-card px-2 text-sm text-mute">{g.items.length}</span>
              </h2>
              <ul className="grid gap-3">
                {g.items.map((r) => {
                  const other = isWalker ? r.tutor?.full_name : r.walker?.profiles?.full_name;
                  const st = STATUS[r.shown];
                  return (
                    <li key={r.id}>
                      <Link href={`/passeios/${r.id}`} className="flex items-center gap-4 rounded-3xl bg-card p-4 transition hover:bg-line/60">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold">{fmtWhen(r.scheduled_at)}</p>
                          <p className="text-sm text-mute">
                            {r.pets?.name} {isWalker ? "de" : "com"} {other}
                          </p>
                          <p className="mt-1 text-sm">
                            {r.kind === "apresentacao" ? "Apresentação · 15 min · grátis" : `${r.duration_min} min · ${brl(Number(r.price))}`}
                          </p>
                        </div>
                        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${st.cls}`}>{st.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ),
      )}
    </AppShell>
  );
}
