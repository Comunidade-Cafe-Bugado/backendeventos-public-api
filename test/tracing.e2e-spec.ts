import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { DeepMockProxy } from 'vitest-mock-extended';
import { initTracing } from '../src/common/monitoring/tracing';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './test-app.helper';

const VERCEL_CONTEXT = Symbol.for('@vercel/request-context');

describe('Grafana (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let prisma: DeepMockProxy<PrismaService>;
  let grafana: Server;
  let grafanaStatus: number;
  let received: Array<{ url?: string; auth?: string; body: string }>;
  let tasks: Array<Promise<unknown>>;

  beforeAll(async () => {
    ({ app, server, prisma } = await createTestApp());
    prisma.tag.findMany.mockResolvedValue([]);
    // Faz o papel do Grafana. O formato é binário, mas os textos vão legíveis.
    grafana = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        received.push({
          url: req.url,
          auth: req.headers.authorization,
          body: Buffer.concat(chunks).toString('latin1'),
        });
        res.writeHead(grafanaStatus).end();
      });
    });
    await new Promise<void>((resolve) =>
      grafana.listen(0, '127.0.0.1', resolve),
    );
  });

  beforeEach(() => {
    received = [];
    tasks = [];
    grafanaStatus = 200;
    Object.assign(globalThis, {
      [VERCEL_CONTEXT]: {
        get: () => ({
          waitUntil: (task: Promise<unknown>) => tasks.push(task),
        }),
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, VERCEL_CONTEXT);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
    await new Promise((resolve) => grafana.close(resolve));
  });

  it('sem o endereço, não mede nem segura a função', async () => {
    initTracing({});

    const res = await request(server).get('/tags');

    expect(res.status).toBe(200);
    expect(tasks).toEqual([]);
  });

  describe('com o endereço', () => {
    beforeAll(() => {
      const { port } = grafana.address() as AddressInfo;
      vi.stubEnv(
        'OTEL_EXPORTER_OTLP_ENDPOINT',
        `http://127.0.0.1:${port}/otlp`,
      );
      vi.stubEnv('OTEL_EXPORTER_OTLP_HEADERS', 'Authorization=Basic%20abc');
      initTracing();
    });

    it('envia a rota e o X-Request-ID, sem dados de quem chamou', async () => {
      await request(server)
        .get('/events/slug/meu-evento?busca=segredo-na-url')
        .set('X-Request-ID', 'grafana-1')
        .set('X-Forwarded-For', '203.0.113.7')
        .set('Authorization', 'Bearer segredo-no-cabecalho')
        .set('Cookie', 'sessao=segredo-no-cookie');
      await Promise.all(tasks);

      expect(tasks).toHaveLength(1);
      expect(received).toHaveLength(1);
      const [{ url, auth, body }] = received;
      expect(url).toBe('/otlp/v1/traces');
      expect(auth).toBe('Basic abc');
      for (const text of [
        'backendeventos-public-api',
        'grafana-1',
        'GET /events/slug/:slugOrId',
        '/events/slug/meu-evento',
      ]) {
        expect(body).toContain(text);
      }
      expect(body).not.toMatch(/segredo|203\.0\.113\.7/);
    });

    it('com o token recusado, responde igual e avisa no log', async () => {
      grafanaStatus = 401;
      const warn = vi
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);

      const res = await request(server).get('/tags');
      await Promise.all(tasks);

      expect(res.status).toBe(200);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Falha no envio ao Grafana'),
      );
      expect(warn.mock.calls.flat().join()).not.toContain('Basic');
    });
  });
});
