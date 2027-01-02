import type { Server } from 'node:http';
import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { DeepMockProxy } from 'vitest-mock-extended';
import { requestContext } from '../src/common/logging/request-context';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './test-app.helper';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe('X-Request-ID (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let prisma: DeepMockProxy<PrismaService>;

  beforeAll(async () => {
    ({ app, server, prisma } = await createTestApp());
    prisma.tag.findMany.mockResolvedValue([]);
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gera um código novo para cada requisição', async () => {
    const first = await request(server).get('/tags');
    const second = await request(server).get('/tags');

    expect(first.headers['x-request-id']).toMatch(UUID);
    expect(second.headers['x-request-id']).toMatch(UUID);
    expect(first.headers['x-request-id']).not.toBe(
      second.headers['x-request-id'],
    );
  });

  it('reaproveita o código válido enviado pelo cliente', async () => {
    const res = await request(server)
      .get('/tags')
      .set('X-Request-ID', 'demo.1');

    expect(res.headers['x-request-id']).toBe('demo.1');
  });

  it.each(['com espaco', '{"a":1}', 'a'.repeat(129)])(
    'troca o código inválido: %s',
    async (invalid) => {
      const res = await request(server)
        .get('/tags')
        .set('X-Request-ID', invalid);

      expect(res.headers['x-request-id']).toMatch(UUID);
    },
  );

  it.each([
    ['400', '/events/published?limit=abc', 400],
    ['404 de rota inexistente', '/nao-existe', 404],
  ])('identifica também o erro %s', async (_, path, status) => {
    const res = await request(server).get(path);

    expect(res.status).toBe(status);
    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('deixa o navegador ler o cabeçalho', async () => {
    const res = await request(server)
      .get('/tags')
      .set('Origin', 'http://localhost:3000');

    expect(res.headers['access-control-expose-headers']).toBe('X-Request-ID');
  });

  it('identifica o preflight do CORS', async () => {
    const res = await request(server)
      .options('/tags')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('usa o mesmo código no log do erro 500 e no da requisição', async () => {
    const seen: Array<{ message: unknown; id?: string }> = [];
    const record = (message: unknown) => {
      seen.push({ message, id: requestContext.getStore()?.request_id });
    };
    vi.spyOn(Logger.prototype, 'error').mockImplementation(record);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(record);
    prisma.tag.findMany.mockRejectedValueOnce(new Error('banco fora do ar'));

    const res = await request(server)
      .get('/tags?segredo=1')
      .set('X-Request-ID', 'erro-1');

    expect(res.status).toBe(500);
    expect(res.headers['x-request-id']).toBe('erro-1');
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen).toEqual([
      { message: 'Erro 500 em GET /tags', id: 'erro-1' },
      {
        message: {
          event: 'http.request.completed',
          status_code: 500,
          duration_ms: expect.any(Number) as number,
        },
        id: 'erro-1',
      },
    ]);
  });

  it('não mistura requisições simultâneas', async () => {
    const ids = Array.from({ length: 20 }, (_, i) => `simultanea-${i}`);
    const seen: Array<string | undefined> = [];
    prisma.tag.findMany.mockImplementation((() => {
      const before = requestContext.getStore()?.request_id;
      return new Promise((resolve) =>
        setTimeout(() => {
          expect(requestContext.getStore()?.request_id).toBe(before);
          seen.push(before);
          resolve([]);
        }, Math.random() * 20),
      );
    }) as never);

    const responses = await Promise.all(
      ids.map((id) => request(server).get('/tags').set('X-Request-ID', id)),
    );

    expect(responses.map((res) => res.headers['x-request-id'])).toEqual(ids);
    expect(seen.sort()).toEqual([...ids].sort());
  });
});
