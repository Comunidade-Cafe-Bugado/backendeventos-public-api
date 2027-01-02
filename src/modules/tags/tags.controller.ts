import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CACHE_TTL } from '../../common/constants/cache-ttl';
import {
  ApiRateLimited,
  ApiSummary,
} from '../../common/decorators/api-docs.decorator';
import { CacheTtl } from '../../common/decorators/cache-ttl.decorator';
import { CacheControlInterceptor } from '../../common/interceptors/cache-control.interceptor';
import { TagResponseDto } from './dto/tag-response.dto';
import { TagsService } from './tags.service';

@ApiTags('tags')
@ApiRateLimited()
@Controller()
@UseInterceptors(CacheControlInterceptor)
@CacheTtl(CACHE_TTL.reference)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @ApiSummary('Lista as tags')
  @Get('tags')
  @ApiOkResponse({
    type: TagResponseDto,
    isArray: true,
    description: 'Tags em ordem alfabética, até 100.',
  })
  findAll(): Promise<TagResponseDto[]> {
    return this.tagsService.findAll();
  }

  @ApiSummary('Lista as tags de cada evento, agrupadas pelo id do evento')
  @Get('events/tags-map')
  @ApiOkResponse({
    description:
      'Mapa de tags por evento — chave é o id do evento, valor é o array de tags. Eventos sem nenhuma tag não aparecem como chave.',
    schema: {
      type: 'object',
      additionalProperties: {
        type: 'array',
        items: { $ref: '#/components/schemas/TagResponseDto' },
      },
    },
  })
  getEventTagsMap(): Promise<Record<string, TagResponseDto[]>> {
    return this.tagsService.getEventTagsMap();
  }
}
