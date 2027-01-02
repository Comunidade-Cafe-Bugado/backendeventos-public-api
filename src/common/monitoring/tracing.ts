import { Logger } from '@nestjs/common';
import {
  context,
  diag,
  DiagLogLevel,
  SpanKind,
  SpanStatusCode,
  trace,
} from '@opentelemetry/api';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  BatchSpanProcessor,
  NodeTracerProvider,
} from '@opentelemetry/sdk-trace-node';
import { PrismaInstrumentation } from '@prisma/instrumentation';
import type { NextFunction, Request, Response } from 'express';
import { SERVICE_NAME } from '../logging/app-logger';
import { requestContext } from '../logging/request-context';
import { waitUntil } from './vercel';

const EXPORT_TIMEOUT_MS = 3000;

const logger = new Logger('Grafana');

let provider: NodeTracerProvider | undefined;

const report = (reason: unknown): void => {
  const message = reason instanceof Error ? reason.message : String(reason);
  logger.warn(`Falha no envio ao Grafana: ${message}`);
};

/**
 * Liga o envio dos tempos ao Grafana. Sem OTEL_EXPORTER_OTLP_ENDPOINT, nada é
 * enviado. O exportador lê sozinho o endereço e o OTEL_EXPORTER_OTLP_HEADERS.
 */
export function initTracing(env: NodeJS.ProcessEnv = process.env): void {
  if (!env.OTEL_EXPORTER_OTLP_ENDPOINT || provider) {
    return;
  }

  diag.setLogger(
    {
      error: report,
      warn: report,
      info: () => undefined,
      debug: () => undefined,
      verbose: () => undefined,
    },
    DiagLogLevel.WARN,
  );

  try {
    const created = new NodeTracerProvider({
      resource: resourceFromAttributes({
        'service.name': SERVICE_NAME,
        'service.version': env.VERCEL_GIT_COMMIT_SHA || 'dev',
        'deployment.environment.name':
          env.VERCEL_ENV || env.NODE_ENV || 'development',
      }),
      spanProcessors: [
        new BatchSpanProcessor(
          new OTLPTraceExporter({ timeoutMillis: EXPORT_TIMEOUT_MS }),
        ),
      ],
    });
    created.register();

    // Mede cada consulta. O SQL vai sem os valores, só com $1, $2...
    const prisma = new PrismaInstrumentation();
    prisma.setTracerProvider(created);
    prisma.enable();
    provider = created;
  } catch (error) {
    // Medir é secundário: a API precisa subir mesmo assim.
    logger.error('Envio ao Grafana desligado', error);
  }
}

/** Mede a requisição inteira. Vem depois do requestIdMiddleware, que dá o código. */
export function tracingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const active = provider;
  if (!active) {
    next();
    return;
  }

  const request = requestContext.getStore();
  const span = active.getTracer(SERVICE_NAME).startSpan(req.method, {
    kind: SpanKind.SERVER,
    attributes: {
      'http.request.method': req.method,
      'url.path': request?.path,
      request_id: request?.request_id,
    },
  });

  // `close` vem depois da resposta e também quando o cliente desiste.
  const sent = new Promise<void>((resolve) => {
    res.once('close', () => {
      const route = (req.route as { path?: string } | undefined)?.path;
      if (route) {
        span.updateName(`${req.method} ${route}`);
        span.setAttribute('http.route', route);
      }
      span.setAttribute('http.response.status_code', res.statusCode);
      if (res.statusCode >= 500) {
        span.setStatus({ code: SpanStatusCode.ERROR });
      }
      span.end();
      // Sem o aviso, um token errado faria os dados sumirem em silêncio.
      active.forceFlush().catch(report).finally(resolve);
    });
  });
  waitUntil(sent);

  context.with(trace.setSpan(context.active(), span), next);
}
