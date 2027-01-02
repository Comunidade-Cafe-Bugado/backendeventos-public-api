import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { AppLogger } from './common/logging/app-logger';
import { captureStartupError, initSentry } from './common/monitoring/sentry';
import { initTracing } from './common/monitoring/tracing';
import type { RootConfig } from './config/configuration';

async function bootstrap(): Promise<void> {
  initSentry();
  initTracing();

  const app = await NestFactory.create(AppModule, {
    logger: new AppLogger(),
  });

  configureApp(app);

  const configService = app.get(ConfigService<RootConfig>);
  const port = configService.get('app.port', { infer: true }) ?? 3000;

  await app.listen(port);
}

bootstrap().catch(async (error: unknown) => {
  await captureStartupError(error);
  // Derruba o processo, como sem o Sentry: a API não pode subir pela metade.
  throw error;
});
