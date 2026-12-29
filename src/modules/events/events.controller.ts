import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import {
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
  @ApiOkResponse({ type: EventPublicResponseDto, isArray: true })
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
  @ApiOkResponse({ type: EventFeaturedResponseDto, isArray: true })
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
  @ApiOkResponse({ type: EventPublicResponseDto })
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
  @ApiOkResponse({ type: EventDetailResponseDto })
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
  @ApiOkResponse({ type: EventStatsResponseDto })
  findStats(): Promise<EventStatsResponseDto> {
    return this.eventsService.getStats();
  }

  @ApiSummary('Lista as tags de um evento')
  @Get(':slugOrId/tags')
  @ApiOkResponse({ type: TagResponseDto, isArray: true })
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

  @Get(':id/recommended')
  @ApiOkResponse({ type: EventFeaturedResponseDto, isArray: true })
  @ApiNotFoundResponse({
    description: 'Evento não encontrado ou não publicado',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findRecommended(
    @Param('id') id: string,
    @Query('limit', ParseOptionalIntPipe) limit?: number,
  ): Promise<EventFeaturedResponseDto[]> {
    return this.eventsService.getRecommended(id, limit);
  }
}
