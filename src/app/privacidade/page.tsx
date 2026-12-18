import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal-page";
import { controllerName } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function Page() {
  return (
    <LegalPage title="Política de privacidade">
      <p>
        Esta política explica quais dados pessoais o {controllerName()} coleta, para quê, com quem compartilha e como você exerce seus
        direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD). O {controllerName()} é o controlador dos dados.
      </p>

      <h2>1. Quais dados coletamos</h2>
      <ul>
        <li><b>Conta:</b> nome, e-mail, senha (guardada de forma criptografada), bairro, cidade e, se você informar, celular.</li>
        <li><b>Tutores:</b> dados dos pets (nome, raça, porte, ano de nascimento, temperamento e observações) e os horários em que precisam de passeio.</li>
        <li><b>Passeadores:</b> apresentação, experiência, preços, agenda semanal e, para a verificação de identidade, foto de documento, selfie e certidão de antecedentes criminais.</li>
        <li><b>Passeios:</b> pedidos, data e horário, ponto de encontro, mensagens, fotos de início e fim, resumo do passeio, cancelamentos e avaliações.</li>
        <li><b>Dados técnicos:</b> registros de acesso (endereço IP, data e hora) e cookies necessários para manter você conectado. Não usamos cookies de publicidade.</li>
      </ul>

      <h2>2. Para que usamos</h2>
      <ul>
        <li>Criar e manter sua conta e mostrar passeadores compatíveis com a agenda do seu cão (execução de contrato).</li>
        <li>Verificar a identidade e os antecedentes dos passeadores antes de aparecerem na busca, para a segurança de tutores e pets (legítimo interesse e proteção da vida e da incolumidade física).</li>
        <li>Registrar o passeio com fotos e resumo, para dar transparência ao tutor e resolver disputas (execução de contrato).</li>
        <li>Publicar avaliações, que só podem ser feitas por quem concluiu um passeio pelo app (legítimo interesse).</li>
        <li>Prevenir fraudes e cumprir obrigações legais, como a guarda de registros de acesso exigida pelo Marco Civil da Internet (obrigação legal).</li>
      </ul>
      <p>Não vendemos seus dados e não os usamos para publicidade de terceiros.</p>

      <h2>3. Quem vê o quê</h2>
      <ul>
        <li><b>Perfil público do passeador</b> (nome, foto, bairro, apresentação, preços, agenda e avaliações) aparece para tutores da mesma cidade.</li>
        <li><b>Celular:</b> só é mostrado à outra parte depois que um passeio é confirmado, para combinarem pelo WhatsApp.</li>
        <li><b>Documentos de verificação:</b> só o próprio passeador e a equipe do DogTour que faz a análise.</li>
        <li><b>Fotos e resumo do passeio:</b> só o tutor e o passeador daquele passeio.</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <p>Usamos fornecedores que tratam dados em nosso nome, com contratos que exigem segurança e confidencialidade:</p>
      <ul>
        <li><b>Supabase</b>: banco de dados, login e armazenamento de arquivos, em servidores no Brasil (São Paulo).</li>
        <li><b>Vercel</b>: hospedagem do aplicativo, com servidores que podem estar fora do Brasil. Essa transferência internacional segue o art. 33 da LGPD, com cláusulas contratuais de proteção de dados.</li>
      </ul>
      <p>Também podemos compartilhar dados com autoridades quando a lei ou uma ordem judicial exigir.</p>

      <h2>5. Por quanto tempo guardamos</h2>
      <ul>
        <li>Enquanto sua conta existir.</li>
        <li>Ao excluir a conta, apagamos na hora seu perfil, pets, agenda, passeios, avaliações, fotos e documentos.</li>
        <li>Registros de acesso ficam guardados por 6 meses, como exige o art. 15 do Marco Civil da Internet. Cópias de segurança são sobrescritas em até 30 dias.</li>
      </ul>

      <h2>6. Seus direitos</h2>
      <p>
        Você pode, a qualquer momento: confirmar se tratamos seus dados, acessá-los, corrigi-los (a maior parte direto no app, em Perfil),
        pedir anonimização, bloqueio ou eliminação, pedir a portabilidade, saber com quem compartilhamos e revogar consentimentos. Para
        excluir a conta, veja <Link href="/excluir-conta" className="font-semibold text-brand-ink underline">como excluir sua conta</Link>.
        Para os demais pedidos, escreva para <Contact />. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>7. Segurança</h2>
      <p>
        Usamos conexão criptografada (HTTPS), controle de acesso por usuário em cada tabela do banco, arquivos privados acessíveis só por
        links temporários e verificação manual de passeadores. Nenhum sistema é 100% seguro: se houver um incidente que possa trazer risco
        a você, avisaremos você e a ANPD.
      </p>

      <h2>8. Idade mínima</h2>
      <p>O DogTour é para maiores de 18 anos. Não coletamos dados de crianças e adolescentes de propósito.</p>

      <h2>9. Mudanças nesta política</h2>
      <p>Quando mudarmos algo relevante, avisaremos no app antes de a mudança valer. A data no topo mostra a última atualização.</p>

      <h2>10. Contato</h2>
      <p>
        Encarregado de dados (DPO) e dúvidas sobre privacidade: <Contact />.
      </p>
    </LegalPage>
  );
}
