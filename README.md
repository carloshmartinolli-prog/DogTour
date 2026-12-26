# DogTour

Marketplace de passeio de cães: tutores encontram, comparam e avaliam passeadores verificados, com agenda, percursos e avaliações reais.

- Protótipo navegável (fase 0): [`docs/prototipo.html`](docs/prototipo.html)
- Briefing da fase 1 (decisões de produto e negócio): [`docs/briefing-fase1.md`](docs/briefing-fase1.md)

## Andamento da fase 1

| Etapa | Entrega | Status |
|---|---|---|
| 1 | Cadastro e login (tutor e passeador), perfis, pets | **Pronto** |
| 2 | Verificação: documento, selfie e certidão, com aprovação manual | **Pronto** |
| 3 | Agenda dos dois lados e busca por compatibilidade | **Pronto** |
| 4 | Pedido, aceite e passeio de apresentação | **Pronto** |
| 5 | Fotos de início e fim, resumo, avaliações | **Pronto** |
| 6 | Percursos-padrão do passeador | Banco pronto, telas a fazer |

## Tecnologia

- **Next.js 16** (App Router, TypeScript, Tailwind CSS 4), instalável no celular (PWA)
- **Supabase**: banco Postgres, login e armazenamento de arquivos
- **Vercel**: hospedagem

## Como colocar no ar

### 1. Criar o projeto no Supabase
1. Crie uma conta em supabase.com e clique em **New project**. Região sugerida: **South America (São Paulo)**.
2. Guarde a senha do banco num lugar seguro.

### 2. Criar as tabelas
No painel do projeto, abra **SQL Editor** → **New query** e rode, **um de cada vez e nesta ordem**, o conteúdo de cada arquivo da pasta [`supabase/migrations`](supabase/migrations):

1. `20261207000000_base.sql`: tabelas e regras de segurança
2. `20261208000000_verificacao.sql`: regras da verificação de passeadores
3. `20261211000000_agenda_busca.sql`: gravação da agenda e busca de passeadores
4. `20261216000000_pedidos.sql`: pedidos de passeio, aceite, cancelamento e contato
5. `20261217000000_fotos_avaliacoes.sql`: fotos de início e fim, resumo e avaliações
6. `20261218000000_excluir_conta.sql`: exclusão de conta pelo próprio usuário
7. `20261226000000_notificacoes.sql`: notificações push (configuração em [docs/notificacoes.md](docs/notificacoes.md))

Projeto novo e vazio? Em vez dos arquivos um a um, rode uma vez o [`supabase/setup-completo.sql`](supabase/setup-completo.sql), que junta todos em ordem.

Cada arquivo só pode ser rodado uma vez. Quando surgir um arquivo novo nessa pasta, rode apenas ele.

Isso cria as tabelas, as regras de segurança (cada usuário só vê e altera o que é dele) e as pastas de arquivos.

### 3. Configurar o login
Em **Authentication → URL Configuration**:
- **Site URL**: o endereço do app (no começo, `http://localhost:3000`; depois, o endereço da Vercel ou o domínio).
- **Redirect URLs**: adicione `http://localhost:3000/**` e, quando tiver, `https://SEU-ENDERECO/**`.

A confirmação de e-mail vem ligada por padrão e deve continuar assim.

### 4. Variáveis de ambiente
Copie `.env.example` para `.env.local` e preencha com os dados de **Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Nunca coloque a chave `service_role` (secreta) no app.

### 5. Rodar no computador
```bash
npm install
npm run dev
```
Abra http://localhost:3000.

### 6. Publicar na Vercel
1. Em vercel.com, **Add New → Project** e importe este repositório.
2. Em **Environment Variables**, cadastre as mesmas três variáveis (com `NEXT_PUBLIC_SITE_URL` apontando para o endereço da Vercel).
3. Clique em **Deploy**. Depois, atualize a **Site URL** e as **Redirect URLs** no Supabase com o endereço final.

### 7. Virar administrador
Depois de criar sua conta no app, rode no SQL Editor do Supabase (trocando o e-mail):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'seu@email.com');
```

O administrador aprova a verificação dos passeadores em **Verificações** (menu do topo).

## Estrutura

```
src/
  app/
    (auth)/entrar, (auth)/cadastro   login e cadastro
    auth/confirm                     destino do link de confirmação de e-mail
    inicio                           painel com os primeiros passos de cada perfil
    perfil                           dados pessoais e perfil profissional do passeador
    pets                             pets do tutor
    verificacao                      envio de documentos pelo passeador
    admin/verificacoes               análise e aprovação dos passeadores
    actions/                         Server Actions (toda gravação passa por aqui)
  components/                        peças de interface
  lib/                               sessão, Supabase e textos fixos
  proxy.ts                           renova a sessão e protege as páginas internas
supabase/migrations/                 esquema do banco (rodar em ordem)
supabase/config.jsonc                configuração do Supabase local (opcional)
docs/                                protótipo e briefing
```

## Segurança, em resumo

- Todas as tabelas usam Row Level Security.
- O telefone fica numa tabela separada, que só o próprio usuário enxerga.
- Papel (tutor, passeador, admin), status de verificação e nota média não podem ser alterados pelo app: só por funções do banco.
- Ninguém se cadastra como admin.
- Só avalia quem concluiu um passeio, uma vez por passeio, e a nota média é recalculada automaticamente.
