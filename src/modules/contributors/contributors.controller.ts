import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CACHE_TTL } from '../../common/constants/cache-ttl';
import {
  ApiRateLimited,
  ApiSummary,
} from '../../common/decorators/api-docs.decorator';
import { CacheTtl } from '../../common/decorators/cache-ttl.decorator';
import { CacheControlInterceptor } from '../../common/interceptors/cache-control.interceptor';
import { ContributorResponseDto } from './dto/contributor-response.dto';
import { ContributorsService } from './contributors.service';

@ApiTags('contributors')
@ApiRateLimited()
@Controller('contributors')
@UseInterceptors(CacheControlInterceptor)
@CacheTtl(CACHE_TTL.reference)
export class ContributorsController {
  constructor(private readonly contributorsService: ContributorsService) {}

  @ApiSummary('Lista as pessoas que contribuíram com a comunidade')
  @Get()
  @ApiOkResponse({
    type: ContributorResponseDto,
    isArray: true,
    description: 'Pessoas em ordem alfabética, até 100.',
  })
  findAll(): Promise<ContributorResponseDto[]> {
    return this.contributorsService.findAll();
  }
}
