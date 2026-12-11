"use client";

import Link from "next/link";
import { saveWeek } from "@/app/actions/agenda";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";
import { WeekGrid } from "@/components/week-grid";

export function AgendaForm({ initial, role }: { initial: number[]; role: "tutor" | "walker" }) {
  const { state, onSubmit, pending } = useFormAction(saveWeek);
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="rounded-3xl bg-card p-3 sm:p-5">
        <WeekGrid initial={initial} tone={role === "walker" ? "park" : "brand"} />
      </div>
      <FormMessage state={state} />
      {state?.ok && role === "tutor" && (
        <Link href="/buscar" className="rounded-2xl bg-ink px-5 py-3 text-center font-bold text-white">
          Ver passeadores livres →
        </Link>
      )}
      <SubmitButton busy={pending} busyLabel="Salvando…">
        Salvar agenda
      </SubmitButton>
    </form>
  );
}
