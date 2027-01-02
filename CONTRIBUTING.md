# Contribuindo com o backendeventos-public-api

Para participar, chame um dos [líderes do projeto](https://github.com/Comunidade-Cafe-Bugado/.github/blob/main/CONTRIBUTING.md#líderes). Só quem é do time abre issues e pull requests.

## Fluxo de branches

Este repositório usa duas branches de longa duração:

- **`main`** — reflete o que está (ou vai) para produção. Protegida:
  só recebe Pull Requests vindos de `develop` ou de branches `hotfix/*`
  (para correções urgentes). Push direto é bloqueado.
- **`develop`** — branch de integração. Todo o trabalho do dia a dia
  acontece aqui. Push direto também é bloqueado; toda mudança entra via PR.

Branches de feature/correção **nascem sempre a partir de `develop`**
(nunca de `main`, exceto hotfix) e são apagadas depois do merge.

Convenção de nomes:

| Prefixo     | Uso                                                 |
|-------------|------------------------------------------------------|
| `feat/`     | nova funcionalidade                                   |
| `fix/`      | correção de bug                                       |
| `chore/`    | manutenção, build, dependências, configuração         |
| `docs/`     | documentação                                          |
| `refactor/` | refatoração sem mudança de comportamento              |
| `test/`     | testes                                                |
| `hotfix/`   | correção urgente indo direto para `main`        |

Exemplo de fluxo:

```bash
git checkout develop
git pull origin develop
git checkout -b feat/endpoint-busca-por-tag
# ... commits ...
git push -u origin feat/endpoint-busca-por-tag
# abrir PR: feat/endpoint-busca-por-tag -> develop
```

## Conventional Commits

As mensagens de commit seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/),
validado automaticamente pelo commitlint (hook `commit-msg` do Husky) antes
mesmo do push. Formato:

```
<tipo>(<escopo opcional>): <descrição no imperativo>
```

Escreva a descrição em **português**, com até 72 caracteres e sem começar com
maiúscula. Não use `Co-Authored-By`.

Exemplos:

```
feat: adiciona endpoint de listagem de eventos por tag
fix: corrige serialização de data_evento no controller de eventos
docs: atualiza README com instruções de setup local
chore: atualiza dependências de desenvolvimento
refactor: extrai validação de slug para um pipe reutilizável
test: cobre cenário de contribuidor duplicado no service
```

Tipos aceitos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`,
`build`, `ci`, `chore`, `revert`.

**O título do PR importa:** PRs entram em `develop` por squash, então o
título do PR vira a mensagem do commit (e define a próxima versão, veja
abaixo). O check `pr-title` (`.github/workflows/pr-title.yml`) confere o título e
os commits do PR com as mesmas regras do hook (`commitlint.config.js`). Para
corrigir o título, basta editá-lo. Os PRs do Dependabot são a exceção.

## Versionamento e releases

As releases são geradas automaticamente pelo [semantic-release](https://semantic-release.gitbook.io/)
(job `release` do CI, configuração em `.releaserc.json`), sempre **depois**
que todos os outros jobs do CI passam num push:

A versão é publicada só na `main`, como release estável (ex.: `v0.2.0`). A `develop` não gera versão.

A versão é calculada pelos commits desde a última release:

| Commits                                                   | Próxima versão                  |
|-----------------------------------------------------------|---------------------------------|
| só `fix:` / `perf:` / `refactor:` / `revert:`             | patch: `0.2.0` → `0.2.1`        |
| algum `feat:`                                             | minor: `0.2.1` → `0.3.0`        |
| `feat!:` ou rodapé `BREAKING CHANGE:`                     | minor enquanto estivermos em `0.x`: `0.3.0` → `0.4.0` |
| só `chore` / `docs` / `test` / `ci` / `style` / `build` | **nenhuma release**                |

> Enquanto a API não estabilizar, breaking change **não** leva a `1.0.0`. Ir
> para `1.0.0` é uma decisão do time: remover a regra
> `{ "breaking": true, "release": "minor" }` do `.releaserc.json`.

As notas de cada release (em português, agrupadas por tipo, com link para cada
PR) ficam em **Releases** no GitHub e são postadas no `#api-github` do
Discord. Nada é commitado nas branches: não existe `CHANGELOG.md` e a versão
do `package.json` não é atualizada.

### Desfazer uma release

```bash
gh release delete vX.Y.Z --cleanup-tag
```

## Ambiente local com Docker

