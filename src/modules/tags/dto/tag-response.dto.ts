import { ApiProperty } from '@nestjs/swagger';
import { Tag } from '@prisma/client';

export class TagResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Identificador da tag.',
    example: '22222222-2222-4222-8222-000000000001',
  })
  id!: string;

  @ApiProperty({ description: 'Nome da tag.', example: 'Frontend' })
  nome!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cor da tag, em hexadecimal.',
    example: '#2563eb',
  })
  cor!: string | null;

  static fromEntity(entity: Pick<Tag, 'id' | 'nome' | 'cor'>): TagResponseDto {
    const dto = new TagResponseDto();
    dto.id = entity.id;
    dto.nome = entity.nome;
    dto.cor = entity.cor;
    return dto;
  }
}
