"use client";

import { useState } from "react";
import { deleteAccount } from "@/app/actions/account";
import { FormMessage, useFormAction } from "@/components/form-bits";

export function DeleteAccount() {
  const { state, onSubmit, pending } = useFormAction(deleteAccount);
  const [typed, setTyped] = useState("");
  const ready = typed.trim().toUpperCase() === "EXCLUIR";

  return (
    <details className="mt-10 rounded-3xl border-[1.5px] border-line p-5">
      <summary className="cursor-pointer font-bold text-brand-ink">Excluir minha conta</summary>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4">
        <p className="text-sm text-mute">
          Apaga na hora seu perfil, pets, agenda, passeios, fotos, avaliações e documentos. Não dá para desfazer. Se você tiver passeio
          confirmado, cancele ou conclua antes.
        </p>
        <div>
          <label htmlFor="confirm" className="label">Digite EXCLUIR para confirmar</label>
          <input
            id="confirm"
            name="confirm"
            autoComplete="off"
            autoCapitalize="characters"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="field"
          />
        </div>
        <FormMessage state={state} />
        <button
          type="submit"
          disabled={!ready || pending}
          className="min-h-12 w-full rounded-2xl bg-brand-ink px-5 font-bold text-white transition hover:brightness-95 disabled:opacity-40"
        >
          {pending ? "Excluindo…" : "Excluir conta definitivamente"}
        </button>
      </form>
    </details>
  );
}
