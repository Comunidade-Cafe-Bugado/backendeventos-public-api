# Observabilidade

Como descobrir o que aconteceu em uma requisição.

## `X-Request-ID`

Toda resposta traz o cabeçalho `X-Request-ID`, inclusive as de erro. O mesmo código aparece em todos os logs daquela requisição.

- Se quem chama envia um `X-Request-ID` com até 128 letras, números, `.`, `_` ou `-`, ele é reaproveitado. Fora disso, a API gera um novo.
- O site consegue ler o cabeçalho, porque ele está liberado no CORS.

**Para investigar um erro:** copie o `X-Request-ID` da resposta e busque por ele nos logs da Vercel, no projeto desta API.

**Respostas em cache:** a CDN da Vercel guarda as listagens por alguns minutos. Nesse caso, o código é o da requisição que gerou a resposta, e a visita seguinte não aparece nos logs, porque não chega à API. O cabeçalho `X-Vercel-Cache` com `HIT` ou `STALE` mostra que a resposta veio do cache. Erros não são guardados.

## Logs

Em preview e produção, cada log é uma linha de JSON. No computador, é texto legível.

| Quando | Campos |
|---|---|
| Sempre | `timestamp`, `level`, `event`, `logger`, `service`, `environment` |
| Dentro de uma requisição | `request_id`, `method`, `path` |
| No fim de cada requisição | `status_code`, `duration_ms` e, se o cliente desistiu antes da resposta, `aborted` |
| Se houver erro | `exception`, com a pilha de chamadas |

Toda requisição gera uma linha `http.request.completed`, com qualquer status:

```json
{"event":"http.request.completed","status_code":200,"duration_ms":12.3,"request_id":"demo-1","method":"GET","path":"/tags","logger":"HTTP","level":"INFO","timestamp":"2027-01-02T12:00:00.000Z","service":"backendeventos-public-api","environment":"production"}
```

Os nomes dos campos são os mesmos do [eventosBackend](https://github.com/Comunidade-Cafe-Bugado/eventosBackend/blob/develop/docs/OBSERVABILIDADE.md), para a mesma busca servir nos dois projetos.

### Escrever um log novo

Use o `Logger` do Nest. Os dados da requisição entram sozinhos:

```ts
private readonly logger = new Logger(EventsService.name);

this.logger.error('Falha ao buscar as tags', error.stack);
```

Não registre dados pessoais nem a query string. Usuário e senha de uma connection string são escondidos, mas essa é só uma proteção extra.

## Erros no Sentry

Todo erro 5xx é enviado ao [Sentry](https://sentry.io), com a causa e a pilha de chamadas. Os erros 4xx não vão, porque são de quem chamou a API.

- **Para ligar:** defina `SENTRY_DSN` na Vercel, em Preview e Production, e faça o redeploy. Sem ela, nada é enviado e a API funciona igual.
- **Ambiente:** cada erro chega marcado como `preview` ou `production`, com o commit que estava no ar.
- **Do Sentry para os logs:** copie a tag `request_id` do erro e busque por ela nos logs da Vercel.
- **Privacidade:** não são enviados IP, cabeçalhos, cookies, corpo nem query string. Só vão o erro e as tags `request_id`, `method`, `path` e `status_code`.

Se a API não conseguir iniciar, por exemplo com o banco fora do ar, o erro também é enviado, com a tag `startup`. Nesse caso não há `request_id`. Erros que o código trata e só registra no log não são enviados.

## `/health`

Responde 200 quando a API e o banco estão no ar e 503 quando o banco não responde. Não tem limite de requisições, para não barrar os monitores.

## Onde fica o código

| Arquivo | O que faz |
|---|---|
| `src/common/middleware/request-id.middleware.ts` | Define o código e registra o fim da requisição |
| `src/common/logging/request-context.ts` | Guarda os dados da requisição em andamento |
| `src/common/logging/app-logger.ts` | Formata os logs |
| `src/common/monitoring/sentry.ts` | Envia os erros 5xx ao Sentry |
