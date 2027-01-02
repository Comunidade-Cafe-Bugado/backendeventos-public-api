import { ApiProperty } from '@nestjs/swagger';
import { UserProfile } from '@prisma/client';
import { GaleriaFotoFields } from '../repositories/gallery.repository.interface';
import { resolveProfileName } from './resolve-profile-name';

export class GalleryFotoResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Identificador da foto.',
    example: '77777777-7777-4777-8777-000000000001',
  })
  id!: string;

  @ApiProperty({
    description: 'Endereço da imagem.',
    example: 'https://placehold.co/1200x800?text=Foto+1',
  })
  url!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Legenda da foto.',
    example: 'Abertura',
  })
  legenda!: string | null;

  @ApiProperty({
    description: 'Posição da foto no álbum, em ordem crescente.',
    example: 0,
  })
  ordem!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Nome de quem enviou a foto.',
    example: 'Pessoa Exemplo Um',
  })
  uploaded_by_nome!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Quando a foto foi enviada, em UTC.',
    example: '2026-12-12T12:00:00.000Z',
  })
  created_at!: Date | null;

  static from(
    foto: GaleriaFotoFields,
    profilesById: Map<string, UserProfile>,
  ): GalleryFotoResponseDto {
    const dto = new GalleryFotoResponseDto();
    dto.id = foto.id;
    dto.url = foto.url;
    dto.legenda = foto.legenda;
    dto.ordem = foto.ordem ?? 0;
    dto.uploaded_by_nome = resolveProfileName(
      foto.uploaded_by ? profilesById.get(foto.uploaded_by) : undefined,
    );
    dto.created_at = foto.created_at;
    return dto;
  }
}
