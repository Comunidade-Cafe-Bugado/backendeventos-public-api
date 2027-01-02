import { isHosted, isLocalUrl, localDefaults } from './ambiente';

describe('isHosted', () => {
  it.each([
    [{}, false],
    [{ NODE_ENV: 'test' }, false],
    [{ NODE_ENV: 'production' }, true],
    [{ VERCEL: '1' }, true],
    [{ VERCEL_ENV: 'production' }, true],
    [{ VERCEL_ENV: 'preview' }, true],
    [{ VERCEL: '1', VERCEL_ENV: 'development' }, false],
  ])('%j -> %s', (env, expected) => {
    expect(isHosted(env)).toBe(expected);
  });
});

describe('localDefaults', () => {
  it('aponta para o banco do docker compose', () => {
    expect(localDefaults({}).DATABASE_URL).toContain('@127.0.0.1:5433/');
  });

  it('usa a mesma DB_PORT do docker compose', () => {
    const defaults = localDefaults({ DB_PORT: '5440' });

    expect(defaults.DATABASE_URL).toContain('@127.0.0.1:5440/');
    expect(defaults.DIRECT_URL).toContain('@127.0.0.1:5440/');
  });
});

describe('isLocalUrl', () => {
  // Senhas que confundiriam um leitor de URL.
  const COM_SIMBOLOS = 'se#nh@a';
  const COM_HOST_LOCAL = '127.0.0.1';

  it.each([
    'postgresql://user:senha@localhost:5432/postgres',
    'postgresql://user:senha@127.0.0.1:5433/postgres',
    `postgresql://user:${COM_SIMBOLOS}@127.0.0.1:5433/postgres`,
    'postgresql://user:senha@[::1]:5433/postgres',
    'postgresql://localhost/postgres',
  ])('reconhece %s como local', (url) => {
    expect(isLocalUrl(url)).toBe(true);
  });

  it.each([
    'postgresql://user:senha@pooler.example.com:6543/postgres',
    `postgresql://user:${COM_HOST_LOCAL}@db.example.com:5432/postgres`,
  ])('não reconhece %s como local', (url) => {
    expect(isLocalUrl(url)).toBe(false);
  });
});
