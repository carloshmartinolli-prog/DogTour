# DogTour: briefing para a fase 1 (MVP funcional)

Cole este texto no início de uma sessão nova do Claude Code, com o repositório `dogtour` selecionado.

## Contexto
DogTour é um marketplace de passeio de cães: tutores encontram, comparam e avaliam passeadores.
Protótipo navegável (fase 0) já validado: https://claude.ai/artifact/QLUtxy5HBYhMwxZXRTd8jV
Entrevistas de validação feitas: 4 de 5 tutores pagariam R$ 35 a R$ 55; passeadores aceitaram a taxa e topam o piloto.

## Aprendizados das entrevistas
- Recurso favorito dos tutores: agenda do passeador cruzada com a agenda do cão.
- Maior medo dos tutores: o perfil não corresponder ao passeador real. Confiança é o produto.
- Hoje os tutores encontram passeador por indicação e vizinho.
- Passeadores têm em média 3 a 4 clientes e querem mais clientes e incentivos.

## Modelo de receita
- Taxa sobre o passeador, por níveis contados nos últimos 90 dias e com nota mínima de 4,5:
  - Início: 0 a 39 passeios, 15%
  - Prata: 40 a 99 passeios, 12%
  - Ouro: 100 ou mais passeios, 10% (piso)
- Passeadores fundadores: 60 dias sem taxa, depois começam no nível Prata, com selo "Fundador".
- Anúncios hiperlocais de pet shops (card "Patrocinado" na busca, com clique registrado).
- Programa de indicação por cupom: fica para depois do piloto. NÃO isentar "clientes próprios" do passeador (brecha de fraude).

## Stack
Next.js (App Router, TypeScript) como PWA, Supabase (Postgres, Auth, Storage, RLS), Vercel, Mapbox ou Google Maps.
Pagamento dentro do app só na fase 2. No piloto, o tutor paga o passeador direto por Pix.

## Escopo da fase 1, em ordem
1. Cadastro e login de tutor e passeador, perfis, pets.
2. Verificação: documento + selfie + certidão de antecedentes, com aprovação manual por um painel de administração.
3. Agenda dos dois lados (7 dias × 5 faixas: 6–9h, 9–12h, 12–15h, 15–18h, 18–21h) e busca por compatibilidade, nota, preço e distância.
4. Pedido, aceite e recusa, e passeio de apresentação gratuito (15 min, com o tutor junto).
5. Fotos de início e fim com horário registrado, resumo com percurso, avaliações com 4 critérios
   (pontualidade, cuidado, comunicação, percurso). Só avalia quem concluiu um passeio pelo app.
6. Percursos-padrão cadastrados pelo passeador. Nada de GPS ao vivo na fase 1.

## Metas do piloto (um bairro de capital)
10 passeadores fundadores verificados; 30 ou mais tutores ativos em 60 dias; pelo menos 60% dos tutores
fazendo um segundo passeio em até 30 dias; nota média acima de 4,5; pelo menos 30% dos tutores novos vindos de indicação.
Métrica de saúde: pedidos novos por passeador por mês.

## Primeira tarefa
Criar a base: projeto Next.js + PWA, esquema do banco no Supabase (migrations SQL com RLS) para
profiles, pets, walker_profiles, availability, needs, routes, walks, reviews, verifications, e cadastro e login com escolha de perfil.
