"use client";

import { useEffect, useRef } from "react";
import { addPet } from "@/app/actions/pets";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";
import { PET_SIZES } from "@/lib/labels";

export function PetForm({ maxYear }: { maxYear: number }) {
  const { state, onSubmit, pending } = useFormAction(addPet);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-4 rounded-3xl border-[1.5px] border-line p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Nome</label>
          <input id="name" name="name" required maxLength={60} className="field" />
        </div>
        <div>
          <label htmlFor="breed" className="label">Raça</label>
          <input id="breed" name="breed" maxLength={60} placeholder="Vira-lata, golden…" className="field" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="label">Porte</legend>
          <div className="flex gap-2">
            {Object.entries(PET_SIZES).map(([v, l]) => (
              <label key={v} className="flex-1 cursor-pointer">
                <input type="radio" name="size" value={v} defaultChecked={v === "medio"} className="peer sr-only" />
                <span className="block rounded-xl border-[1.5px] border-line py-3 text-center font-semibold peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
                  {l}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="birth_year" className="label">Ano de nascimento</label>
          <input id="birth_year" name="birth_year" type="number" min={1990} max={maxYear} placeholder={String(maxYear - 3)} className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="temperament" className="label">Temperamento</label>
        <input id="temperament" name="temperament" maxLength={300} placeholder="Dócil, puxa na guia, reage a bicicleta…" className="field" />
      </div>
      <div>
        <label htmlFor="notes" className="label">Cuidados especiais</label>
        <textarea id="notes" name="notes" rows={3} maxLength={1000} placeholder="Medicação, alergias, restrições…" className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Salvando…" className="sm:w-auto sm:justify-self-start">
        Adicionar pet
      </SubmitButton>
    </form>
  );
}
