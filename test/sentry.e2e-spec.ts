import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { INestApplication, Logger } from '@nestjs/common';
import * as Sentry from '@sentry/node';
import request from 'supertest';
import { DeepMockProxy } from 'vitest-mock-extended';
import {
  captureStartupError,
  initSentry,
} from '../src/common/monitoring/sentry';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './test-app.helper';

const VERCEL_CONTEXT = Symbol.for('@vercel/request-context');

interface SentryEvent {
  environment: string;
  release: string;
  tags: Record<string, unknown>;
  exception: { values: Array<{ type: string; value: string }> };
}

describe('Sentry (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let prisma: DeepMockProxy<PrismaService>;
  let sentry: Server;
  let received: string[];

  // O envelope tem uma linha de JSON por parte; a última é o erro.
  const events = (): SentryEvent[] =>
    received.map(
      (body) => JSON.parse(body.trim().split('\n').at(-1)!) as SentryEvent,
    );

  beforeAll(async () => {
    ({ app, server, prisma } = await createTestApp());
    // Faz o papel do Sentry, para conferir o que realmente sai da API.
    sentry = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        received.push(body);
        res.end('{}');
      });
    });
    await new Promise<void>((resolve) =>
      sentry.listen(0, '127.0.0.1', resolve),
    );
  });

  beforeEach(() => {
    received = [];
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, VERCEL_CONTEXT);
  });

  afterAll(async () => {
    await Sentry.close();
    await app.close();
    await new Promise((resolve) => sentry.close(resolve));
  });

  it.each([undefined, ''])('sem SENTRY_DSN (%j), fica desligado', (dsn) => {
    initSentry({ SENTRY_DSN: dsn });

    expect(Sentry.isInitialized()).toBe(false);
  });

  describe('com SENTRY_DSN', () => {
    beforeAll(() => {
      const { port } = sentry.address() as AddressInfo;
      initSentry({
        SENTRY_DSN: `http://chave@127.0.0.1:${port}/1`,
        VERCEL_ENV: 'preview',
        VERCEL_GIT_COMMIT_SHA: 'abc123',
      });
    });

    it('envia o erro 500 com o X-Request-ID e sem dados de quem chamou', async () => {
      prisma.tag.findMany.mockRejectedValueOnce(
        new Error('falha em postgresql://usuario:segredo@banco/postgres'),
      );

      const res = await request(server)
        .get('/tags?busca=segredo-na-url')
        .set('X-Request-ID', 'sentry-1')
        .set('X-Forwarded-For', '203.0.113.7')
        .set('Authorization', 'Bearer segredo-no-cabecalho')
        .set('Cookie', 'sessao=segredo-no-cookie');
      await Sentry.flush(2000);

      expect(res.status).toBe(500);
      const [event] = events();
      expect(events()).toHaveLength(1);
      expect(event).toMatchObject({
        environment: 'preview',
        release: 'abc123',
        tags: {
          request_id: 'sentry-1',
          method: 'GET',
          path: '/tags',
          status_code: 500,
        },
      });
      expect(event.exception.values[0].value).toBe(
        'falha em postgresql://***@banco/postgres',
      );
      expect(received[0]).not.toMatch(/segredo|203\.0\.113\.7/);
      expect(event).not.toHaveProperty('request');
      expect(event).not.toHaveProperty('server_name');
    });

    it('envia também a causa do 503 do /health', async () => {
      prisma.$queryRaw.mockRejectedValueOnce(new Error('banco fora do ar'));

      const res = await request(server).get('/health');
      await Sentry.flush(2000);

      expect(res.status).toBe(503);
      expect(events()[0].exception.values.map(({ value }) => value)).toEqual([
        'banco fora do ar',
        'Banco de dados inacessível',
      ]);
    });

    it.each([
      ['/events/published?limit=abc', 400],
      ['/nao-existe', 404],
    ])('não envia o erro de quem chamou: %s', async (path, status) => {
      const res = await request(server).get(path);
      await Sentry.flush(2000);

      expect(res.status).toBe(status);
      expect(received).toEqual([]);
    });

    it('envia a falha que impediu a API de iniciar', async () => {
      await captureStartupError(new Error('banco fora do ar'));

      expect(events()).toMatchObject([
        { level: 'fatal', tags: { startup: true } },
      ]);
    });

    it('na Vercel, segura a função até o erro ser enviado', async () => {
      const tasks: Array<Promise<unknown>> = [];
      Object.assign(globalThis, {
        [VERCEL_CONTEXT]: {
          get: () => ({
            waitUntil: (task: Promise<unknown>) => tasks.push(task),
          }),
        },
      });
      prisma.tag.findMany.mockRejectedValueOnce(new Error('falha'));

      await request(server).get('/tags');
      await Promise.all(tasks);

      expect(tasks).toHaveLength(1);
      expect(received).toHaveLength(1);
    });
  });
});
