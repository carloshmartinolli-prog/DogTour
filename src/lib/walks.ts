import { SLOTS } from "./labels";

export type WalkStatus = "pendente" | "aceito" | "recusado" | "cancelado" | "concluido";
export type WalkKind = "apresentacao" | "passeio";

/** Status para exibir: pedido pendente cujo horário já passou vira "expirado". */
export type ShownStatus = WalkStatus | "expirado" | "andamento";
export const shownStatus = (status: WalkStatus, scheduledAt: string, now = requestNow(), startedPhoto?: string | null): ShownStatus =>
  status === "pendente" && new Date(scheduledAt).getTime() <= now ? "expirado" : status === "aceito" && startedPhoto ? "andamento" : status;

/** Momento da requisição. Páginas do servidor renderizam uma vez por acesso. */
export function requestNow() {
  return Date.now();
}

export const STATUS: Record<ShownStatus, { label: string; cls: string }> = {
  pendente: { label: "Aguardando resposta", cls: "bg-brand-soft text-brand-ink" },
  aceito: { label: "Confirmado", cls: "bg-park-soft text-park" },
  andamento: { label: "Em andamento", cls: "bg-park text-white" },
  concluido: { label: "Concluído", cls: "bg-card text-ink" },
  recusado: { label: "Recusado", cls: "bg-card text-mute" },
  cancelado: { label: "Cancelado", cls: "bg-card text-mute" },
  expirado: { label: "Expirado", cls: "bg-card text-mute" },
};

/** "seg., 21/12 · 08:45" no fuso de São Paulo. */
export function fmtWhen(ts: string) {
  const d = new Date(ts);
  const tz = "America/Sao_Paulo";
  const wd = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "short" }).format(d);
  const day = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit" }).format(d);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${wd} ${day} · ${time}`;
}

/** Horas de início e fim de cada faixa da agenda (6–9h, 9–12h...). */
export const slotHours = (slot: number) => ({ start: 6 + slot * 3, end: 9 + slot * 3 });
export const SLOT_COUNT = SLOTS.length;

/** Link de WhatsApp a partir de um telefone brasileiro digitado livremente. */
export function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) digits = "55" + digits;
  return `https://wa.me/${digits}`;
}

export const REVIEW_CRITERIA = [
  { key: "punctuality", label: "Pontualidade" },
  { key: "care", label: "Cuidado com o cão" },
  { key: "communication", label: "Comunicação" },
  { key: "route_score", label: "Passeio e percurso" },
] as const;

/** Hora "08:02" no fuso de São Paulo. */
export const fmtTime = (ts: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
