"use client";

import { useState } from "react";
import { reviewVerification } from "@/app/actions/verification";
import { FormMessage, useFormAction } from "@/components/form-bits";

export function Decision({ id }: { id: string }) {
  const { state, onSubmit, pending } = useFormAction(reviewVerification);
  const [rejecting, setRejecting] = useState(false);

  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-3">
      <input type="hidden" name="id" value={id} />
      {rejecting && (
        <div>
          <label htmlFor={`note-${id}`} className="label">
            Motivo da recusa
          </label>
          <textarea
            id={`note-${id}`}
            name="note"
            rows={2}
            required
            placeholder="Ex.: A selfie não mostra o documento. Envie uma foto segurando o RG ao lado do rosto."
            className="field"
          />
          <p className="mt-1 text-sm text-mute">O passeador verá essa mensagem.</p>
        </div>
      )}
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        {rejecting ? (
          <>
            <button name="decision" value="recusado" disabled={pending} className="min-h-11 rounded-2xl bg-ink px-5 font-bold text-white disabled:opacity-50">
              Confirmar recusa
            </button>
            <button type="button" onClick={() => setRejecting(false)} className="min-h-11 rounded-2xl px-5 font-bold text-mute">
              Voltar
            </button>
          </>
        ) : (
          <>
            <button name="decision" value="aprovado" disabled={pending} className="min-h-11 rounded-2xl bg-park px-5 font-bold text-white disabled:opacity-50">
              Aprovar
            </button>
            <button type="button" onClick={() => setRejecting(true)} className="min-h-11 rounded-2xl bg-white px-5 font-bold text-ink">
              Recusar
            </button>
          </>
        )}
      </div>
    </form>
  );
}
