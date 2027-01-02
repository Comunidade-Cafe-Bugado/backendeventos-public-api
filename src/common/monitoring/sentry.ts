import * as Sentry from '@sentry/node';
import { maskCredentials } from '../logging/app-logger';
import { requestContext } from '../logging/request-context';

const FLUSH_TIMEOUT_MS = 2000;
const VERCEL_CONTEXT = Symbol.for('@vercel/request-context');

interface VercelGlobal {
  [VERCEL_CONTEXT]?: {
    get?: () => { waitUntil?: (task: Promise<unknown>) => void } | undefined;
  };
}

/**
 * Liga o envio de erros ao Sentry. Sem SENTRY_DSN, nada é enviado.
 *
 * O Sentry coleta quase tudo por padrão (IP, cabeçalhos, corpo, query string).
 * Aqui é o contrário: nada é coletado, e só vai o que captureServerError envia.
 */
export function initSentry(env: NodeJS.ProcessEnv = process.env): void {
  if (!env.SENTRY_DSN) {
    return;
  }

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.VERCEL_ENV || env.NODE_ENV || 'development',
    release: env.VERCEL_GIT_COMMIT_SHA || undefined,
    // Só a causa do erro. As integrações padrão interceptam requisições e o console.
    defaultIntegrations: false,
    integrations: [Sentry.linkedErrorsIntegration()],
    enableRuntimeChannelInjection: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    },
    beforeSend(event) {
      delete event.server_name;
      for (const exception of event.exception?.values ?? []) {
        exception.value = exception.value && maskCredentials(exception.value);
      }
      return event;
    },
  });
}

/** Envia um erro 5xx com o X-Request-ID, para achar a requisição nos logs. */
export function captureServerError(exception: unknown, status: number): void {
  if (!Sentry.isInitialized()) {
    return;
  }

  Sentry.captureException(exception, {
    tags: { ...requestContext.getStore(), status_code: status },
  });

  // A Vercel congela a função depois da resposta. Sem isso, o erro não chega.
  (globalThis as VercelGlobal)[VERCEL_CONTEXT]?.get?.()?.waitUntil?.(
    Sentry.flush(FLUSH_TIMEOUT_MS),
  );
}

/** Envia a falha que impediu a API de iniciar, como o banco fora do ar. */
export async function captureStartupError(exception: unknown): Promise<void> {
  if (!Sentry.isInitialized()) {
    return;
  }

  Sentry.captureException(exception, {
    level: 'fatal',
    tags: { startup: true },
  });
  await Sentry.flush(FLUSH_TIMEOUT_MS);
}
