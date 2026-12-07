# DogTour

Marketplace de passeio de cães: tutores encontram, comparam e avaliam passeadores verificados, com agenda, percursos e avaliações reais.

- Protótipo navegável (fase 0): [`docs/prototipo.html`](docs/prototipo.html)
- Briefing da fase 1 (decisões de produto e negócio): [`docs/briefing-fase1.md`](docs/briefing-fase1.md)

## Andamento da fase 1

| Etapa | Entrega | Status |
|---|---|---|
| 1 | Cadastro e login (tutor e passeador), perfis, pets | **Pronto** |
| 2 | Verificação: documento, selfie e certidão, com aprovação manual | Banco pronto, telas a fazer |
| 3 | Agenda dos dois lados e busca por compatibilidade | A fazer |
| 4 | Pedido, aceite e passeio de apresentação | A fazer |
| 5 | Fotos de início e fim, resumo com percurso, avaliações | Banco pronto, telas a fazer |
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
1. No painel do projeto, abra **SQL Editor** → **New query**.
2. Cole todo o conteúdo de [`supabase/migrations/20261207000000_base.sql`](supabase/migrations/20261207000000_base.sql) e clique em **Run**.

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

O administrador aprova a verificação dos passeadores (telas na etapa 2).

## Estrutura

```
src/
  app/
    (auth)/entrar, (auth)/cadastro   login e cadastro
    auth/confirm                     destino do link de confirmação de e-mail
    inicio                           painel com os primeiros passos de cada perfil
    perfil                           dados pessoais e perfil profissional do passeador
    pets                             pets do tutor
    actions/                         Server Actions (toda gravação passa por aqui)
  components/                        peças de interface
  lib/                               sessão, Supabase e textos fixos
  proxy.ts                           renova a sessão e protege as páginas internas
supabase/migrations/                 esquema do banco
docs/                                protótipo e briefing
```

## Segurança, em resumo

- Todas as tabelas usam Row Level Security.
- O telefone fica numa tabela separada, que só o próprio usuário enxerga.
- Papel (tutor, passeador, admin), status de verificação e nota média não podem ser alterados pelo app: só por funções do banco.
- Ninguém se cadastra como admin.
- Só avalia quem concluiu um passeio, uma vez por passeio, e a nota média é recalculada automaticamente.
