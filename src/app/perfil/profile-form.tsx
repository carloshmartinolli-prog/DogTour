"use client";

import { updateProfile } from "@/app/actions/profile";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";
import type { Role } from "@/lib/auth";

export type WalkerFields = {
  bio: string | null;
  experience_years: number | null;
  price_30: number | null;
  price_60: number | null;
  tags: string[];
};

export function ProfileForm({
  role,
  base,
  walker,
}: {
  role: Role;
  base: { full_name: string; neighborhood: string; city: string; phone: string };
  walker: WalkerFields | null;
}) {
  const { state, onSubmit, pending } = useFormAction(updateProfile);
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <section className="grid gap-4 rounded-3xl bg-card p-5">
        <h2 className="font-display text-xl font-semibold">Dados pessoais</h2>
        <div>
          <label htmlFor="full_name" className="label">Nome completo</label>
          <input id="full_name" name="full_name" defaultValue={base.full_name} required className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="neighborhood" className="label">Bairro</label>
            <input id="neighborhood" name="neighborhood" defaultValue={base.neighborhood} className="field" />
          </div>
          <div>
            <label htmlFor="city" className="label">Cidade</label>
            <input id="city" name="city" defaultValue={base.city} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="phone" className="label">Celular</label>
          <input id="phone" name="phone" type="tel" defaultValue={base.phone} className="field" />
          <p className="mt-1 text-sm text-mute">Só você vê. Não aparece no seu perfil público.</p>
        </div>
      </section>

      {role === "walker" && (
        <section className="grid gap-4 rounded-3xl bg-card p-5">
          <h2 className="font-display text-xl font-semibold">Perfil profissional</h2>
          <div>
            <label htmlFor="bio" className="label">Sobre você</label>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              maxLength={1000}
              defaultValue={walker?.bio ?? ""}
              placeholder="Sua experiência, como são seus passeios, com quais cães você trabalha."
              className="field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="experience_years" className="label">Anos de experiência</label>
              <input id="experience_years" name="experience_years" type="number" min={0} max={60} defaultValue={walker?.experience_years ?? ""} className="field" />
            </div>
            <div>
              <label htmlFor="price_30" className="label">Preço 30 min (R$)</label>
              <input id="price_30" name="price_30" inputMode="decimal" defaultValue={walker?.price_30 ?? ""} placeholder="35" className="field" />
            </div>
            <div>
              <label htmlFor="price_60" className="label">Preço 60 min (R$)</label>
              <input id="price_60" name="price_60" inputMode="decimal" defaultValue={walker?.price_60 ?? ""} placeholder="55" className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="tags" className="label">Especialidades</label>
            <input
              id="tags"
              name="tags"
              defaultValue={walker?.tags.join(", ") ?? ""}
              placeholder="Cães grandes, Filhotes, Cães idosos"
              className="field"
            />
            <p className="mt-1 text-sm text-mute">Separe por vírgula. Até 8.</p>
          </div>
        </section>
      )}

      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Salvando…" className="sm:w-auto sm:justify-self-start">
        Salvar perfil
      </SubmitButton>
    </form>
  );
}
