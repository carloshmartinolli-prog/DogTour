import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Conta excluída" };

export default function Page() {
  return (
    <LegalPage title="Sua conta foi excluída" dated={false}>
      <p>Seus dados foram apagados do DogTour. Obrigado por ter passeado com a gente.</p>
      <p>
        <Link href="/" className="font-semibold text-brand-ink underline">Voltar para o início</Link>
      </p>
    </LegalPage>
  );
}
