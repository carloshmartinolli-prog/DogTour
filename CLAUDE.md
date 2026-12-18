# DogTour

@AGENTS.md

Marketplace de passeio de cães (tutores × passeadores). Contexto de produto e decisões de negócio em `docs/briefing-fase1.md`; protótipo de referência visual em `docs/prototipo.html`.

## Convenções
- Interface e mensagens em português do Brasil. Código e nomes de tabelas em inglês.
- Gravações sempre via Server Actions em `src/app/actions/`, usando `requireSession()` de `src/lib/auth.ts`.
- Formulários usam `useFormAction` de `src/components/form-bits.tsx` (não apaga os campos em caso de erro).
- Mudanças no banco: nova migration em `supabase/migrations/` com RLS; colunas sensíveis só mudam por funções `security definer`.
- `cacheComponents` está desligado de propósito: as páginas internas dependem da sessão.
- Antes de entregar: `npx tsc --noEmit`, `npm run lint` e `npm run build`.

## Pendências conhecidas
- Passeios só mudam por funções do banco (request_walk, respond_walk, cancel_walk, start_walk, finish_walk, complete_walk); o app não tem INSERT/UPDATE em walks. Passeio normal termina com foto de fim e resumo (finish_walk); complete_walk vale só para a apresentação.
- Fotos do passeio: `passeios/<passeador>/<passeio>/inicio|fim-<ts>.jpg`, comprimidas no celular (src/lib/photo.ts) antes do envio.
- Sem notificações ainda: passeador só vê pedido novo ao abrir o app.
- Confirmação de e-mail está DESLIGADA no Supabase (limite de 2 e-mails/hora do servidor padrão). Religar junto com SMTP próprio antes do piloto.
- Exclusão de conta: prepare_account_deletion (marca e lista arquivos) → app apaga arquivos pelo Storage → delete_my_account. Tabela nova com dado do usuário precisa de `on delete cascade` (ou `set null`) para não travar a exclusão.
- Páginas legais (/termos, /privacidade, /excluir-conta) leem empresa, CNPJ e e-mail de `src/lib/legal.ts`: preencher antes de enviar às lojas.
- Ao criar migration, gere de novo `supabase/setup-completo.sql` (comando no topo do arquivo, mantendo o cabeçalho).
- Agenda é uma grade semanal fixa (7 dias × 5 faixas, célula = dia*5+faixa); exceções por data ficam para depois do piloto.
