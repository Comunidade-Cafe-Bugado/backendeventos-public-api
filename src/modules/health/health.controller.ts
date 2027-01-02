import {
  Controller,
  Get,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiSummary } from '../../common/decorators/api-docs.decorator';
import { ErrorResponseDto } from '../../common/dto/error-response.dto';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('health')
// Os monitores externos não podem ser barrados pelo limite de requisições.
@SkipThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @ApiSummary('Verifica se a API e o banco estão no ar')
  @Get()
  @ApiOkResponse({
    description: 'Serviço e banco de dados operacionais.',
    schema: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', example: 'ok' } },
    },
  })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'Banco de dados inacessível.',
  })
  async check(): Promise<{ status: string }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok' };
    } catch (error) {
      this.logger.error('Falha na checagem de saúde do banco de dados', error);
      throw new ServiceUnavailableException('Banco de dados inacessível', {
        cause: error,
      });
    }
  }
}
