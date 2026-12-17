"use client";

import { useState } from "react";
import { signUp } from "@/app/actions/auth";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";

const ROLES = [
  { id: "tutor", title: "Sou tutor", text: "Quero encontrar um passeador para meu cão" },
  { id: "walker", title: "Sou passeador", text: "Quero oferecer passeios e conseguir clientes" },
] as const;

export function SignUpForm({ initialRole }: { initialRole: "tutor" | "walker" }) {
  const { state, onSubmit, pending } = useFormAction(signUp);
  const [role, setRole] = useState<"tutor" | "walker">(initialRole);

  if (state?.ok) return <FormMessage state={state} />;

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="label">Como você vai usar o DogTour?</legend>
        {ROLES.map((r) => (
          <label
            key={r.id}
            className={`cursor-pointer rounded-2xl border-[1.5px] p-3 transition ${role === r.id ? "border-brand bg-brand-soft" : "border-line"}`}
          >
            <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
            <span className="block font-bold">{r.title}</span>
            <span className="block text-sm text-mute">{r.text}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <label htmlFor="full_name" className="label">Nome completo</label>
        <input id="full_name" name="full_name" autoComplete="name" required minLength={2} className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Senha</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="field" />
        <p className="mt-1 text-sm text-mute">Pelo menos 8 caracteres.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="neighborhood" className="label">Bairro</label>
          <input id="neighborhood" name="neighborhood" required className="field" />
        </div>
        <div>
          <label htmlFor="city" className="label">Cidade</label>
          <input id="city" name="city" autoComplete="address-level2" required className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="phone" className="label">
          Celular <span className="font-normal text-mute">(opcional)</span>
        </label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="(11) 99999-9999" className="field" />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" required className="mt-0.5 size-5 accent-brand" />
        <span>
          Li e aceito os{" "}
          <a href="/termos" target="_blank" className="font-semibold text-brand-ink underline">termos de uso</a> e a{" "}
          <a href="/privacidade" target="_blank" className="font-semibold text-brand-ink underline">política de privacidade</a> do DogTour.
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Criando conta…">Criar conta</SubmitButton>
    </form>
  );
}
