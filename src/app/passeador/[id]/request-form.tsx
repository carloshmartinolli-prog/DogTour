"use client";

import { useMemo, useState } from "react";
import { requestWalk } from "@/app/actions/walks";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";
import { brl, cellOf } from "@/lib/labels";
import { SLOT_COUNT, slotHours } from "@/lib/walks";

type Pet = { id: string; name: string };

const pad = (n: number) => String(n).padStart(2, "0");
const DAY_NAMES = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

/** Próximos 14 dias (AAAA-MM-DD) a partir de hoje em São Paulo. */
function nextDays(today: string) {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const grid = (d.getUTCDay() + 6) % 7; // 0 = segunda
    return { iso, grid, label: `${i === 0 ? "hoje" : i === 1 ? "amanhã" : DAY_NAMES[grid]}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}` };
  });
}

export function RequestForm({
  walkerId,
  walkerFirstName,
  free,
  pets,
  intro,
  price30,
  price60,
  today,
  now,
}: {
  walkerId: string;
  walkerFirstName: string;
  free: number[];
  pets: Pet[];
  intro: boolean;
  price30: number | null;
  price60: number | null;
  today: string;
  now: number;
}) {
  const { state, onSubmit, pending } = useFormAction(requestWalk);
  const durations = intro ? [15] : ([30, 60] as const).filter((d) => (d === 30 ? price30 : price60) != null);
  const [duration, setDuration] = useState<number>(durations[0] ?? 30);
  const freeSet = useMemo(() => new Set(free), [free]);

  // Dias com pelo menos um horário possível, e os horários de cada um.
  const days = useMemo(() => {
    const minStart = now + 2 * 60 * 60 * 1000;
    return nextDays(today)
      .map((d) => {
        const times: string[] = [];
        for (let slot = 0; slot < SLOT_COUNT; slot++) {
          if (!freeSet.has(cellOf(d.grid, slot))) continue;
          const { start, end } = slotHours(slot);
          for (let m = start * 60; m + duration <= end * 60; m += 15) {
            const hhmm = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
            if (Date.parse(`${d.iso}T${hhmm}:00-03:00`) >= minStart) times.push(hhmm);
          }
        }
        return { ...d, times };
      })
      .filter((d) => d.times.length > 0);
  }, [today, now, freeSet, duration]);

  const [date, setDate] = useState(days[0]?.iso ?? "");
  const day = days.find((d) => d.iso === date) ?? days[0];

  if (days.length === 0) {
    return <p className="rounded-2xl bg-card p-4 text-sm text-mute">{walkerFirstName} não tem horários livres nos próximos 14 dias.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl bg-card p-5">
      <input type="hidden" name="walker" value={walkerId} />
      <input type="hidden" name="duration" value={duration} />

      {intro ? (
        <div className="rounded-2xl bg-white p-4">
          <b className="block">Passeio de apresentação · 15 min · grátis</b>
          <span className="text-sm text-mute">
            O primeiro encontro é com você junto, para {walkerFirstName} conhecer seu cão e vocês combinarem a rotina. Depois dele, você agenda os passeios normais.
          </span>
        </div>
      ) : (
        <fieldset>
          <legend className="label">Duração</legend>
          <div className="grid grid-cols-2 gap-2">
            {durations.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                aria-pressed={duration === d}
                className={`rounded-2xl border-2 p-3 text-left ${duration === d ? "border-brand bg-white" : "border-line bg-white/60"}`}
              >
                <b className="block">{d} minutos</b>
                <span className="text-sm text-mute">{brl(d === 30 ? price30 : price60)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <label htmlFor="pet" className="label">Pet</label>
        <select id="pet" name="pet" className="field" defaultValue={pets[0]?.id}>
          {pets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-[3fr_2fr] gap-3">
        <div>
          <label htmlFor="date" className="label">Dia</label>
          <select id="date" name="date" className="field" value={day.iso} onChange={(e) => setDate(e.target.value)}>
            {days.map((d) => (
              <option key={d.iso} value={d.iso}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="time" className="label">Horário</label>
          <select id="time" name="time" className="field" key={`${day.iso}-${duration}`} defaultValue={day.times[0]}>
            {day.times.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="meeting" className="label">Ponto de encontro</label>
        <input id="meeting" name="meeting" className="field" maxLength={200} required placeholder="Ex.: Rua das Flores, 100" />
        <p className="mt-1 text-xs text-mute">Só {walkerFirstName} vê, e só neste passeio.</p>
      </div>

      <div>
        <label htmlFor="message" className="label">
          Recado <span className="font-normal text-mute">(opcional)</span>
        </label>
        <textarea id="message" name="message" className="field" rows={3} maxLength={500} placeholder="Algo que ajude no primeiro encontro: medos, manias, coleira..." />
      </div>

      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Enviando pedido…">
        {intro ? "Pedir passeio de apresentação" : "Pedir passeio"}
      </SubmitButton>
      <p className="text-center text-xs text-mute">
        {intro ? "Você só confirma algo depois que " : "O pagamento é combinado direto com "}
        {walkerFirstName}
        {intro ? " aceitar." : " por Pix, depois do passeio."}
      </p>
    </form>
  );
}
