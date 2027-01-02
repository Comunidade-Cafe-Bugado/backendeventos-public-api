import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CACHE_TTL } from '../../common/constants/cache-ttl';
import {
  ApiInvalidQuery,
  ApiRateLimited,
  ApiSummary,
} from '../../common/decorators/api-docs.decorator';
import { CacheTtl } from '../../common/decorators/cache-ttl.decorator';
import { CacheControlInterceptor } from '../../common/interceptors/cache-control.interceptor';
import { ErrorResponseDto } from '../../common/dto/error-response.dto';
import { ParseOptionalIntPipe } from '../../common/pipes/parse-optional-int.pipe';
import { EventPublicResponseDto } from './dto/event-public-response.dto';
import { EventFeaturedResponseDto } from './dto/event-featured-response.dto';
import { EventDetailResponseDto } from './dto/event-detail-response.dto';
import { EventStatsResponseDto } from './dto/event-stats-response.dto';
import { ListPublishedQueryDto } from './dto/list-published-query.dto';
import { ListFeaturedQueryDto } from './dto/list-featured-query.dto';
import { ListUpcomingQueryDto } from './dto/list-upcoming-query.dto';
import { TagResponseDto } from '../tags/dto/tag-response.dto';
import { EventsService } from './events.service';

@ApiTags('events')
@ApiRateLimited()
@Controller('events')
@UseInterceptors(CacheControlInterceptor)
@CacheTtl(CACHE_TTL.events)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @ApiSummary('Lista os eventos publicados')
  @ApiInvalidQuery()
  @Get('published')
  @ApiOkResponse({
    type: EventPublicResponseDto,
    isArray: true,
    description:
      'Eventos publicados, dos cadastrados mais recentemente para os mais antigos. Inclui os que já aconteceram.',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findPublished(
    @Query() query: ListPublishedQueryDto,
  ): Promise<EventPublicResponseDto[]> {
    return this.eventsService.getPublished(query);
  }

  @ApiSummary('Lista os próximos eventos')
  @ApiInvalidQuery()
  @Get('upcoming')
  @ApiOkResponse({
    type: EventPublicResponseDto,
    isArray: true,
    description:
      'Eventos publicados com data de hoje em diante (fuso de Brasília), ordenados por data e horário.',
  })
  findUpcoming(
    @Query() query: ListUpcomingQueryDto,
  ): Promise<EventPublicResponseDto[]> {
    return this.eventsService.getUpcoming(query);
  }

  @ApiSummary('Lista os eventos em destaque')
  @ApiInvalidQuery()
  @Get('featured')
  @ApiOkResponse({
    type: EventFeaturedResponseDto,
    isArray: true,
    description:
      'Últimos eventos publicados que foram cadastrados, com menos campos que as outras listas.',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findFeatured(
    @Query() query: ListFeaturedQueryDto,
  ): Promise<EventFeaturedResponseDto[]> {
    return this.eventsService.getFeatured(query.limit);
  }

  @ApiSummary('Busca um evento por slug ou id')
  @ApiParam({
    name: 'slugOrId',
    description: 'Slug ou UUID de um evento publicado',
  })
  @Get('slug/:slugOrId')
  @ApiOkResponse({
    type: EventPublicResponseDto,
    description: 'Evento encontrado.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Evento não encontrado ou não publicado',
  })
  findBySlugOrId(
    @Param('slugOrId') slugOrId: string,
  ): Promise<EventPublicResponseDto> {
    return this.eventsService.getBySlugOrId(slugOrId);
  }

  @ApiSummary('Busca um evento com as tags')
  @ApiParam({
    name: 'slugOrId',
    description: 'Slug ou UUID de um evento publicado',
  })
  @Get('slug/:slugOrId/detail')
  @ApiOkResponse({
    type: EventDetailResponseDto,
    description: 'Evento encontrado, com as tags.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Evento não encontrado ou não publicado',
  })
  findDetailBySlugOrId(
    @Param('slugOrId') slugOrId: string,
  ): Promise<EventDetailResponseDto> {
    return this.eventsService.getDetailBySlugOrId(slugOrId);
  }

  @ApiSummary('Mostra o total de eventos publicados')
  @Get('stats/public')
  @CacheTtl(CACHE_TTL.reference)
  @ApiOkResponse({
    type: EventStatsResponseDto,
    description: 'Total de eventos publicados.',
  })
  findStats(): Promise<EventStatsResponseDto> {
    return this.eventsService.getStats();
  }

  @ApiSummary('Lista as tags de um evento')
  @Get(':slugOrId/tags')
  @ApiOkResponse({
    type: TagResponseDto,
    isArray: true,
    description:
      'Tags do evento, em ordem alfabética. Lista vazia se não houver nenhuma.',
  })
  @ApiParam({
    name: 'slugOrId',
    description: 'Slug ou UUID de um evento publicado',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Evento não encontrado ou não publicado',
  })
  findEventTags(
    @Param('slugOrId') slugOrId: string,
  ): Promise<TagResponseDto[]> {
    return this.eventsService.getEventTags(slugOrId);
  }

  @ApiSummary('Lista eventos recomendados a partir de um evento')
  @Get(':id/recommended')
  @ApiOkResponse({
    type: EventFeaturedResponseDto,
    isArray: true,
    description:
      'Próximos eventos publicados, sem o próprio evento. Primeiro os que têm tag em comum, depois os da mesma semana e, por fim, os mais próximos de hoje.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'O `limit` não é um número inteiro.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Evento não encontrado ou não publicado',
  })
  @ApiParam({
    name: 'id',
    description: 'Slug ou UUID de um evento publicado',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: { type: 'integer', minimum: 1, maximum: 10, default: 3 },
    description:
      'Quantidade de eventos. Valores fora do intervalo são ajustados para 1 ou 10.',
  })
  findRecommended(
    @Param('id') id: string,
    @Query('limit', ParseOptionalIntPipe) limit?: number,
  ): Promise<EventFeaturedResponseDto[]> {
    return this.eventsService.getRecommended(id, limit);
  }
}
