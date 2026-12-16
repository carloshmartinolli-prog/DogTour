"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { finishWalk, startWalk } from "@/app/actions/walks";
import type { FormState } from "@/app/actions/types";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { compressPhoto } from "@/lib/photo";
import { createClient } from "@/lib/supabase/client";

/** Passeador inicia o passeio com uma foto e finaliza com outra foto e o resumo. */
export function WalkProgress({ id, walkerId, started, petName }: { id: string; walkerId: string; started: boolean; petName: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [state, setState] = useState<FormState>(undefined);

  function pick(f: File | undefined) {
    setState(undefined);
    if (preview) URL.revokeObjectURL(preview);
    setFile(f ?? null);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setState({ error: started ? "Tire a foto de fim do passeio." : `Tire uma foto de ${petName} saindo para o passeio.` });
    if (started && summary.trim().length < 10) return setState({ error: "Conte em poucas palavras como foi o passeio." });
    setBusy(true);
    setState(undefined);
    try {
      setStep("Preparando a foto…");
      const blob = await compressPhoto(file);
      setStep("Enviando a foto…");
      const path = `${walkerId}/${id}/${started ? "fim" : "inicio"}-${new Date().getTime()}.jpg`;
      const { error } = await createClient().storage.from("passeios").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("Falha ao enviar a foto. Verifique sua conexão e tente de novo.");
      setStep("Registrando…");
      const result = started ? await finishWalk({ id, photo: path, summary }) : await startWalk({ id, photo: path });
      setState(result);
      if (result?.ok) {
        pick(undefined);
        router.refresh();
      }
    } catch (err) {
      setState({ error: err instanceof Error ? err.message : "Não foi possível enviar." });
    } finally {
      setBusy(false);
      setStep("");
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border-2 border-park p-5">
      <div>
        <b className="block text-lg">{started ? "Finalizar passeio" : "Iniciar passeio"}</b>
        <span className="text-sm text-mute">
          {started
            ? `Foto de ${petName} de volta e um resumo rápido: xixi, cocô, água, como se comportou.`
            : `Tire uma foto de ${petName} na saída. O tutor recebe na hora, com o horário registrado.`}
        </span>
      </div>

      <label className="grid cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-card text-center">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Foto escolhida" className="max-h-72 w-full object-cover" />
        ) : (
          <span className="grid gap-1 p-8">
            <span className="text-3xl" aria-hidden="true">📷</span>
            <b>{started ? "Tirar foto de fim" : "Tirar foto de início"}</b>
            <span className="text-sm text-mute">Toque para abrir a câmera</span>
          </span>
        )}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {preview && (
        <button type="button" onClick={() => pick(undefined)} className="justify-self-start text-sm font-semibold text-mute underline">
          Trocar foto
        </button>
      )}

      {started && (
        <div>
          <label htmlFor="summary" className="label">Como foi o passeio</label>
          <textarea
            id="summary"
            className="field"
            rows={3}
            maxLength={1000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={`Ex.: ${petName} fez xixi 2x e cocô 1x, bebeu água na praça e brincou com um golden. Super tranquilo!`}
          />
        </div>
      )}

      <FormMessage state={state} />
      <SubmitButton busy={busy} busyLabel={step || "Enviando…"} className="bg-park">
        {started ? "Finalizar passeio" : "Iniciar passeio"}
      </SubmitButton>
    </form>
  );
}
