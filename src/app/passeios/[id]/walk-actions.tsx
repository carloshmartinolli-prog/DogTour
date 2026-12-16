"use client";

import { useState } from "react";
import { walkAction } from "@/app/actions/walks";
import { FormMessage, useFormAction } from "@/components/form-bits";

type Mode = "refuse" | "cancel" | null;

export function WalkActions({
  id,
  canRespond,
  canCancel,
  cancelNeedsReason,
  canComplete,
}: {
  id: string;
  canRespond: boolean;
  canCancel: boolean;
  cancelNeedsReason: boolean;
  canComplete: boolean;
}) {
  const { state, onSubmit, pending } = useFormAction(walkAction);
  const [mode, setMode] = useState<Mode>(null);
  if (state?.ok) return <FormMessage state={state} />;
  if (!canRespond && !canCancel && !canComplete) return null;

  const btn = "min-h-12 rounded-2xl px-5 font-bold transition disabled:opacity-50";
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      {mode && (
        <div>
          <label htmlFor="note" className="label">
            {mode === "refuse" ? "Motivo da recusa (opcional)" : cancelNeedsReason ? "Motivo do cancelamento" : "Motivo do cancelamento (opcional)"}
          </label>
          <textarea
            id="note"
            name="note"
            className="field"
            rows={2}
            maxLength={300}
            required={mode === "cancel" && cancelNeedsReason}
            placeholder={mode === "refuse" ? "Ex.: esse horário não fecha para mim, mas sexta de manhã funciona." : "Ex.: imprevisto de saúde."}
          />
        </div>
      )}
      <FormMessage state={state} />

      {mode === null ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {canRespond && (
            <>
              <button name="op" value="accept" disabled={pending} className={`${btn} bg-park text-white`}>
                {pending ? "Enviando…" : "Aceitar"}
              </button>
              <button type="button" onClick={() => setMode("refuse")} className={`${btn} bg-card`}>
                Recusar
              </button>
            </>
          )}
          {canComplete && (
            <button name="op" value="complete" disabled={pending} className={`${btn} bg-park text-white sm:col-span-2`}>
              {pending ? "Enviando…" : "Marcar como concluído"}
            </button>
          )}
          {canCancel && (
            <button type="button" onClick={() => setMode("cancel")} className={`${btn} text-mute hover:bg-card sm:col-span-2`}>
              Cancelar passeio
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <button name="op" value={mode} disabled={pending} className={`${btn} bg-ink text-white`}>
            {pending ? "Enviando…" : mode === "refuse" ? "Confirmar recusa" : "Confirmar cancelamento"}
          </button>
          <button type="button" onClick={() => setMode(null)} className={`${btn} bg-card`}>
            Voltar
          </button>
        </div>
      )}
    </form>
  );
}
