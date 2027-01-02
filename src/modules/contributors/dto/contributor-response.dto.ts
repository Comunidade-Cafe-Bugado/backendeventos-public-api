import { ApiProperty } from '@nestjs/swagger';
import { Contribuinte } from '@prisma/client';

export class ContributorResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Identificador da pessoa.',
    example: '66666666-6666-4666-8666-000000000001',
  })
  id!: string;

  @ApiProperty({ description: 'Nome da pessoa.', example: 'Pessoa Exemplo Um' })
  nome!: string;

  @ApiProperty({
    description: 'Endereço da foto de perfil.',
    example: 'https://placehold.co/96x96?text=P1',
  })
  avatar_url!: string;

  @ApiProperty({
    description: 'Perfil no GitHub.',
    example: 'https://github.com/pessoa-exemplo-1',
  })
  github_url!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Perfil no LinkedIn.',
    example: 'https://www.linkedin.com/in/pessoa-exemplo-1',
  })
  linkedin_url!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Site pessoal.',
    example: 'https://example.com',
  })
  portfolio_url!: string | null;

  static fromEntity(entity: Contribuinte): ContributorResponseDto {
    const dto = new ContributorResponseDto();
    dto.id = entity.id;
    dto.nome = entity.nome;
    dto.avatar_url = entity.avatar_url;
    dto.github_url = entity.github_url;
    dto.linkedin_url = entity.linkedin_url;
    dto.portfolio_url = entity.portfolio_url;
    return dto;
  }
}
