# API Pública de Eventos

[![CI](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

API somente leitura que fornece os dados do [site de eventos](https://github.com/Comunidade-Cafe-Bugado/eventos) da Comunidade Café Bugado. O cadastro e a aprovação dos eventos ficam em outra API, a [eventosBackend](https://github.com/Comunidade-Cafe-Bugado/eventosBackend).

**Documentação interativa: [v3.api.eventoscafebugado.cafebugado.com.br/docs](https://v3.api.eventoscafebugado.cafebugado.com.br/docs)**

## Funcionalidades

- Eventos publicados, próximos, em destaque e recomendados
- Busca de um evento por slug ou id, com as tags
- Tags, contribuidores e galeria de fotos
- Cache HTTP e limite de requisições por IP
- Acesso ao banco com uma role que só permite leitura

## Como usar

A API é aberta e não pede chave. Por exemplo, para ver os 5 próximos eventos:

```bash
curl "https://v3.api.eventoscafebugado.cafebugado.com.br/events/upcoming?limit=5"
```

| Rota | O que devolve |
|---|---|
| `/events/upcoming` | Próximos eventos |
| `/events/published` | Todos os publicados, com filtro por cidade e modalidade |
| `/events/slug/{slug}/detail` | Um evento com as tags |
| `/tags` | Tags |
| `/gallery/albums/public` | Álbuns de fotos |

O limite é de 60 requisições por minuto por IP. As outras rotas, os parâmetros e os campos estão no [`/docs`](https://v3.api.eventoscafebugado.cafebugado.com.br/docs).

## Tecnologias

Node.js, NestJS, TypeScript, Prisma, PostgreSQL (Supabase), Vitest e Docker.

## Como rodar

Você só precisa do [Docker](https://www.docker.com/products/docker-desktop/). O banco já vem com dados fictícios, sem credenciais, sem `.env` e sem contato com a produção.

```bash
git clone https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api.git
cd backendeventos-public-api
docker compose up --build
```

A primeira vez demora alguns minutos, por causa dos downloads. Quando terminar, abra http://localhost:3000/docs. Mudanças na pasta `src` são recarregadas sozinhas.

Para rodar a API fora do Docker, com o [Node.js](https://nodejs.org/) 22 e o [pnpm](https://pnpm.io/pt/installation), ligue só o banco:

```bash
pnpm install
pnpm db:up
pnpm start:dev
```

Os testes e o commit também pedem o Node.js e o `pnpm install`.

## Comandos

| Comando | O que faz |
|---|---|
| `docker compose up --build` | Inicia o banco e a API |
| `docker compose down` | Desliga e guarda os dados |
| `docker compose down -v` | Desliga e apaga os dados locais, para recomeçar do zero |
| `pnpm start:dev` | Inicia a API em modo de desenvolvimento |
| `pnpm build` | Gera a versão de produção |
| `pnpm db:up` | Sobe o banco local |
| `pnpm db:reset` | Recria o banco local do zero |
| `pnpm test` | Roda os testes unitários |
| `pnpm test:e2e` | Roda os testes de ponta a ponta |
| `pnpm test:smoke` | Testa a API em execução com o banco local |
| `pnpm lint` | Verifica o código e corrige o que for possível |

## Documentação

A [wiki](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/wiki) tem a arquitetura, a lista de rotas, o modelo de dados, a segurança, os testes e a publicação.

Vai criar ou mudar algo no banco? Siga o guia de [banco de dados](docs/BANCO_DE_DADOS.md), do seu computador até a produção.

Precisa investigar um erro? O guia de [observabilidade](docs/OBSERVABILIDADE.md) explica os logs e o `X-Request-ID`.

## Contribuição

Para participar, chame um dos [líderes do projeto](https://github.com/Comunidade-Cafe-Bugado/.github/blob/main/CONTRIBUTING.md#líderes). Depois, crie sua branch a partir da `develop` e abra o pull request para ela. O passo a passo está no [guia deste projeto](CONTRIBUTING.md).

Encontrou um problema? Quem é do time pode abrir uma [issue](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/issues). Para falhas de segurança, use o [relato privado](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/security/advisories/new).

## Autores

- Dario Reis ([@darioreisjr](https://github.com/darioreisjr), [@darioreispro](https://github.com/darioreispro))
- Gabrielly Nascimento ([@gabriellyfn](https://github.com/gabriellyfn))
- Mateus Madeira ([@mafemad](https://github.com/mafemad))
- Alessandra Batista ([@AlessandraBatistaJ](https://github.com/AlessandraBatistaJ))
- Arthur Oliveira ([@Arthur0li](https://github.com/Arthur0li))
- Caroline Freitas Alegre ([@carolinefreitasalegre](https://github.com/carolinefreitasalegre))
- Café Bugado ([@cafebugado](https://github.com/cafebugado))

Veja também [todas as pessoas que contribuíram](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/graphs/contributors).

## Licença

Distribuído sob a licença [MIT](LICENSE). Feito pela [Comunidade Café Bugado](https://cafebugado.com.br).
