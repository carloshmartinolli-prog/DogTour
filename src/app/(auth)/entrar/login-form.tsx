"use client";

import { signIn } from "@/app/actions/auth";
import { FormMessage, SubmitButton, useFormAction } from "@/components/form-bits";

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(signIn);
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Senha</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton busy={pending} busyLabel="Entrando…">Entrar</SubmitButton>
    </form>
  );
}
