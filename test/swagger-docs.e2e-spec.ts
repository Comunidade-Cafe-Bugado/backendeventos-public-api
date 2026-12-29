import type { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './test-app.helper';

interface ApiResponse {
  content?: Record<string, { schema?: unknown }>;
}

interface Operation {
  summary?: string;
  parameters?: Array<{ name: string; in: string; description?: string }>;
  responses: Record<string, ApiResponse>;
}

interface OpenApiDocument {
  paths: Record<string, Record<string, Operation>>;
  servers: Array<{ url: string }>;
  components: {
    schemas: Record<string, { properties: Record<string, unknown> }>;
  };
}

// O #153 altera esta rota. Quando ele entrar, complete a documentação dela e
// tire-a daqui.
const PENDING = ['GET /events/{id}/recommended'];

const schemaOf = (response?: ApiResponse) =>
  response?.content?.['application/json']?.schema;

describe('Documentação do Swagger (/docs-json)', () => {
  let app: INestApplication;
  let server: Server;
  let document: OpenApiDocument;
  let operations: Array<{ route: string; operation: Operation }>;

  beforeAll(async () => {
    ({ app, server } = await createTestApp());
    const response = await request(server).get('/docs-json');
    document = response.body as OpenApiDocument;
    operations = Object.entries(document.paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, operation]) => ({
        route: `${method.toUpperCase()} ${path}`,
        operation,
      })),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const incomplete = (isComplete: (operation: Operation) => boolean) =>
    operations
      .filter(({ route }) => !PENDING.includes(route))
      .filter(({ operation }) => !isComplete(operation))
      .map(({ route }) => route);

  it('encontra as rotas da API', () => {
    expect(operations.length).toBeGreaterThan(PENDING.length);
  });

  it('toda rota tem título', () => {
    expect(incomplete((operation) => !!operation.summary)).toEqual([]);
  });

  it('toda rota documenta o formato da resposta 200', () => {
    expect(
      incomplete((operation) => !!schemaOf(operation.responses['200'])),
    ).toEqual([]);
  });

  it('toda rota documenta o 429', () => {
    expect(incomplete((operation) => !!operation.responses['429'])).toEqual([]);
  });

  it('todo erro documentado usa o ErrorResponseDto', () => {
    expect(
      incomplete((operation) =>
        Object.entries(operation.responses)
          .filter(([status]) => Number(status) >= 400)
          .every(
            ([, response]) =>
              (schemaOf(response) as { $ref?: string } | undefined)?.$ref ===
              '#/components/schemas/ErrorResponseDto',
          ),
      ),
    ).toEqual([]);
  });

  it('todo parâmetro tem descrição', () => {
    expect(
      incomplete((operation) =>
        (operation.parameters ?? []).every(({ description }) => !!description),
      ),
    ).toEqual([]);
  });

  it('o corpo real de um erro tem as chaves do ErrorResponseDto', async () => {
    const error = await request(server).get('/events/published?limit=abc');

    expect(error.status).toBe(400);
    expect(Object.keys(error.body as object).sort()).toEqual(
      Object.keys(
        document.components.schemas.ErrorResponseDto.properties,
      ).sort(),
    );
  });

  it('o primeiro servidor é o ambiente atual, não a produção', () => {
    expect(document.servers[0].url).toBe('/');
  });
});
