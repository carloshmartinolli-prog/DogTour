"use client";

import { useState } from "react";
import { submitReview } from "@/app/actions/walks";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";
import { REVIEW_CRITERIA } from "@/lib/walks";

export function ReviewForm({ id, walkerFirstName }: { id: string; walkerFirstName: string }) {
  const { state, onSubmit, pending } = useFormAction(submitReview);
  const [scores, setScores] = useState<Record<string, number>>({});
  if (state?.ok) return <FormMessage state={state} />;

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border-2 border-brand p-5">
      <input type="hidden" name="id" value={id} />
      <div>
        <b className="block text-lg">Como foi com {walkerFirstName}?</b>
        <span className="text-sm text-mute">Sua avaliação aparece no perfil e ajuda outros tutores a escolher.</span>
      </div>
      {REVIEW_CRITERIA.map((c) => (
        <fieldset key={c.key}>
          <legend className="mb-1 text-sm font-bold">{c.label}</legend>
          <input type="hidden" name={c.key} value={scores[c.key] ?? ""} />
          <div className="flex gap-1" role="radiogroup" aria-label={c.label}>
            {[1, 2, 3, 4, 5].map((n) => {
              const on = (scores[c.key] ?? 0) >= n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={scores[c.key] === n}
                  aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
                  onClick={() => setScores((s) => ({ ...s, [c.key]: n }))}
                  className={`grid size-11 place-items-center rounded-xl text-2xl transition ${on ? "bg-brand-soft text-brand" : "bg-card text-line"}`}
                >
                  ★
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div>
        <label htmlFor="comment" className="label">
          Comentário <span className="font-normal text-mute">(opcional)</span>
        </label>
        <textarea id="comment" name="comment" className="field" rows={3} maxLength={1000} placeholder="O que você destacaria para outro tutor?" />
      </div>
      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Enviando…">
        Enviar avaliação
      </SubmitButton>
    </form>
  );
}
