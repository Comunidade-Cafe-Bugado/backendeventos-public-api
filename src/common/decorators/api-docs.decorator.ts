import {
  ApiBadRequestResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto';

/** Título da rota no Swagger. */
export const ApiSummary = (summary: string) => ApiOperation({ summary });

/** Documenta o 429. O limite é global (ver AppModule): use em todo controller. */
export const ApiRateLimited = () =>
  ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description:
      'Limite de 60 requisições por minuto por IP atingido. O cabeçalho `Retry-After` diz quantos segundos esperar.',
  });

/** Documenta o 400 das rotas que validam a query string com um DTO. */
export const ApiInvalidQuery = () =>
  ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Parâmetro inválido ou desconhecido na query string.',
  });
