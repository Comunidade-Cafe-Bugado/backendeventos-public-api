import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  validateSync,
} from 'class-validator';
import { isHosted, isLocalUrl, localDefaults } from './ambiente';

class EnvironmentVariables {
  @IsOptional()
  @IsInt()
  @Min(0)
  PORT?: number;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS!: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  DIRECT_URL!: string;

  // Ambas opcionais: se as duas estiverem definidas, /docs e /docs-json
  // exigem HTTP Basic Auth. Se qualquer uma faltar, a documentação fica
  // aberta (comportamento atual, mantido como default).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  SWAGGER_USER?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  SWAGGER_PASSWORD?: string;

  // Opcional: vazia ou ausente, nenhum erro é enviado ao Sentry.
  @IsOptional()
  @IsString()
  SENTRY_DSN?: string;

  // Opcionais: sem o endereço, nenhum tempo é enviado ao Grafana. Quem lê as
  // duas é o próprio OpenTelemetry (src/common/monitoring/tracing.ts).
  @IsOptional()
  @IsString()
  OTEL_EXPORTER_OTLP_ENDPOINT?: string;

  @IsOptional()
  @IsString()
  OTEL_EXPORTER_OTLP_HEADERS?: string;
}

/**
 * No computador, o que faltar recebe o valor do ambiente local. Em preview e
 * produção nada é preenchido: a API não sobe com variável ausente, vazia ou
 * apontando para um banco local.
 */
export function validate(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const hosted = isHosted(config);
  const validatedConfig = plainToInstance(
    EnvironmentVariables,
    hosted ? config : { ...localDefaults(config), ...config },
    { enableImplicitConversion: true },
  );
  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(`Variáveis de ambiente inválidas: ${errors.toString()}`);
  }

  if (hosted) {
    const local = (['DATABASE_URL', 'DIRECT_URL'] as const).filter((name) =>
      isLocalUrl(validatedConfig[name]),
    );
    // Só os nomes: os valores podem conter senha.
    if (local.length > 0) {
      throw new Error(
        `Variáveis de ambiente inválidas: ${local.join(', ')} com valor do ambiente local. ` +
          'Corrija na Vercel, em Settings > Environment Variables, e faça o redeploy.',
      );
    }
  }

  return validatedConfig;
}
