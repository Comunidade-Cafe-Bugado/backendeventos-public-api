import { AppLogger } from './app-logger';
import { requestContext } from './request-context';

const context = { request_id: 'demo-1', method: 'GET', path: '/tags' };
const completed = {
  event: 'http.request.completed',
  status_code: 200,
  duration_ms: 12.3,
};

function capture(env: NodeJS.ProcessEnv, write: (logger: AppLogger) => void) {
  const lines: string[] = [];
  const record = (chunk: unknown) => {
    lines.push(String(chunk));
    return true;
  };
  const out = vi.spyOn(process.stdout, 'write').mockImplementation(record);
  const err = vi.spyOn(process.stderr, 'write').mockImplementation(record);
  try {
    write(new AppLogger(env));
  } finally {
    out.mockRestore();
    err.mockRestore();
  }
  return lines.join('');
}

const json = (write: (logger: AppLogger) => void) =>
  JSON.parse(capture({ VERCEL_ENV: 'production' }, write)) as Record<
    string,
    unknown
  >;

describe('AppLogger', () => {
  it('em produção, escreve uma linha de JSON com os dados da requisição', () => {
    const entry = json((logger) =>
      requestContext.run(context, () => logger.log(completed, 'HTTP')),
    );

    expect(entry).toEqual({
      ...completed,
      ...context,
      logger: 'HTTP',
      level: 'INFO',
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/) as string,
      service: 'backendeventos-public-api',
      environment: 'production',
    });
  });

  it('inclui o erro em uma linha só, com a pilha de chamadas', () => {
    const fromStack = json((logger) =>
      logger.error('Falhou', new Error('x').stack, 'Teste'),
    );
    const fromError = json((logger) =>
      logger.error('Falhou', new Error('x'), 'Teste'),
    );

    for (const entry of [fromStack, fromError]) {
      expect(entry).toMatchObject({
        event: 'Falhou',
        level: 'ERROR',
        logger: 'Teste',
      });
      expect(entry.exception).toContain('Error: x');
    }
  });

  it('fora de uma requisição, não inventa código', () => {
    expect(json((logger) => logger.warn('Início', 'App'))).not.toHaveProperty(
      'request_id',
    );
  });

  it('esconde o usuário e a senha de uma connection string', () => {
    const scheme = 'postgresql:/';
    const output = capture({ VERCEL_ENV: 'preview' }, (logger) =>
      logger.error(`Sem acesso a ${scheme}/pessoa:exemplo@banco:6543/postgres`),
    );

    expect(output).not.toContain('exemplo');
    expect(output).toContain('***@banco:6543');
  });

  it('no computador, escreve texto legível', () => {
    const output = capture({}, (logger) =>
      requestContext.run(context, () => logger.log(completed, 'HTTP')),
    );

    expect(output).toContain('GET /tags 200 +12.3ms [demo-1]');
    expect(output).not.toContain('"event"');
  });
});
