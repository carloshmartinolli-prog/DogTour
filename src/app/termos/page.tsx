import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal-page";
import { controllerName, LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Termos de uso" };

export default function Page() {
  return (
    <LegalPage title="Termos de uso">
      <p>
        Estes termos regem o uso do DogTour, plataforma operada por {controllerName()} que aproxima tutores de cães e passeadores. Ao criar
        uma conta, você declara ter 18 anos ou mais e concorda com estes termos e com a{" "}
        <Link href="/privacidade" className="font-semibold text-brand-ink underline">política de privacidade</Link>.
      </p>

      <h2>1. O que o DogTour faz</h2>
      <p>
        O DogTour é um intermediador: oferece busca por agenda, verificação de passeadores, pedidos, registro do passeio e avaliações. O
        passeio é um serviço prestado pelo passeador, profissional independente, diretamente ao tutor. O DogTour não é empregador dos
        passeadores nem presta o serviço de passeio.
      </p>

      <h2>2. Contas</h2>
      <ul>
        <li>Use dados verdadeiros e mantenha-os atualizados. A conta é pessoal: não compartilhe sua senha.</li>
        <li>Você responde pelo que fizer com sua conta. Avise-nos se suspeitar de uso indevido.</li>
        <li>Você pode excluir sua conta quando quiser, direto no app (veja <Link href="/excluir-conta" className="font-semibold text-brand-ink underline">como excluir</Link>).</li>
      </ul>

      <h2>3. Passeadores</h2>
      <ul>
        <li>Para aparecer na busca, o passeador envia documento, selfie e certidão de antecedentes criminais emitida há no máximo 90 dias. A verificação reduz riscos, mas não é garantia absoluta sobre a conduta de ninguém.</li>
        <li>O passeador define preços e agenda, cuida do pet com zelo, respeita o horário e o ponto de encontro combinados e registra o passeio com foto de início, foto de fim e resumo.</li>
        <li>O DogTour pode cobrar do passeador uma taxa de serviço sobre os passeios feitos pela plataforma. Os percentuais e as condições aparecem no app antes de qualquer cobrança.</li>
        <li>Não é permitido levar para fora do app, para escapar da taxa, clientes conhecidos pelo DogTour.</li>
      </ul>

      <h2>4. Tutores</h2>
      <ul>
        <li>Informe com honestidade o porte, o temperamento e os cuidados do pet, inclusive vacinas, alergias e comportamento com pessoas e outros animais.</li>
        <li>O primeiro encontro com cada passeador é um passeio de apresentação gratuito de 15 minutos, com você junto.</li>
        <li>Esteja no ponto de encontro no horário combinado, com o pet pronto e equipado (coleira ou peitoral e guia).</li>
      </ul>

      <h2>5. Pedidos, cancelamentos e pagamento</h2>
      <ul>
        <li>O passeio só está confirmado quando o passeador aceita o pedido no app.</li>
        <li>Passeios confirmados podem ser cancelados pelo app até o horário de início, informando o motivo. Depois que o passeio começa, não é possível cancelar.</li>
        <li>Nesta fase, o pagamento é combinado e feito diretamente entre tutor e passeador (por exemplo, por Pix). O DogTour não recebe nem guarda esse valor e não responde por ele.</li>
      </ul>

      <h2>6. Avaliações e conteúdo</h2>
      <ul>
        <li>Só avalia quem concluiu um passeio pelo app, em até 14 dias. Avaliações devem ser honestas e respeitosas.</li>
        <li>Podemos remover conteúdo ofensivo, falso, discriminatório ou ilegal.</li>
        <li>Você mantém os direitos sobre fotos e textos que enviar e nos autoriza a exibi-los no app para as pessoas que podem vê-los, conforme a política de privacidade.</li>
      </ul>

      <h2>7. Condutas proibidas</h2>
      <ul>
        <li>Maus-tratos a animais, assédio, discriminação ou qualquer ato ilegal.</li>
        <li>Criar contas falsas, fraudar avaliações ou verificações, ou usar o app para enviar spam.</li>
        <li>Tentar acessar dados de outras pessoas ou burlar a segurança da plataforma.</li>
      </ul>
      <p>Podemos suspender ou encerrar contas que descumpram estes termos, com aviso sempre que possível.</p>

      <h2>8. Responsabilidades</h2>
      <p>
        O passeador responde pelo serviço que presta e pelos danos que causar durante o passeio; o tutor responde pelas informações sobre
        o pet e pelos danos que o pet causar por fato que ele omitiu. O DogTour responde pelo funcionamento da plataforma, na forma da lei.
        Nada nestes termos afasta direitos garantidos pelo Código de Defesa do Consumidor.
      </p>

      <h2>9. Mudanças</h2>
      <p>Podemos atualizar estes termos. Mudanças relevantes serão avisadas no app antes de valerem.</p>

      <h2>10. Lei e foro</h2>
      <p>
        Aplica-se a lei brasileira. Fica eleito o foro do domicílio do consumidor; nos demais casos, o da comarca de {LEGAL.forumCity}.
      </p>

      <h2>11. Contato</h2>
      <p>Dúvidas e reclamações: <Contact />.</p>
    </LegalPage>
  );
}
