import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/auth";
import { addDays, formatDateBR, formatDateTimeBR, todaySP } from "@/lib/dates";
import { VERIFICATION, type Verification } from "@/lib/labels";
import { VerificationForm } from "./verification-form";

export const metadata: Metadata = { title: "Verificação" };

type Row = { status: Verification; reviewer_note: string | null; submitted_at: string; reviewed_at: string | null; background_check_date: string };

export default async function Page() {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "walker") redirect("/inicio");

  const { data: last } = await supabase
    .from("verifications")
    .select("status, reviewer_note, submitted_at, reviewed_at, background_check_date")
    .eq("walker_id", profile.id)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle<Row>();

  const status: Verification = last?.status ?? "pendente";
  const canSubmit = status === "pendente" || status === "recusado";
  const today = todaySP();

  return (
    <AppShell role={profile.role} active="/verificacao">
      <h1 className="font-display text-3xl font-semibold">Verificação</h1>
      <p className="mt-1 text-mute">
        É o que mostra ao tutor que você é quem diz ser. Só passeadores verificados aparecem na busca.
      </p>

      <div
        className={`mt-6 rounded-3xl p-5 ${status === "aprovado" ? "bg-park-soft text-park" : status === "recusado" ? "bg-card" : "bg-brand-soft text-brand-ink"}`}
      >
        <b className="text-lg">{VERIFICATION[status].label}</b>
        {status === "pendente" && <p className="mt-1 text-ink">Envie os três documentos abaixo para começar a receber pedidos.</p>}
        {status === "em_analise" && last && (
          <p className="mt-1 text-ink">Enviado em {formatDateTimeBR(last.submitted_at)}. A análise costuma levar até 2 dias úteis.</p>
        )}
        {status === "aprovado" && last && (
          <p className="mt-1 text-ink">
            Aprovado em {formatDateTimeBR(last.reviewed_at ?? last.submitted_at)}. Seu perfil já mostra o selo de verificado. Certidão emitida em{" "}
            {formatDateBR(last.background_check_date)}.
          </p>
        )}
        {status === "recusado" && last && (
          <div className="mt-2 text-ink">
            <p className="font-semibold">Motivo:</p>
            <p>{last.reviewer_note}</p>
            <p className="mt-2 text-sm text-mute">Corrija o que foi pedido e envie de novo abaixo.</p>
          </div>
        )}
      </div>

      {canSubmit && (
        <>
          <h2 className="mb-2 mt-10 font-display text-2xl font-semibold">Enviar documentos</h2>
          <ul className="mb-6 grid gap-1 text-sm text-mute">
            <li>Fotos nítidas, sem reflexo, com todos os dados legíveis.</li>
            <li>Arquivos em JPG, PNG, WEBP ou PDF, com até 10 MB cada.</li>
            <li>Seus documentos só são vistos pela equipe do DogTour. Nunca aparecem no seu perfil.</li>
          </ul>
          <VerificationForm userId={profile.id} today={today} minDate={addDays(today, -90)} />
        </>
      )}
    </AppShell>
  );
}
