import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Avatar } from "@/components/walker-bits";
import { firstName, requireSession } from "@/lib/auth";
import { PET_SIZES, brl, type PetSize } from "@/lib/labels";
import { STATUS, fmtWhen, requestNow, shownStatus, whatsappLink, type WalkKind, type WalkStatus } from "@/lib/walks";
import { WalkActions } from "./walk-actions";

export const metadata: Metadata = { title: "Passeio" };

type Walk = {
  id: string;
  tutor_id: string;
  walker_id: string;
  kind: WalkKind;
  status: WalkStatus;
  scheduled_at: string;
  duration_min: number;
  price: number;
  message: string | null;
  meeting_point: string | null;
  walker_note: string | null;
  cancel_reason: string | null;
  cancelled_by: string | null;
  pets: { name: string; breed: string | null; size: PetSize; birth_year: number | null; temperament: string | null; notes: string | null } | null;
  tutor: { full_name: string; neighborhood: string | null; avatar_url: string | null } | null;
  walker: { profiles: { full_name: string; neighborhood: string | null; avatar_url: string | null } | null } | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enviado?: string }> }) {
  const { id } = await params;
  const sent = (await searchParams).enviado === "1";
  if (!UUID.test(id)) notFound();
  const { supabase, profile } = await requireSession();

  const { data: w } = await supabase
    .from("walks")
    .select(
      "id, tutor_id, walker_id, kind, status, scheduled_at, duration_min, price, message, meeting_point, walker_note, cancel_reason, cancelled_by, pets(name, breed, size, birth_year, temperament, notes), tutor:profiles!walks_tutor_id_fkey(full_name, neighborhood, avatar_url), walker:walker_profiles(profiles(full_name, neighborhood, avatar_url))",
    )
    .eq("id", id)
    .maybeSingle<Walk>();
  if (!w) notFound();

  const isWalker = profile.id === w.walker_id;
  const other = isWalker ? w.tutor : w.walker?.profiles;
  const otherName = other?.full_name ?? "";
  const now = requestNow();
  const shown = shownStatus(w.status, w.scheduled_at, now);
  const st = STATUS[shown];
  const started = new Date(w.scheduled_at).getTime() <= now;

  let phone: string | null = null;
  if (w.status === "aceito" || w.status === "concluido") {
    const { data } = await supabase.rpc("walk_contact", { p_walk: w.id });
    phone = (data as string | null) ?? null;
  }
  const pet = w.pets;
  const year = new Date().getFullYear();

  return (
    <AppShell role={profile.role} active="/passeios">
      <Link href="/passeios" className="mb-4 inline-block text-sm font-bold text-mute hover:text-ink">
        ← Passeios
      </Link>

      {sent && w.status === "pendente" && (
        <p className="mb-4 rounded-2xl bg-park-soft px-4 py-3 font-semibold text-park">
          Pedido enviado! {firstName(otherName)} vai receber e responder por aqui. Quando aceitar, o contato de vocês aparece nesta página.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">{w.kind === "apresentacao" ? "Passeio de apresentação" : "Passeio"}</h1>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${st.cls}`}>{st.label}</span>
      </div>
      <p className="mt-1 text-lg font-bold">{fmtWhen(w.scheduled_at)}</p>
      <p className="text-mute">
        {w.duration_min} minutos · {w.kind === "apresentacao" ? "grátis, com o tutor junto" : `${brl(Number(w.price))}, pago por Pix direto ao passeador`}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-3xl bg-card p-4">
          <Avatar name={otherName} url={other?.avatar_url} size="size-12" />
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase text-mute">{isWalker ? "Tutor" : "Passeador"}</span>
            {isWalker ? (
              <b>{otherName}</b>
            ) : (
              <Link href={`/passeador/${w.walker_id}`} className="font-bold underline">
                {otherName}
              </Link>
            )}
            {other?.neighborhood && <span className="block text-sm text-mute">{other.neighborhood}</span>}
          </div>
        </div>
        {pet && (
          <div className="rounded-3xl bg-card p-4">
            <span className="block text-xs font-bold uppercase text-mute">Pet</span>
            <b>{pet.name}</b>
            <span className="block text-sm text-mute">
              {[pet.breed, `porte ${PET_SIZES[pet.size].toLowerCase()}`, pet.birth_year ? `${year - pet.birth_year} anos` : null].filter(Boolean).join(" · ")}
            </span>
            {pet.temperament && <p className="mt-1 text-sm">{pet.temperament}</p>}
            {pet.notes && <p className="mt-1 text-sm text-mute">{pet.notes}</p>}
          </div>
        )}
      </div>

      <dl className="mt-6 grid gap-4">
        {w.meeting_point && (
          <div>
            <dt className="text-sm font-bold text-mute">Ponto de encontro</dt>
            <dd>{w.meeting_point}</dd>
          </div>
        )}
        {w.message && (
          <div>
            <dt className="text-sm font-bold text-mute">Recado do tutor</dt>
            <dd className="whitespace-pre-line">{w.message}</dd>
          </div>
        )}
        {w.walker_note && (
          <div>
            <dt className="text-sm font-bold text-mute">{w.status === "recusado" ? "Motivo da recusa" : "Resposta do passeador"}</dt>
            <dd>{w.walker_note}</dd>
          </div>
        )}
        {w.status === "cancelado" && (
          <div>
            <dt className="text-sm font-bold text-mute">Cancelado por {w.cancelled_by === profile.id ? "você" : firstName(otherName)}</dt>
            <dd>{w.cancel_reason ?? "Sem motivo informado."}</dd>
          </div>
        )}
      </dl>

      {phone && (
        <a
          href={whatsappLink(phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex min-h-12 items-center justify-center rounded-2xl bg-park px-5 font-bold text-white"
        >
          Falar com {firstName(otherName)} no WhatsApp · {phone}
        </a>
      )}
      {(w.status === "aceito" || w.status === "concluido") && !phone && (
        <p className="mt-6 rounded-2xl bg-card px-4 py-3 text-sm text-mute">{firstName(otherName)} ainda não cadastrou um celular no perfil.</p>
      )}

      <div className="mt-6">
        <WalkActions
          id={w.id}
          canRespond={isWalker && shown === "pendente"}
          canCancel={shown === "pendente" ? !isWalker : shown === "aceito" && !started}
          cancelNeedsReason={w.status === "aceito"}
          canComplete={isWalker && w.status === "aceito" && started}
        />
      </div>

      {!isWalker && w.status === "concluido" && (
        <Link href={`/passeador/${w.walker_id}#pedir`} className="mt-6 flex min-h-12 items-center justify-center rounded-2xl bg-brand px-5 font-bold text-white">
          Agendar {w.kind === "apresentacao" ? "o primeiro passeio" : "outro passeio"} com {firstName(otherName)}
        </Link>
      )}
      {isWalker && w.status === "aceito" && started && (
        <p className="mt-3 text-center text-sm text-mute">Na próxima etapa, a conclusão vai pedir as fotos de início e fim do passeio.</p>
      )}
    </AppShell>
  );
}
