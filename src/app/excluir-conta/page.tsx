import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Excluir sua conta" };

/** Página pública exigida pela Google Play: explica como apagar a conta e os dados. */
export default function Page() {
  return (
    <LegalPage title="Como excluir sua conta no DogTour">
      <p>Você pode excluir sua conta e seus dados a qualquer momento, sem custo, direto no app:</p>
      <ul>
        <li>
          <Link href="/entrar" className="font-semibold text-brand-ink underline">Entre na sua conta</Link>.
        </li>
        <li>Abra <b>Perfil</b> e role até o fim da página.</li>
        <li>Toque em <b>Excluir minha conta</b>, digite <b>EXCLUIR</b> e confirme.</li>
      </ul>
      <p>
        Se você tiver um passeio confirmado, cancele ou conclua o passeio antes. Se não conseguir entrar na conta, escreva para <Contact /> a partir do e-mail cadastrado.
      </p>

      <h2>O que é apagado na hora</h2>
      <ul>
        <li>Perfil, celular, pets e agenda.</li>
        <li>Pedidos e passeios, com fotos e resumos, e as avaliações ligadas a eles.</li>
        <li>Documentos de verificação (no caso de passeadores).</li>
      </ul>

      <h2>O que fica guardado por um tempo</h2>
      <ul>
        <li>Registros de acesso (endereço IP, data e hora), por 6 meses, como exige o Marco Civil da Internet.</li>
        <li>Cópias de segurança do sistema, que são sobrescritas em até 30 dias.</li>
      </ul>
      <p>A exclusão não pode ser desfeita. Se quiser voltar, é só criar uma conta nova.</p>
    </LegalPage>
  );
}
