import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { HttpRequestLog } from '../logging/app-logger';
import { requestContext } from '../logging/request-context';

export const REQUEST_ID_HEADER = 'X-Request-ID';

// Mesma regra do eventosBackend. Limitar os caracteres impede que o valor
// enviado por um cliente injete conteúdo nos logs.
const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

const logger = new Logger('HTTP');

/**
 * Identifica a requisição: o mesmo código vai no cabeçalho da resposta e em
 * todos os logs dela. Precisa ser o primeiro middleware, para valer também no
 * preflight do CORS, no 401 do /docs, no 404 e no 429.
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const received = req.get(REQUEST_ID_HEADER);
  const requestId =
    received && VALID_REQUEST_ID.test(received) ? received : randomUUID();
  const context = {
    request_id: requestId,
    method: req.method,
    path: req.originalUrl.split('?', 1)[0],
  };
  const start = performance.now();

  res.setHeader(REQUEST_ID_HEADER, requestId);

  // `finish` é a resposta enviada; `close` sem `finish`, o cliente que desistiu.
  let logged = false;
  const logCompletion = () => {
    if (logged) {
      return;
    }
    logged = true;
    const entry: HttpRequestLog = {
      event: 'http.request.completed',
      status_code: res.statusCode,
      duration_ms: Math.round((performance.now() - start) * 10) / 10,
      ...(res.writableFinished ? {} : { aborted: true as const }),
    };
    requestContext.run(context, () => logger.log(entry));
  };
  res.once('finish', logCompletion);
  res.once('close', logCompletion);

  requestContext.run(context, next);
}
