# SafeLife AI

Aplicação de monitoramento preditivo de caldeiras construída com Next.js App Router. A autenticação usa Supabase; o painel ainda contém áreas de demonstração e nem todas as telas persistem dados.

Requisito de execução: Node.js 22 ou superior.

> **Modo de demonstração temporário:** as páginas estão acessíveis sem login para facilitar a revisão visual. As APIs de dados e atualização de senha ainda exigem autenticação. Reative as proteções antes de usar dados reais ou manter o app publicado.

## Executar localmente

```powershell
npm install
npm run dev
```

Se `.env.local` ainda não existir, crie-o a partir de `.env.example` e configure as variáveis indicadas abaixo. São aceitos `NEXT_PUBLIC_SUPABASE_URL` com `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; em ambientes de servidor, também são aceitos `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Não substitua um `.env.local` que já contenha seus valores. Abra `http://localhost:3000`.

## Conectar o Supabase

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard) e crie um projeto. Guarde a senha do banco em um gerenciador seguro.
2. No projeto, copie a **Project URL** em **Project Settings > API** e a chave pública **anon** em **Project Settings > API Keys**. A chave pública pode ser usada no navegador; políticas RLS devem proteger as tabelas que armazenam dados.
3. No desenvolvimento local, coloque esses valores em `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anon
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   PASSWORD_RECOVERY_SECRET=
   ```

4. Preencha `PASSWORD_RECOVERY_SECRET` com pelo menos 32 bytes aleatórios (por exemplo, `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`) e mantenha-o apenas no servidor.
5. Nunca use `service_role` ou uma chave `secret` em variáveis `NEXT_PUBLIC_*`, no navegador ou em commits. `.env.local` já está no `.gitignore`. As sessões Supabase são mantidas em cookies `HttpOnly`; em produção também usam `Secure`.
6. Os clientes estão em `lib/supabase/client.js` (navegador) e `lib/supabase/server.js` (servidor). Login, cadastro, atualização de senha e gravações autenticadas passam por rotas server-side. Cadastros com confirmação retornam por `/auth/callback`; a recuperação usa `/auth/confirm`.
7. Para criar as tabelas da aplicação, abra o SQL Editor no painel do Supabase e execute `supabase/schema.sql`.

### Login de desenvolvimento por username

O login continua aceitando e-mail. Para permitir também um alias de username, configure no `.env.local` e nas variáveis do projeto Vercel:

```dotenv
DEV_LOGIN_USERNAME=devsafelife
DEV_LOGIN_EMAIL=email-da-conta-existente-no-supabase
```

O e-mail deve pertencer a um usuário já cadastrado no Supabase Auth. O servidor usa o alias para localizar esse e-mail e o Supabase valida a senha; nenhuma senha é salva em variável de ambiente ou no código. Essas variáveis não devem usar o prefixo `NEXT_PUBLIC_`.

## Publicar na Vercel

