import { ConsoleLogger } from '@nestjs/common';
import type { LogLevel } from '@nestjs/common';
import { isHosted } from '../../config/ambiente';
import { requestContext } from './request-context';

export const SERVICE_NAME = 'backendeventos-public-api';

/** Evento emitido pelo requestIdMiddleware ao fim de cada requisição. */
export interface HttpRequestLog {
  event: 'http.request.completed';
  status_code: number;
  duration_ms: number;
  aborted?: true;
}

type JsonOptions = Parameters<ConsoleLogger['printAsJson']>[1];

const LEVELS: Partial<Record<LogLevel, string>> = {
  log: 'INFO',
  warn: 'WARNING',
  fatal: 'CRITICAL',
};

const isFields = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Uma connection string em uma mensagem de erro não pode levar a senha ao log. */
export const maskCredentials = (text: string): string =>
  text.replace(/:\/\/[^\s/]+@/g, '://***@');

/**
 * Em preview e produção, uma linha de JSON por log, com os mesmos campos do
 * eventosBackend. No computador, o texto colorido padrão do Nest.
 */
export class AppLogger extends ConsoleLogger {
  private readonly environment: string;

  constructor(env: NodeJS.ProcessEnv = process.env) {
    super({ json: isHosted(env) });
    this.environment = env.VERCEL_ENV || env.NODE_ENV || 'development';
  }

  protected override printAsJson(message: unknown, options: JsonOptions): void {
    const stack = options.errorStack ?? options.error?.stack;
    const entry = {
      ...(isFields(message) ? message : { event: String(message) }),
      ...requestContext.getStore(),
      ...(stack ? { exception: stack } : {}),
      logger: options.context,
      level: LEVELS[options.logLevel] ?? options.logLevel.toUpperCase(),
      timestamp: new Date().toISOString(),
      service: SERVICE_NAME,
      environment: this.environment,
    };

    process[options.writeStreamType ?? 'stdout'].write(
      `${maskCredentials(JSON.stringify(entry))}\n`,
    );
  }

  protected override stringifyMessage(
    message: unknown,
    logLevel: LogLevel,
  ): string {
    const context = requestContext.getStore();
    if (isFields(message) && message.event === 'http.request.completed') {
      const { status_code, duration_ms } = message as unknown as HttpRequestLog;
      return `${context?.method} ${context?.path} ${status_code} +${duration_ms}ms [${context?.request_id}]`;
    }
    return super.stringifyMessage(message, logLevel);
  }
}
