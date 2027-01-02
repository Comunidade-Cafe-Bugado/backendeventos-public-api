type Env = Record<string, unknown>;

/** Porta do Postgres do docker-compose.yml no computador de quem desenvolve. */
const DB_PORT_LOCAL = '5433';

const text = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

/** Verdadeiro em preview e produção, onde os valores locais não podem valer. */
export function isHosted(env: Env): boolean {
  const vercelEnv = text(env.VERCEL_ENV);
  if (vercelEnv) {
    return vercelEnv !== 'development';
  }
  return Boolean(text(env.VERCEL)) || text(env.NODE_ENV) === 'production';
}

/**
 * Valores do ambiente local (docker-compose.yml), para a API rodar sem `.env`.
 * A senha é pública e só existe no banco do Docker
 * (docker/postgres/init/03-readonly-role.sql).
 */
export function localDefaults(env: Env): Record<string, string> {
  const dbPort = text(env.DB_PORT) || DB_PORT_LOCAL;
  // 127.0.0.1, não "localhost": em algumas máquinas Windows o Prisma não
  // alcança o container pelo nome (P1001), só pelo IP.
  const url = `postgresql://public_api_readonly:readonly_local@127.0.0.1:${dbPort}/postgres`;

  return {
    CORS_ORIGINS:
      'http://localhost:3000,http://localhost:4200,http://localhost:5173',
    DATABASE_URL: url,
    DIRECT_URL: url,
  };
}

export function isLocalUrl(url: string): boolean {
  // Sem new URL(): uma senha com "#" ou "[" faria a leitura falhar.
  const target = url.slice(url.lastIndexOf('@') + 1).replace(/^.*:\/\//, '');
  const host = target.startsWith('[')
    ? target.slice(0, target.indexOf(']') + 1)
    : target.split(/[:/?#]/, 1)[0].toLowerCase();

  return (
    ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(host) ||
    host.endsWith('.localhost')
  );
}