1. Envie o repositório para o GitHub.
2. Entre em [vercel.com](https://vercel.com), selecione **Add New > Project** e importe o repositório.
3. Mantenha **Framework Preset: Next.js**, **Root Directory: `./`** e os comandos padrão de build. A Vercel detecta o Next.js automaticamente; não é necessário um `vercel.json` customizado.
4. Antes de publicar, em **Environment Variables**, configure:

   | Nome | Valor | Exposição |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase | Pública |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública anon/publishable | Pública |
   | `NEXT_PUBLIC_SITE_URL` | URL canônica do app, sem `/` no final | Pública |
   | `PASSWORD_RECOVERY_SECRET` | Segredo aleatório de pelo menos 32 bytes | Somente servidor |
   | `DEV_LOGIN_USERNAME` e `DEV_LOGIN_EMAIL` | Alias e e-mail existente do usuário de desenvolvimento | Somente servidor |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` | Chaves do Cloudflare Turnstile; ambas ativam o CAPTCHA | Pública / somente servidor |

   Selecione **Production**, **Preview** e **Development** (ou os ambientes que pretende usar). Use como `NEXT_PUBLIC_SITE_URL` a URL canônica de cada ambiente; gere um `PASSWORD_RECOVERY_SECRET` forte e exclusivo para cada ambiente.
5. Clique em **Deploy**. Para mudanças futuras, faça push para o GitHub; a Vercel criará deployments automaticamente.
6. Se alterar variáveis depois do deploy, faça **Redeploy** para que o novo build as receba.
7. Para rodar localmente usando as variáveis cadastradas na Vercel, instale a CLI e execute `vercel link` e `vercel env pull .env.local` na raiz do projeto.

## Configuração manual de recuperação no Supabase

1. Em **Authentication > URL Configuration**, defina **Site URL** para o domínio principal publicado na Vercel. Em **Redirect URLs**, permita `https://seu-dominio.vercel.app/auth/confirm?next=/redefinir-senha`, `https://seu-dominio.vercel.app/auth/callback` e os equivalentes locais `http://localhost:3000/auth/confirm?next=/redefinir-senha` e `http://localhost:3000/auth/callback`. Para Preview, use padrões restritos ao domínio da sua equipe Vercel.
2. Em **Authentication > Email Templates > Reset Password**, use um link direto para o Route Handler, usando o `RedirectTo` enviado pelo app:

   ```html
   <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">
     Redefinir senha
   </a>
   ```

   O template padrão com `{{ .ConfirmationURL }}` não entrega `token_hash` diretamente à rota `/auth/confirm`.
3. Em **Authentication > Password Settings**, configure a política de senha para no mínimo 12 caracteres. Em **Authentication > Rate Limits**, revise os limites de envio de e-mail. Para produção, configure SMTP próprio e verifique o domínio do remetente. A interface aplica 60 segundos de cooldown; o limite do Supabase continua sendo a proteção no servidor.
4. Opcionalmente, crie um widget Cloudflare Turnstile e configure as duas variáveis de ambiente documentadas para ativar a verificação CAPTCHA.

## Checklist de testes

- Solicitar redefinição para e-mail cadastrado e não cadastrado: a interface deve mostrar exatamente a mesma mensagem genérica.
- Enviar novamente durante 60 segundos: botão permanece desabilitado e exibe a contagem regressiva.
- Abrir link expirado ou já usado: redireciona para `/esqueci-senha?erro=link_invalido`.
- Tentar senha curta, sem letra, sem número ou confirmação diferente: rejeitada no cliente e no servidor.
- Redefinir com senha válida: sessão atual e outras sessões são encerradas; login mostra confirmação de sucesso.
- Testar `next=//example.com`, `next=https://example.com` e `next=/\example.com`: nenhum deve sair do domínio; links inválidos vão para a tela de link inválido.
- Tentar abrir `/redefinir-senha` sem sessão/cookie de recuperação válidos: redireciona para `/esqueci-senha`.

## Verificação e limites atuais

- Confirme que o deployment da Vercel concluiu e abra a URL de produção.
- No Supabase, permita os callbacks de confirmação e recuperação descritos acima.
- Algumas telas ainda usam dados locais/de demonstração. Antes de armazenar dados reais, implemente as consultas e migrações necessárias e habilite RLS com políticas específicas para cada tabela.
- Não use dados operacionais reais até a persistência e as políticas RLS estarem concluídas.

## Estrutura

```text
app/                    páginas Next.js
components/             componentes de caldeiras, inspeção e interface
lib/supabase/           clientes Supabase para navegador e servidor
lib/schemas.ts          validação de dados com Zod
lib/caldeira-dados.ts   dados locais de demonstração
```

## Minhas Caldeiras e regiões

A tela `/minhas-caldeiras` possui tabela responsiva, filtros, ordenação por
classe, personalização de colunas com arrastar e soltar, exportação CSV e
impressão/PDF pelo navegador. Ao abrir uma região, o botão leva para
`/caldeiras/[id]/regioes`.

Antes de publicar os dados reais no Supabase:

1. Execute `supabase/migrations/20261202_minhas_caldeiras.sql` no SQL Editor
   do projeto.
2. Revise os registros de `conservation_classes`; a migração cria valores
   iniciais sugeridos e utiliza RLS.
3. Cadastre regiões em `caldeira_regioes`. Cada região pertence a uma
   `caldeira` do mesmo usuário.
4. As preferências da tabela são gravadas em `user_table_preferences`,
   protegidas por RLS por `user_id`.
5. O arquivo `supabase/seed.sql` contém um modelo opcional de seed; substitua
   o UUID e descomente o bloco antes de usá-lo. O modo de demonstração usa
   cinco caldeiras locais, incluindo CR-3.