Para rodar a API com dados, **ninguém precisa de credencial do Supabase**. O
`docker compose` sobe um Postgres na sua máquina com o mesmo schema da
produção, dados fictícios e a mesma role somente leitura
(`public_api_readonly`). O banco de produção nunca é tocado.

Também **não é preciso criar um `.env`**: sem ele, a API usa o banco local.

### Tudo no Docker

Só precisa do Docker Desktop (ou Docker Engine) rodando:

```bash
git clone https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api.git
cd backendeventos-public-api
docker compose up --build   # API em http://localhost:3000, Swagger em /docs
```

Mudanças em `src/` recarregam sozinhas. Mudou o `schema.prisma` ou as
dependências? Rode o mesmo comando de novo: o `--build` atualiza a imagem.

### Só o banco no Docker

Com Node 22 (`.nvmrc`) e pnpm. Desligue antes a API do Docker
(`docker compose down`), porque as duas usam a porta 3000:

```bash
pnpm install
pnpm db:up            # sobe o Postgres em 127.0.0.1:5433 com schema + seed
pnpm start:dev        # API em http://localhost:3000, Swagger em /docs
```

Mesmo usando tudo no Docker, rode `pnpm install` antes do primeiro commit: é
ele que ativa os hooks.

### Conferir o ambiente

Para conferir se está tudo certo, com a API rodando, em outro terminal:

```bash
pnpm test:smoke       # ~22 verificações contra a API + banco local
```

### Comandos do banco local

| Comando | O que faz |
|---|---|
| `pnpm db:up` | Sobe o banco (cria e popula na primeira vez). |
| `pnpm db:down` | Para o banco (e a API, se estiver no Docker), mantendo os dados. |
| `pnpm db:reset` | Apaga tudo e recria do zero (schema + seed). |
| `pnpm db:logs` | Mostra os logs do Postgres (erros de init aparecem aqui). |
| `pnpm db:psql` | Abre um `psql` como superusuário dentro do container. |
| `pnpm db:schema` | Regenera `docker/postgres/init/01-schema.sql` a partir do `schema.prisma`. |

### Como o banco local é montado

Os arquivos de `docker/postgres/init/` rodam em ordem, **só quando o volume
está vazio** (primeiro `db:up` ou depois de um `db:reset`):

| Arquivo | Conteúdo | Quem mantém |
|---|---|---|
| `01-schema.sql` | Tabelas, índices e FKs | **Gerado** do `prisma/schema.prisma` (`pnpm db:schema`). Não edite à mão. |
| `02-constraints.sql` | Defaults de `id` e CHECK constraints que o Prisma não descreve | À mão |
| `03-readonly-role.sql` | Role `public_api_readonly` (senha local `readonly_local`) | À mão |
| `04-seed.sql` | Dados fictícios. Datas relativas ao dia de criação do banco | À mão |

O seed cobre de propósito os casos das regras da API: eventos `rascunho`,
`recusado` e `em_analise` (que nunca podem aparecer), um evento passado, um
com data "A definir", álbum de galeria ligado a rascunho etc. **Nunca coloque
dados reais da produção no seed**, porque o repositório é público.

### Quando mudar o banco

Vai criar ou mudar uma tabela, uma coluna ou os dados fictícios? Siga o guia de
[banco de dados](docs/BANCO_DE_DADOS.md), do seu computador até a produção. Em
resumo:

- tabelas e colunas nascem em uma migração do `eventosBackend`; aqui o
  `schema.prisma` acompanha, com `pnpm db:schema` e `pnpm db:reset`;
- a migração precisa estar em produção **antes** do merge na `develop`.

Depois de um `git pull` que mexeu em `docker/postgres/init/`, rode
`pnpm db:reset`. O volume antigo não é atualizado sozinho.

### Problemas comuns

