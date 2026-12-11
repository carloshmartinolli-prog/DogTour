"use client";

import { useState } from "react";
import { CELL_COUNT, DAYS, DAYS_FULL, SLOTS, cellOf } from "@/lib/labels";

/**
 * Grade da semana para marcar horários. Toque numa célula para marcar;
 * toque no dia ou na faixa para marcar a coluna ou a linha inteira.
 * Cada célula marcada vira um <input name="cells"> no formulário.
 */
export function WeekGrid({ initial, tone = "brand" }: { initial: number[]; tone?: "brand" | "park" }) {
  const [on, setOn] = useState(() => new Set(initial));
  const toggleMany = (cells: number[]) =>
    setOn((prev) => {
      const next = new Set(prev);
      const allOn = cells.every((c) => next.has(c));
      cells.forEach((c) => (allOn ? next.delete(c) : next.add(c)));
      return next;
    });
  const active = tone === "park" ? "bg-park text-white border-park" : "bg-brand text-white border-brand";

  return (
    <div>
      {[...on].map((c) => (
        <input key={c} type="hidden" name="cells" value={c} />
      ))}
      <div className="grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:gap-1.5" aria-label="Grade da semana">
        <span />
        {DAYS.map((d, day) => (
          <button
            key={d}
            type="button"
            onClick={() => toggleMany(SLOTS.map((_, slot) => cellOf(day, slot)))}
            className="rounded-lg py-1 text-center text-xs font-bold text-mute hover:bg-card sm:text-sm"
            aria-label={`Marcar ou desmarcar ${DAYS_FULL[day]} inteira`}
          >
            {d}
          </button>
        ))}
        {SLOTS.map((s, slot) => (
          <div key={s} className="contents">
            <button
              type="button"
              onClick={() => toggleMany(DAYS.map((_, day) => cellOf(day, slot)))}
              className="rounded-lg pr-1 text-left text-[11px] font-bold leading-tight text-mute hover:bg-card sm:text-xs"
              aria-label={`Marcar ou desmarcar ${s} em todos os dias`}
            >
              {s}
            </button>
            {DAYS.map((_, day) => {
              const c = cellOf(day, slot);
              const isOn = on.has(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={isOn}
                  aria-label={`${DAYS_FULL[day]}, ${s}`}
                  onClick={() => toggleMany([c])}
                  className={`h-11 rounded-xl border-2 text-sm font-bold transition ${isOn ? active : "border-line bg-white text-transparent hover:border-mute/40"}`}
                >
                  ✓
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-mute">
          {on.size === 0 ? "Nenhum horário marcado" : `${on.size} ${on.size === 1 ? "horário marcado" : "horários marcados"}`}
        </span>
        <span className="flex gap-1">
          <button type="button" onClick={() => setOn(new Set())} className="rounded-full px-3 py-1.5 font-semibold text-mute hover:bg-card">
            Limpar
          </button>
          <button
            type="button"
            onClick={() => setOn(new Set(Array.from({ length: CELL_COUNT }, (_, i) => i)))}
            className="rounded-full px-3 py-1.5 font-semibold text-mute hover:bg-card"
          >
            Marcar tudo
          </button>
        </span>
      </div>
    </div>
  );
}
