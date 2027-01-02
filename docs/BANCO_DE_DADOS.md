# Banco de dados

Como criar ou mudar algo no banco e levar a mudança do seu computador até a produção.

**A regra principal:** esta API só lê. Tabelas, colunas e índices nascem em uma migração do [eventosBackend](https://github.com/Comunidade-Cafe-Bugado/eventosBackend/blob/develop/docs/BANCO_DE_DADOS.md). Aqui, o `prisma/schema.prisma` e o banco local só acompanham. Não mude nada direto no painel do Supabase.

## O que você quer mudar?

| Mudança | Onde fazer |
|---|---|
| Dados fictícios do banco local | Só aqui, no `04-seed.sql` ([como fazer](#só-os-dados-fictícios)) |
| Usar uma tabela ou coluna que já existe em produção | Só aqui, a partir da [etapa 2](#2-neste-repositório) |
| Criar ou alterar tabela, coluna, índice ou regra | Primeiro no `eventosBackend`, depois aqui: [todas as etapas](#o-caminho-de-uma-mudança) |
| Apagar ou renomear | Primeiro aqui, depois no `eventosBackend` ([a ordem se inverte](#apagar-ou-renomear)) |

## Os bancos

| Banco | Quem usa | Dados | Como recebe a mudança |
|---|---|---|---|
| **Local** | Cada pessoa, no próprio Docker | Fictícios | `pnpm db:reset` |
| **`eventos-dev`** | A `develop` e os previews de PR desta API, e os previews do `eventosBackend` | Fictícios, compartilhados | À mão, pela migração do `eventosBackend` |
| **Produção** | A `main` desta API, o site e o painel | Reais | À mão, pela migração do `eventosBackend` |

Cada mudança passa primeiro pelo `eventos-dev` e depois pela produção, sempre **antes** do código que precisa dela.

O deploy não altera o banco, e o usuário desta API não tem permissão para isso. Não use `prisma migrate` nem `prisma db push`.

## O caminho de uma mudança

1. Criar a migração no `eventosBackend`, já com a leitura liberada para esta API.
2. Acompanhar a mudança neste repositório e testar no banco local.
3. Abrir o PR aqui, com o link do PR de lá.
4. Esperar a migração ser aplicada no `eventos-dev` e testar no preview do PR.
5. Fazer o merge na `develop`.
6. Esperar a migração ser aplicada em produção e publicar na `main`.

## 1. No `eventosBackend`

Siga o [guia de lá](https://github.com/Comunidade-Cafe-Bugado/eventosBackend/blob/develop/docs/BANCO_DE_DADOS.md). Se a **tabela é nova**, inclua no `upgrade` da migração, trocando `patrocinadores` pelo nome dela:

```python
op.execute(
    """
DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'public_api_readonly') THEN
    GRANT SELECT ON public.patrocinadores TO public_api_readonly;
    CREATE POLICY patrocinadores_api_publica ON public.patrocinadores
      FOR SELECT TO public_api_readonly USING (true);
  END IF;
END
$do$
"""
)
```

- **São duas permissões.** Sem o `GRANT`, a API responde erro. Sem a `POLICY`, ela responde uma **lista vazia, sem erro nenhum**.
- **`USING (true)` libera todas as linhas.** Se parte dos dados não é pública, filtre: `USING (status = 'publicado')`.
- **O `IF EXISTS` é necessário**, porque o usuário `public_api_readonly` só existe no `eventos-dev` e em produção, e não no banco local do `eventosBackend`.
- **O banco local daqui não mostra esse problema**, porque nele a leitura já vem toda liberada.

### Testar esta API com a migração

Com a migração pronta na pasta do `eventosBackend`, ligue o banco dele:

```bash
docker compose up -d setup
```

E rode esta API apontando para ele:

```bash
# Linux, macOS e Git Bash
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55422/postgres
export DIRECT_URL=$DATABASE_URL
pnpm start:dev
```

```powershell
# PowerShell
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:55422/postgres"
$env:DIRECT_URL = $env:DATABASE_URL
pnpm start:dev
```

Abra http://localhost:3000/docs e teste as rotas que usam a mudança. Assim você confere se o `schema.prisma` bate com o banco de verdade. Depois, feche esse terminal: as variáveis valem só nele. O `pnpm test:smoke` não serve aqui, porque ele espera os dados do nosso seed.

## 2. Neste repositório

1. **Ajuste o `prisma/schema.prisma`** com o mesmo nome, tipo e obrigatoriedade do banco. Inclua só o que a API usa.
2. **Gere o SQL do banco local:**

   ```bash
   pnpm db:schema
   ```

   Ele reescreve o `docker/postgres/init/01-schema.sql`. Não edite esse arquivo à mão.
3. **Complete o que o Prisma não descreve**, no `02-constraints.sql`: regras `CHECK` e valores padrão.
4. **Inclua dados fictícios** no `04-seed.sql`. Uma coluna obrigatória sem valor padrão precisa entrar nos `INSERT`.
5. **Recrie o banco e teste:**

   ```bash
   pnpm exec prisma generate
   pnpm db:reset          # apaga só os dados do seu banco local
   pnpm start:dev
   pnpm test:smoke        # em outro terminal
   ```

   Tudo no Docker? Use `docker compose down -v` e `docker compose up --build`.
6. **Campo interno não pode vazar.** Se a coluna não é pública, deixe-a fora dos DTOs e inclua-a em `FORBIDDEN_KEYS`, no `test/contract.spec.ts`.

Para ver ou experimentar algo no banco local:

```bash
pnpm db:psql
```

O que você criar por ali some no próximo `db:reset` e não chega a ninguém. Para valer, precisa estar nos arquivos acima.

### Só os dados fictícios

Edite o `04-seed.sql`, rode `pnpm db:reset` e `pnpm test:smoke`. Se mudou a quantidade de registros, ajuste as contagens em `scripts/smoke-local.mjs`. **Nunca use dados reais:** o repositório é público.

## 3. No pull request

Diga na descrição:

- o link do PR da migração no `eventosBackend`;
- se ela já foi aplicada no `eventos-dev` e em produção;
- se a tabela é nova, que as duas permissões foram incluídas.

O CI confere se o `01-schema.sql` está em dia (`db-schema`) e se a API funciona com o banco local (`smoke-local` e `ambiente-local`). Ele **não** confere o `eventos-dev` nem a produção. Para isso, abra o preview do PR e teste as rotas que usam a mudança.

## 4. Antes do merge na `develop`

- [ ] A migração já foi aplicada no `eventos-dev`, por quem tem acesso ao Supabase.
- [ ] As rotas funcionam no preview do PR.
- [ ] Se a tabela é nova, o resultado desta consulta, no SQL Editor, mostra os dados esperados:

  ```sql
  BEGIN;
  SET LOCAL ROLE public_api_readonly;
  SELECT count(*) FROM public.patrocinadores;
  ROLLBACK;
  ```

  Se aparecer `permission denied to set role`, rode antes `GRANT public_api_readonly TO CURRENT_USER WITH SET TRUE, INHERIT FALSE;`.

Se o código entrar antes da migração, a `develop` e os previews respondem 500 nas rotas que usam a mudança.

## 5. Publicar

1. Faça o merge na `develop` e teste as rotas no [ambiente de desenvolvimento](https://backendeventos-public-api-git-develop-cafe-bugados-projects.vercel.app/docs). O `/health` não basta: ele só confere se o banco responde.
2. Confira se a migração já está **em produção** e repita lá os itens da etapa 4. As rotas que já estão no ar precisam continuar funcionando.
3. Publique na `main` e teste as mesmas rotas em [produção](https://v3.api.eventoscafebugado.cafebugado.com.br/docs).

Se der errado, use o **Instant Rollback** na Vercel. Ele volta o código, mas não o banco.

## Apagar ou renomear

Aqui a ordem se inverte, porque a API no ar ainda usa o nome antigo:

| Quero | Primeiro | Depois |
|---|---|---|
| Apagar uma coluna ou tabela | Esta API deixa de usá-la, inclusive no `schema.prisma`, e vai para a `main` | O `eventosBackend` apaga |
| Renomear uma coluna | O `eventosBackend` cria a nova, mantendo a antiga, e esta API passa a usar a nova | O `eventosBackend` apaga a antiga |

Tirar a coluna só das respostas não basta: enquanto ela estiver no `schema.prisma`, o Prisma ainda pode pedi-la ao banco.

## Ligar a API ao `eventos-dev`

Feito uma vez, por quem tem acesso ao Supabase e à Vercel. Só precisa ser refeito se o projeto `eventos-dev` for recriado.

**No Supabase, no projeto `eventos-dev`:**

1. No **SQL Editor**, rode o [usuario-somente-leitura.sql](sql/usuario-somente-leitura.sql) inteiro. Se algo estiver errado, ele para sem alterar nada.
2. Crie uma senha só com letras e números, diferente da de produção, e rode:

   ```sql
   ALTER ROLE public_api_readonly WITH LOGIN PASSWORD 'COLE-A-SENHA-AQUI';
   ```

   Não salve essa consulta no editor.
3. Em **Connect**, copie os endereços **Transaction pooler** (porta 6543) e **Direct connection** (porta 5432).

**Na Vercel, em Settings > Environment Variables:**

4. Crie as quatro variáveis só para **Preview**, em todas as branches:

   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | O do pooler, com o usuário `public_api_readonly.ID-DO-PROJETO`, a senha nova e `?pgbouncer=true&connection_limit=1` no fim |
   | `DIRECT_URL` | O da conexão direta, com o usuário `public_api_readonly` e a senha nova |
   | `CORS_ORIGINS` | O mesmo valor usado na `develop` |
   | `NODE_OPTIONS` | `--experimental-require-module`. Sem ela, a API não inicia na Vercel |

5. Apague as quatro que valem só para a branch `develop`. Elas têm prioridade sobre as novas.
6. Faça o **Redeploy** da `develop` e abra o `/events/stats/public` dela. O total precisa ser pequeno, e não o mesmo da produção.

**Se aparecer `prepared statement "s1" already exists`** nos logs ou no Sentry, falta o `?pgbouncer=true&connection_limit=1` no fim da `DATABASE_URL`. O sinal é um erro 500 em parte das rotas logo depois de um deploy, que some sozinho. Corrija a variável e faça o redeploy do ambiente certo.

**Nunca use o endereço de produção em Preview.** Os previews rodam código ainda não revisado. Crie variáveis novas em vez de ampliar as antigas, e não mexa nas de **Production**.

## Receber a mudança de outra pessoa

```bash
git pull
pnpm install
pnpm db:reset
```

Se você usa tudo no Docker: `git pull`, `docker compose down -v` e `docker compose up --build`.
