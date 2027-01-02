# Imagem do ambiente local (docker-compose.yml). A produção roda na Vercel e não a usa.
FROM node:22-slim

# Esta imagem não traz o OpenSSL, usado pelo Prisma, nem o ps (procps), que o
# Nest usa para encerrar a API antiga ao recarregar.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl procps \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Mesma versão do packageManager do package.json.
RUN npm install -g pnpm@12.30.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src

EXPOSE 3000

CMD ["node_modules/.bin/nest", "start", "--watch"]
