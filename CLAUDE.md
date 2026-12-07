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
- Transições de status do passeio (aceitar, concluir, cancelar) devem virar funções do banco na etapa 4; hoje a política permite que tutor ou passeador alterem o status.
- Ícones PNG para iOS (apple-touch-icon) ainda não existem; só há o SVG.
