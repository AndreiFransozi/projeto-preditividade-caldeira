# SafeLife AI

Aplicação de monitoramento preditivo de caldeiras construída com Next.js App Router. O painel ainda usa dados de demonstração: login, formulários e listagens não autenticam usuários nem persistem dados. Os clientes Supabase estão preparados para a próxima etapa de integração.

Requisito de execução: Node.js 22 ou superior.

## Executar localmente

```powershell
npm install
npm run dev
```

Se `.env.local` ainda não existir, crie-o a partir de `.env.example` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os valores do seu projeto Supabase. Não substitua um `.env.local` que já contenha seus valores. Abra `http://localhost:3000`.

## Conectar o Supabase

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard) e crie um projeto. Guarde a senha do banco em um gerenciador seguro.
2. No projeto, copie a **Project URL** em **Project Settings > API** e a chave **Publishable** (`sb_publishable_...`) em **Project Settings > API Keys**. A chave pode ser usada no navegador; políticas RLS devem proteger as tabelas quando a aplicação passar a gravar dados.
3. No desenvolvimento local, coloque esses valores em `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_sua_chave
   ```

4. Nunca use `service_role` ou uma chave `secret` em variáveis `NEXT_PUBLIC_*`, no navegador ou em commits. `.env.local` já está no `.gitignore`.
5. Os clientes estão em `lib/supabase/client.js` (navegador) e `lib/supabase/server.js` (servidor). Eles validam as variáveis quando inicializados. A aplicação atual ainda não os chama nem lê/escreve dados no Supabase.
6. Para criar as tabelas da aplicação, abra o SQL Editor no painel do Supabase e execute `supabase/schema.sql`.

## Publicar na Vercel

1. Envie o repositório para o GitHub.
2. Entre em [vercel.com](https://vercel.com), selecione **Add New > Project** e importe o repositório.
3. Mantenha **Framework Preset: Next.js**, **Root Directory: `./`** e os comandos padrão de build. A Vercel detecta o Next.js automaticamente; não é necessário um `vercel.json` customizado.
4. Antes de publicar, em **Environment Variables**, adicione:

   | Nome | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave Publishable do Supabase |

   Selecione **Production**, **Preview** e **Development** (ou os ambientes que pretende usar). Para projetos Supabase separados por ambiente, use as credenciais correspondentes em cada ambiente.
5. Clique em **Deploy**. Para mudanças futuras, faça push para o GitHub; a Vercel criará deployments automaticamente.
6. Se alterar variáveis depois do deploy, faça **Redeploy** para que o novo build as receba.
7. Para rodar localmente usando as variáveis cadastradas na Vercel, instale a CLI e execute `vercel link` e `vercel env pull .env.local` na raiz do projeto.

## Verificação e limites atuais

- Confirme que o deployment da Vercel concluiu e abra a URL de produção.
- As variáveis configuram o acesso ao projeto Supabase, mas ainda não habilitam autenticação ou persistência nesta versão. O login é apenas visual e as telas usam dados locais/de demonstração.
- Antes de armazenar dados reais, implemente as consultas e migrações necessárias e habilite RLS com políticas específicas para cada tabela. Não use dados operacionais reais até essa etapa estar concluída.

## Estrutura

```text
app/                    páginas Next.js
components/             componentes de caldeiras, inspeção e interface
lib/supabase/           clientes Supabase para navegador e servidor
lib/schemas.ts          validação de dados com Zod
lib/caldeira-dados.ts   dados locais de demonstração
```