| Sintoma | Causa provável | Como resolver |
|---|---|---|
| `db:up` termina com "O banco local não ficou pronto" | Um `.sql` do init falhou | `pnpm db:logs`, procure `ERROR` (mostra arquivo e linha), corrija e rode `pnpm db:reset` |
| `db:up` falha logo depois de um init que deu erro | Volume ficou pela metade e o init não roda de novo | `pnpm db:reset` |
| `error during connect` / `dockerDesktopLinuxEngine` | Docker Desktop fechado | Abra o Docker Desktop e espere ficar "running" |
| `port is already allocated` na 5433 | Outra coisa usando a porta | Crie um `.env` com `DB_PORT=5440` e rode `pnpm db:up`. A API usa a mesma variável |
| `port is already allocated` na 3000 | Outra coisa usando a porta, como a API fora do Docker | Feche o outro programa, ou crie um `.env` com `PORT=3001` |
| API usa outro banco ou porta sem você pedir | Um `.env` antigo na pasta do projeto | Apague o `.env`: ele não é mais necessário |
| `db:up` sobe sem erro, mas a API cai com `P1000` / `Authentication failed ... public_api_readonly` (mesmo depois de `db:reset`) | Um PostgreSQL instalado na máquina já escuta na 5433, e a API conecta nele em vez do container. No Windows é comum: o instalador usa a 5433 quando a 5432 já está ocupada | Veja o item [Porta 5433 ocupada por outro Postgres](#porta-5433-ocupada-por-outro-postgres) |
| API cai com `P1001: Can't reach database server at localhost:...`, com o container saudável | Em algumas máquinas Windows, o Prisma não alcança o container pelo nome `localhost`, só pelo IP | Apague do `.env` o `DATABASE_URL` e o `DIRECT_URL`: o padrão já usa `127.0.0.1` |
| `column "x" does not exist` na API | Banco criado antes de uma mudança de schema | `pnpm db:reset` |
| `/events/upcoming` vazio | Banco criado há muito tempo e as datas do seed já passaram | `pnpm db:reset` |
| `permission denied for table ...` | Algo tentou escrever no banco: a role é somente leitura **de propósito** | Esta API não escreve. Reveja o código |

#### Porta 5433 ocupada por outro Postgres

Quando um PostgreSQL instalado na máquina já escuta na 5433, o Docker às vezes
sobe o container sem reclamar. Mesmo assim, a porta 5433 da máquina responde pelo
Postgres instalado, onde a role `public_api_readonly` não existe. O sintoma é a
API cair com `P1000`, mesmo com o `db:reset` passando sem erro.

Para ver quem está escutando na porta:

```powershell
# Windows (PowerShell)
Get-NetTCPConnection -LocalPort 5433 -State Listen | % { Get-Process -Id $_.OwningProcess } | select Id, ProcessName
```

```bash
# Linux / macOS
lsof -iTCP:5433 -sTCP:LISTEN
```

Se aparecer `postgres`, a porta não é do container: no Windows, o processo do
Docker aparece como `com.docker.backend` ou `wslrelay`. Para resolver, suba o
container em outra porta:

1. Crie um `.env` com `DB_PORT=5440`. O `docker compose` e a API leem esse
   arquivo sozinhos. Se ele já tiver `DATABASE_URL` e `DIRECT_URL`, apague os dois.
2. `pnpm db:down && pnpm db:up`.

Se você não usa o Postgres instalado, outra saída é parar o serviço dele
(`services.msc` → `postgresql-x64-…`) e manter a 5433.

## Credenciais e arquivos `.env`

O repositório é **público**. Credenciais de produção existem só nas variáveis
de ambiente da Vercel e não são necessárias para desenvolver: o banco local do
Docker cobre isso.

### Trava de configuração

Em preview e produção, a API não usa os valores locais: ela não sobe se
`CORS_ORIGINS`, `DATABASE_URL` ou `DIRECT_URL` faltar, nem se o endereço do banco
for local. O log da Vercel mostra quais variáveis corrigir, sem mostrar os
valores. A regra fica em `src/config/env.validation.ts` e `src/config/ambiente.ts`.

Criou uma variável obrigatória? Cadastre na Vercel **antes** do merge, em Production
e em Preview, e dê a ela um valor local em `ambiente.ts`, para ninguém precisar de
`.env`.

Em Preview, use só valores de desenvolvimento, como o banco `eventos-dev`. Os previews
rodam código ainda não revisado e **nunca** podem receber uma credencial de produção.

### Proteções contra vazamento

Há três proteções automáticas:

- **`.gitignore`:** qualquer `.env*` é ignorado, exceto o `.env.example`.
- **Hook `pre-commit` + CI:** `scripts/check-secrets.mjs` recusa o commit (e
  falha o job `lint` do CI) se encontrar:
  - um arquivo `.env*` versionado (mesmo com `git add -f`);
  - uma URL de conexão do Supabase com senha de verdade em qualquer arquivo.
    Em documentação e exemplos, use um placeholder no lugar da senha (`senha`,
    `SENHA`, `password`, `[YOUR-PASSWORD]` ou `DEFINA-UMA-SENHA-FORTE`).

- **Job `gitleaks` do CI:** procura tokens, chaves de API e endereços de Postgres
  com senha em todo o histórico. Se for um valor de exemplo, inclua-o na lista de
  permitidos do `.gitleaks.toml`, no próprio PR.

Para rodar o `check-secrets` no repositório inteiro: `pnpm check:secrets`.

Se uma credencial chegou a ser commitada, **tirá-la do arquivo não basta**: ela
continua no histórico do Git. Avise quem administra o banco para **trocar a
senha** imediatamente.

### Como trocar a senha do banco

Por quem tem acesso à Vercel e ao Supabase. Produção e `eventos-dev` têm senhas
diferentes: troque só a do banco afetado. A senha antiga para de valer na hora, então a
API fica fora do ar até o redeploy terminar:

1. Na Vercel, salve os novos `DATABASE_URL` e `DIRECT_URL` em **Production**, para o
   banco de produção, ou em **Preview**, para o `eventos-dev`. Eles só entram no
   próximo deploy.
2. No SQL Editor do projeto certo do Supabase, troque a senha do usuário
   `public_api_readonly`.
3. Faça o **Redeploy** de Production ou da `develop`.
4. Abra o `/health` do ambiente que mudou.

Depois disso, o **Instant Rollback** para um deploy anterior não funciona: ele usa a
senha antiga.

## Rodando localmente antes de abrir a PR

```bash
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm lint          # com --fix, corrige o que der automaticamente
pnpm build
pnpm test:cov      # unitários + cobertura (mínimo 80% em events/tags/contributors/gallery)
pnpm test:e2e
pnpm db:schema:check   # só se mexeu no schema.prisma
```

Os testes unitários e e2e usam o Prisma totalmente mockado, então não
precisam de banco nenhum. O `pnpm test:smoke` (seção acima) é o único que
roda contra um Postgres de verdade.

## O que o CI valida

Em todo PR e push para `develop`/`main`, o workflow `CI`
(`.github/workflows/ci.yml`) roda em paralelo:

- **`same-repo`** — recusa PR vindo de fork
- **`gitleaks`** — procura credenciais em todo o histórico
- **`lint`** — ESLint sem `--fix` (falha se houver algo para corrigir) e
  busca de credenciais versionadas (`pnpm check:secrets`) e geração das
  notas de release (`pnpm check:release-notes`). O job `release` só roda
  depois do merge, e esta checagem pega antes uma atualização incompatível das
  ferramentas de release
- **`build`** — `prisma generate` + `nest build`
- **`auditoria`** — falha se uma dependência de produção tiver vulnerabilidade
  alta ou crítica (`pnpm audit --prod --audit-level high`).
- **`unit-tests`** — testes unitários com cobertura mínima obrigatória
- **`e2e-tests`** — testes end-to-end
- **`db-schema`** — confere se `docker/postgres/init/01-schema.sql` está em
  dia com o `prisma/schema.prisma`
- **`smoke-local`** — sobe o Postgres local (schema + seed), inicia a API e
  roda `pnpm test:smoke` contra ela, sem nenhuma variável de ambiente
- **`ambiente-local`** — liga tudo com `docker compose up --build` e roda o mesmo
  smoke test
- **`release`** — só em push para a `main`, depois dos
  jobs acima: gera a release (veja "Versionamento e releases")

Em PRs com destino `main`, o workflow `Origem do PR`
(`.github/workflows/origem-pr.yml`) também roda e bloqueia o merge
se o PR não vier de `develop` ou de uma branch `hotfix/*`.

Um workflow separado (`CodeQL`) roda análise estática de segurança em todo
push/PR para `main`/`develop` e semanalmente — não bloqueia PRs,
mas gera alertas na aba **Security** do repositório.

## Regras de merge

| Branch | Aprovações | Checks obrigatórios | Como entra |
|---|---|---|---|
| `develop` | **1** | `lint`, `auditoria`, `build`, `unit-tests`, `e2e-tests`, `db-schema`, `smoke-local`, `pr-title`, `Vercel` | **squash** |
| `main` | **2** | os da `develop` + `Origem do PR` | **merge commit**, nunca squash |

As conversas do review precisam estar resolvidas.

PRs de fork não são aceitos: crie a branch neste repositório. Todo o time tem
acesso de escrita, e a Vercel não gera o preview de um fork sozinha.
