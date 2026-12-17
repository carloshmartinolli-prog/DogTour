/**
 * Dados da empresa nos documentos legais. Preencher quando a alteração do CNPJ
 * (MEI → ME, nome DogTour) sair, e o e-mail quando o domínio próprio existir.
 * As lojas (Apple e Google) exigem um contato real antes do envio.
 */
export const LEGAL = {
  brand: "DogTour",
  company: null as string | null, // razão social, ex.: "DogTour Tecnologia Ltda"
  cnpj: null as string | null, // ex.: "41.969.785/0001-92"
  email: null as string | null, // ex.: "privacidade@dogtour.com.br"
  forumCity: "Cruzeiro/SP",
  updatedAt: "17 de dezembro de 2026",
};

/** "DogTour" ou "DogTour (Razão Social, CNPJ x)". */
export function controllerName() {
  const extra = [LEGAL.company, LEGAL.cnpj && `CNPJ ${LEGAL.cnpj}`].filter(Boolean).join(", ");
  return extra ? `${LEGAL.brand} (${extra})` : LEGAL.brand;
}
