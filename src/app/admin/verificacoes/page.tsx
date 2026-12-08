import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/auth";
import { addDays, formatDateBR, formatDateTimeBR, todaySP } from "@/lib/dates";
import { VERIFICATION, type Verification } from "@/lib/labels";
import { Decision } from "./decision";

export const metadata: Metadata = { title: "Verificações" };

type Row = {
  id: string;
  walker_id: string;
  document_path: string;
  selfie_path: string;
  background_check_path: string;
  background_check_date: string;
  status: Verification;
  reviewer_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
};

type Person = { id: string; full_name: string; neighborhood: string | null; city: string | null };

export default async function Page() {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "admin") redirect("/inicio");

  const cols = "id, walker_id, document_path, selfie_path, background_check_path, background_check_date, status, reviewer_note, submitted_at, reviewed_at";
  const [{ data: open }, { data: done }] = await Promise.all([
    supabase.from("verifications").select(cols).eq("status", "em_analise").order("submitted_at").returns<Row[]>(),
    supabase.from("verifications").select(cols).neq("status", "em_analise").order("reviewed_at", { ascending: false }).limit(20).returns<Row[]>(),
  ]);

  const all = [...(open ?? []), ...(done ?? [])];
  const ids = [...new Set(all.map((r) => r.walker_id))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, neighborhood, city").in("id", ids).returns<Person[]>()
    : { data: [] as Person[] };
  const who = new Map((people ?? []).map((p) => [p.id, p]));

  const paths = (open ?? []).flatMap((r) => [r.document_path, r.selfie_path, r.background_check_path]);
  const { data: signed } = paths.length ? await supabase.storage.from("verificacoes").createSignedUrls(paths, 60 * 15) : { data: [] };
  const url = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const limit = addDays(todaySP(), -90);

  return (
    <AppShell role={profile.role} active="/admin/verificacoes">
      <h1 className="font-display text-3xl font-semibold">Verificações</h1>
      <p className="mt-1 text-mute">
        {open?.length ? `${open.length} ${open.length > 1 ? "passeadores aguardam" : "passeador aguarda"} análise.` : "Nenhuma verificação aguardando análise."}
      </p>

      <ul className="mt-6 grid gap-4">
        {(open ?? []).map((r) => {
          const p = who.get(r.walker_id);
          const docs = [
            ["Documento", r.document_path],
            ["Selfie", r.selfie_path],
            ["Certidão", r.background_check_path],
          ] as const;
          return (
            <li key={r.id} className="rounded-3xl bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <b className="text-lg">{p?.full_name ?? "Passeador"}</b>
                <span className="text-sm text-mute">Enviado em {formatDateTimeBR(r.submitted_at)}</span>
              </div>
              <p className="text-sm text-mute">{[p?.neighborhood, p?.city].filter(Boolean).join(", ")}</p>
              <p className={`mt-2 text-sm font-semibold ${r.background_check_date < limit ? "text-brand-ink" : "text-park"}`}>
                Certidão emitida em {formatDateBR(r.background_check_date)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {docs.map(([label, path]) => (
                  <a
                    key={label}
                    href={url.get(path) ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-ink"
                  >
                    Abrir {label.toLowerCase()}
                  </a>
                ))}
              </div>
              <details className="mt-3 text-sm text-mute">
                <summary className="cursor-pointer font-semibold">O que conferir</summary>
                <ul className="mt-2 grid list-disc gap-1 pl-5">
                  <li>O nome do documento é o mesmo do cadastro.</li>
                  <li>O rosto da selfie é o mesmo da foto do documento.</li>
                  <li>A certidão está no nome e CPF do documento, sem registros, e foi emitida há até 90 dias.</li>
                  <li>Na dúvida, confira a autenticidade da certidão no site do órgão que a emitiu.</li>
                </ul>
              </details>
              <Decision id={r.id} />
            </li>
          );
        })}
      </ul>

      {done && done.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-display text-2xl font-semibold">Analisadas recentemente</h2>
          <ul className="grid gap-2">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[1.5px] border-line px-4 py-3">
                <span>
                  <b>{who.get(r.walker_id)?.full_name ?? "Passeador"}</b>
                  {r.reviewer_note && <span className="block text-sm text-mute">{r.reviewer_note}</span>}
                </span>
                <span className="text-sm">
                  <span className={`font-bold ${r.status === "aprovado" ? "text-park" : "text-mute"}`}>{VERIFICATION[r.status].label}</span>
                  {r.reviewed_at && <span className="text-mute"> · {formatDateTimeBR(r.reviewed_at)}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </AppShell>
  );
}
