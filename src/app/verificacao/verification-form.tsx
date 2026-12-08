"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitVerification } from "@/app/actions/verification";
import type { FormState } from "@/app/actions/types";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { createClient } from "@/lib/supabase/client";

const MAX = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

const FILES = [
  {
    key: "document",
    title: "Documento com foto",
    help: "RG ou CNH, frente e verso na mesma foto ou em PDF.",
    accept: "image/*,application/pdf",
  },
  {
    key: "selfie",
    title: "Selfie segurando o documento",
    help: "Seu rosto e o documento visíveis na mesma foto.",
    accept: "image/*",
    capture: "user" as const,
  },
  {
    key: "background",
    title: "Certidão de antecedentes criminais",
    help: "Emitida gratuitamente no site da Polícia Federal (gov.br) ou da Secretaria de Segurança do seu estado. Precisa ter até 90 dias.",
    accept: "image/*,application/pdf",
  },
] as const;

type Key = (typeof FILES)[number]["key"];

export function VerificationForm({ userId, today, minDate }: { userId: string; today: string; minDate: string }) {
  const router = useRouter();
  const [files, setFiles] = useState<Partial<Record<Key, File>>>({});
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [state, setState] = useState<FormState>(undefined);

  function pick(key: Key, file: File | undefined) {
    setState(undefined);
    if (!file) return setFiles((f) => ({ ...f, [key]: undefined }));
    if (!TYPES.includes(file.type)) return setState({ error: `“${file.name}” não é JPG, PNG, WEBP ou PDF.` });
    if (file.size > MAX) return setState({ error: `“${file.name}” tem mais de 10 MB. Tire uma foto com qualidade menor.` });
    setFiles((f) => ({ ...f, [key]: file }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (FILES.some((f) => !files[f.key])) return setState({ error: "Envie os três arquivos." });
    if (!date) return setState({ error: "Informe a data de emissão da certidão." });

    setBusy(true);
    setState(undefined);
    const supabase = createClient();
    const stamp = Date.now();
    const paths: Partial<Record<Key, string>> = {};
    try {
      for (const [i, f] of FILES.entries()) {
        setStep(`Enviando arquivo ${i + 1} de ${FILES.length}…`);
        const file = files[f.key]!;
        const path = `${userId}/${stamp}-${f.key}.${EXT[file.type]}`;
        const { error } = await supabase.storage.from("verificacoes").upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw new Error(`Falha ao enviar “${f.title}”. Verifique sua conexão e tente de novo.`);
        paths[f.key] = path;
      }
      setStep("Finalizando…");
      const result = await submitVerification({
        document_path: paths.document!,
        selfie_path: paths.selfie!,
        background_check_path: paths.background!,
        background_check_date: date,
      });
      setState(result);
      if (result?.ok) router.refresh();
    } catch (err) {
      setState({ error: err instanceof Error ? err.message : "Não foi possível enviar." });
    } finally {
      setBusy(false);
      setStep("");
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {FILES.map((f) => {
        const chosen = files[f.key];
        return (
          <div key={f.key} className="rounded-3xl border-[1.5px] border-line p-5">
            <label htmlFor={f.key} className="label">
              {f.title}
            </label>
            <p className="mb-3 text-sm text-mute">{f.help}</p>
            <input
              id={f.key}
              type="file"
              accept={f.accept}
              {...("capture" in f ? { capture: f.capture } : {})}
              onChange={(e) => pick(f.key, e.target.files?.[0])}
              className="block w-full text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-brand-soft file:px-4 file:font-bold file:text-brand-ink"
            />
            {chosen && <p className="mt-2 text-sm font-semibold text-park">✓ {chosen.name}</p>}
            {f.key === "background" && (
              <div className="mt-4">
                <label htmlFor="background_date" className="label">
                  Data de emissão da certidão
                </label>
                <input
                  id="background_date"
                  type="date"
                  min={minDate}
                  max={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="field sm:max-w-xs"
                />
              </div>
            )}
          </div>
        );
      })}
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-0.5 size-5 accent-brand" />
        <span>Declaro que os documentos são verdadeiros e autorizo o DogTour a analisá-los para verificar minha identidade.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton busy={busy} busyLabel={step || "Enviando…"} className="sm:w-auto sm:justify-self-start">
        Enviar para análise
      </SubmitButton>
    </form>
  );
}
