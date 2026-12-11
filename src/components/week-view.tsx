import { DAYS, DAYS_FULL, SLOTS, cellOf } from "@/lib/labels";

/**
 * Grade da semana só para leitura. Verde: passeador livre. Contorno laranja:
 * horário do tutor. Verde com contorno: combina.
 */
export function WeekView({ free, mine }: { free: Set<number>; mine?: Set<number> }) {
  return (
    <div>
      <div className="grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:gap-1.5">
        <span />
        {DAYS.map((d) => (
          <span key={d} className="py-1 text-center text-xs font-bold text-mute sm:text-sm">
            {d}
          </span>
        ))}
        {SLOTS.map((s, slot) => (
          <div key={s} className="contents">
            <span className="self-center text-[11px] font-bold leading-tight text-mute sm:text-xs">{s}</span>
            {DAYS.map((_, day) => {
              const c = cellOf(day, slot);
              const isFree = free.has(c);
              const isMine = mine?.has(c) ?? false;
              const label = `${DAYS_FULL[day]}, ${s}: ${isFree ? "livre" : "ocupado"}${isMine ? ", seu horário" : ""}`;
              return (
                <span
                  key={c}
                  title={label}
                  aria-label={label}
                  className={`grid h-9 place-items-center rounded-lg text-xs font-bold ${isFree ? "bg-park-soft text-park" : "bg-white"} ${isMine ? "ring-2 ring-brand ring-inset" : ""}`}
                >
                  {isFree && isMine ? "✓" : ""}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-park-soft" /> Livre
        </span>
        {mine && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded ring-2 ring-brand ring-inset" /> Seu horário
            </span>
            <span className="flex items-center gap-1.5">
              <span className="grid size-3 place-items-center rounded bg-park-soft text-[8px] font-bold text-park ring-2 ring-brand ring-inset">✓</span>{" "}
              Combina
            </span>
          </>
        )}
      </p>
    </div>
  );
}
