"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/app/actions/types";

/**
 * Envia o formulário para uma Server Action sem apagar os campos quando dá erro
 * (o envio nativo do React limpa o formulário ao terminar).
 */
export function useFormAction(fn: (state: FormState, fd: FormData) => Promise<FormState>) {
  const [state, action, pending] = useActionState(fn, undefined);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => action(fd));
  };
  return { state, onSubmit, pending };
}

export function SubmitButton({
  children,
  busy,
  busyLabel,
  className = "",
}: {
  children: React.ReactNode;
  busy: boolean;
  busyLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={`min-h-12 w-full rounded-2xl bg-brand px-5 font-bold text-white transition hover:brightness-95 disabled:opacity-50 ${className}`}
    >
      {busy ? (busyLabel ?? "Enviando…") : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm font-semibold ${state.error ? "bg-brand-soft text-brand-ink" : "bg-park-soft text-park"}`}
    >
      {state.error ?? state.ok}
    </p>
  );
}
