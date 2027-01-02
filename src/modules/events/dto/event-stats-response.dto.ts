import { ApiProperty } from '@nestjs/swagger';

export class EventStatsResponseDto {
  @ApiProperty({
    description:
      'Total de eventos publicados, inclusive os que já aconteceram.',
    example: 42,
  })
  totalEventos!: number;
}
