# Notificações push: como ligar

O código já está pronto. Faltam contas e chaves, que só o dono do projeto cria.
Nenhuma chave secreta vai para o app, para a Vercel ou para o chat.

| Peça | Onde fica |
|---|---|
| Gatilhos que decidem quando avisar | Banco (migration `20261226000000_notificacoes.sql`) |
| Função que entrega o aviso | Supabase → Edge Functions → `push` (`supabase/functions/push/index.ts`) |
| Arquivo do Firebase do app Android | GitHub → segredo `GOOGLE_SERVICES_JSON` |
| Chave do Firebase para enviar | Supabase → Edge Functions → Secrets → `FIREBASE_SERVICE_ACCOUNT` |
| Chave da Apple (iPhone, depois da conta Apple) | Supabase → Edge Functions → Secrets → `APNS_*` |

## 1. Banco (Supabase de São Paulo)

1. SQL Editor → rode o arquivo `supabase/migrations/20261226000000_notificacoes.sql` inteiro.
2. Numa query nova, crie os dois segredos do Vault (troque nada, o endereço já é o do projeto):

   ```sql
   select vault.create_secret('https://vowfbyanvlrhsqzplmzk.supabase.co/functions/v1/push', 'push_url');
   select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'push_secret');
   ```

3. Copie o valor gerado (vai no passo 3.4):

   ```sql
   select decrypted_secret from vault.decrypted_secrets where name = 'push_secret';
   ```

## 2. Firebase (Android)

1. Abra console.firebase.google.com → **Criar projeto** → nome `DogTour` → desligue o Google Analytics → **Criar**.
2. Na página do projeto, clique no ícone do **Android** → nome do pacote `br.com.dogtour.app` → apelido `DogTour` → **Registrar app**.
3. Baixe o **google-services.json**. Pule os outros passos do assistente (o código já está pronto).
4. No GitHub: repositório DogTour → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - Name: `GOOGLE_SERVICES_JSON`
   - Secret: abra o google-services.json num bloco de notas e cole o conteúdo inteiro.
5. De volta ao Firebase: engrenagem → **Configurações do projeto** → **Contas de serviço** → **Gerar nova chave privada**. Baixa um arquivo `.json`. Ele é secreto: guarde para o passo 3.4 e apague do computador depois.

## 3. Função de envio (Supabase)

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nome: `push`. Apague o código de exemplo e cole o conteúdo de `supabase/functions/push/index.ts`. **Deploy**.
3. Nas configurações da função `push`, **desligue** a verificação de JWT ("Verify JWT" / "Enforce JWT verification"). Quem protege a função é o `PUSH_SECRET`.
4. **Edge Functions** → **Secrets** → adicione:
   - `PUSH_SECRET`: o valor copiado no passo 1.3.
   - `FIREBASE_SERVICE_ACCOUNT`: o conteúdo inteiro do `.json` do passo 2.5.

## 4. Novo APK e teste

1. GitHub → **Actions** → **App Android (teste)** → **Run workflow** → branch `main`. O log deve dizer "Firebase configurado: app com notificações".
2. **Desinstale o DogTour antigo do celular** (cada APK de teste sai com uma assinatura diferente, e o Android recusa a atualização).
3. Instale o APK novo, entre como **passeador** e toque em **Ativar** no convite de notificações.
4. No computador, entre como **tutor** e peça um passeio para esse passeador. O celular deve apitar com "Novo pedido de passeio". Tocar no aviso abre o passeio.

Se não chegar: Supabase → Edge Functions → `push` → **Logs**. Mensagem "proibido" = `PUSH_SECRET` diferente do Vault; "Firebase recusou" = chave do passo 2.5 colada errada.

## 5. iPhone (depois da conta Apple Developer)

1. developer.apple.com → **Certificates, IDs & Profiles** → **Keys** → **+** → marque **Apple Push Notifications service (APNs)** → baixe o arquivo `.p8` (só dá para baixar uma vez).
2. Supabase → Edge Functions → Secrets:
   - `APNS_KEY`: conteúdo do `.p8`
   - `APNS_KEY_ID`: o Key ID mostrado na página da chave
   - `APNS_TEAM_ID`: o Team ID (canto superior direito da conta Apple)
   - `APNS_BUNDLE_ID`: `br.com.dogtour.app`
3. Apps do TestFlight e da App Store usam o servidor de produção da Apple (padrão). Só apps instalados direto pelo Xcode precisam de `APNS_SANDBOX` = `1`.
