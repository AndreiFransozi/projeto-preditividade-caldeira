# SafeLife AI

Aplicação de monitoramento preditivo de caldeiras construída com Next.js App Router. A autenticação usa Supabase; o painel ainda contém áreas de demonstração e nem todas as telas persistem dados.

Requisito de execução: Node.js 22 ou superior.

## Executar localmente

```powershell
npm install
npm run dev
```

Se `.env.local` ainda não existir, crie-o a partir de `.env.example` e preencha as variáveis públicas do Supabase. São aceitos `NEXT_PUBLIC_SUPABASE_URL` com `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; em ambientes de servidor, também são aceitos `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Não substitua um `.env.local` que já contenha seus valores. Abra `http://localhost:3000`.

## Conectar o Supabase

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard) e crie um projeto. Guarde a senha do banco em um gerenciador seguro.
2. No projeto, copie a **Project URL** em **Project Settings > API** e a chave pública **anon** em **Project Settings > API Keys**. A chave pública pode ser usada no navegador; políticas RLS devem proteger as tabelas que armazenam dados.
3. No desenvolvimento local, coloque esses valores em `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anon
   ```

4. Nunca use `service_role` ou uma chave `secret` em variáveis `NEXT_PUBLIC_*`, no navegador ou em commits. `.env.local` já está no `.gitignore`.
5. Os clientes estão em `lib/supabase/client.js` (navegador) e `lib/supabase/server.js` (servidor). Login, cadastro e proteção das páginas usam autenticação Supabase. Cadastros com confirmação por e-mail retornam pelo caminho `/auth/callback`; a redefinição de senha envia um link por e-mail e permite definir a nova senha em `/redefinir-senha`.
6. Para criar as tabelas da aplicação, abra o SQL Editor no painel do Supabase e execute `supabase/schema.sql`.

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
4. Antes de publicar, em **Environment Variables**, adicione as variáveis públicas `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Os nomes `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`, usados por integrações do Supabase, também são aceitos e mapeados para o cliente do navegador:

   | Nome | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública anon do Supabase |

   Selecione **Production**, **Preview** e **Development** (ou os ambientes que pretende usar). Para projetos Supabase separados por ambiente, use as credenciais correspondentes em cada ambiente.
5. Clique em **Deploy**. Para mudanças futuras, faça push para o GitHub; a Vercel criará deployments automaticamente.
6. Se alterar variáveis depois do deploy, faça **Redeploy** para que o novo build as receba.
7. Para rodar localmente usando as variáveis cadastradas na Vercel, instale a CLI e execute `vercel link` e `vercel env pull .env.local` na raiz do projeto.

## Verificação e limites atuais

- Confirme que o deployment da Vercel concluiu e abra a URL de produção.
- No Supabase, em **Authentication > URL Configuration**, permita a URL da aplicação seguida de `/auth/callback` para confirmação de e-mail e redefinição de senha (por exemplo, `http://localhost:3000/auth/callback` em desenvolvimento e a URL equivalente em produção).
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
