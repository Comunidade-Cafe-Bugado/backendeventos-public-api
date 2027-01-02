import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  request_id: string;
  method: string;
  /** Sem a query string. */
  path: string;
}

/** Dados da requisição em andamento, lidos pelo AppLogger em cada log. */
export const requestContext = new AsyncLocalStorage<RequestContext>();
