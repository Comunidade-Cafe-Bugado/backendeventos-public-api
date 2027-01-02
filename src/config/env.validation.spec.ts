import { validate } from './env.validation';

const VALID_BASE = {
  CORS_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://user:pass@pooler.example.com:6543/postgres',
  DIRECT_URL: 'postgresql://user:pass@db.example.com:5432/postgres',
};

describe('validate (env.validation)', () => {
  it('aceita configuração válida e faz coerção de PORT para número', () => {
    const result = validate({ ...VALID_BASE, PORT: '4000' });

    expect(result.PORT).toBe(4000);
    expect(result.CORS_ORIGINS).toBe(VALID_BASE.CORS_ORIGINS);
    expect(result.DATABASE_URL).toBe(VALID_BASE.DATABASE_URL);
    expect(result.DIRECT_URL).toBe(VALID_BASE.DIRECT_URL);
  });

  it('aceita configuração sem PORT (opcional)', () => {
    const result = validate({ ...VALID_BASE });

    expect(result.PORT).toBeUndefined();
  });

  it.each(['CORS_ORIGINS', 'DATABASE_URL', 'DIRECT_URL'] as const)(
    'lança erro quando %s está ausente em produção',
    (missingKey) => {
      const rest: Record<string, string> = { VERCEL_ENV: 'production' };
      for (const [key, value] of Object.entries(VALID_BASE)) {
        if (key !== missingKey) {
          rest[key] = value;
        }
      }
      expect(() => validate(rest)).toThrow(/Variáveis de ambiente inválidas/);
    },
  );

  it('usa o ambiente local quando não há nenhuma variável', () => {
    const result = validate({});

    expect(result.DATABASE_URL).toContain('@127.0.0.1:5433/');
    expect(result.DIRECT_URL).toBe(result.DATABASE_URL);
    expect(result.CORS_ORIGINS).toContain('http://localhost:3000');
  });

  it('mantém o valor informado no lugar do padrão local', () => {
    const result = validate({ DATABASE_URL: VALID_BASE.DATABASE_URL });

    expect(result.DATABASE_URL).toBe(VALID_BASE.DATABASE_URL);
  });

  it.each(['DATABASE_URL', 'DIRECT_URL'] as const)(
    'recusa %s local em produção, sem mostrar o valor',
    (name) => {
      const run = () =>
        validate({
          ...VALID_BASE,
          VERCEL_ENV: 'production',
          [name]: 'postgresql://user:segredo@127.0.0.1:5433/postgres',
        });

      expect(run).toThrow(name);
      expect(run).not.toThrow(/segredo/);
    },
  );

  it('aceita a configuração completa em produção', () => {
    expect(() =>
      validate({ ...VALID_BASE, VERCEL_ENV: 'production' }),
    ).not.toThrow();
  });

  it('lança erro quando PORT não é um inteiro', () => {
    expect(() => validate({ ...VALID_BASE, PORT: 'abc' })).toThrow();
  });

  it('aceita configuração sem SWAGGER_USER/SWAGGER_PASSWORD (opcionais)', () => {
    const result = validate({ ...VALID_BASE });

    expect(result.SWAGGER_USER).toBeUndefined();
    expect(result.SWAGGER_PASSWORD).toBeUndefined();
  });

  it('aceita SWAGGER_USER e SWAGGER_PASSWORD quando informadas', () => {
    const result = validate({
      ...VALID_BASE,
      SWAGGER_USER: 'admin',
      SWAGGER_PASSWORD: 'segredo',
    });

    expect(result.SWAGGER_USER).toBe('admin');
    expect(result.SWAGGER_PASSWORD).toBe('segredo');
  });

  it('lança erro quando SWAGGER_USER está vazia', () => {
    expect(() => validate({ ...VALID_BASE, SWAGGER_USER: '' })).toThrow(
      /Variáveis de ambiente inválidas/,
    );
  });
});
