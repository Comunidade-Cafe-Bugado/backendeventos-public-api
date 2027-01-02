import { ApiProperty } from '@nestjs/swagger';
import { UserProfile } from '@prisma/client';
import { GaleriaAlbumWithRelations } from '../repositories/gallery.repository.interface';
import { GalleryFotoResponseDto } from './gallery-foto-response.dto';
import { resolveProfileName } from './resolve-profile-name';

export class GalleryAlbumResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Identificador do álbum.',
    example: '55555555-5555-4555-8555-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Nome do evento. Vazio (null) se o álbum não tiver evento ou se ele não estiver publicado.',
    example: 'Hackathon passado (exemplo)',
  })
  evento_nome!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Data no formato DD/MM/YYYY. É texto livre, não uma data ISO. Segue a mesma regra de `evento_nome`.',
    example: '10/12/2026',
  })
  evento_data!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Nome da comunidade do álbum.',
    example: 'Comunidade Exemplo',
  })
  comunidade_nome!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Nome de quem criou o álbum.',
    example: 'Pessoa Exemplo Um',
  })
  created_by_nome!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Quando o álbum foi criado, em UTC.',
    example: '2026-12-12T12:00:00.000Z',
  })
  created_at!: Date | null;

  @ApiProperty({
    type: GalleryFotoResponseDto,
    isArray: true,
    description: 'Fotos do álbum, na ordem de exibição.',
  })
  fotos!: GalleryFotoResponseDto[];

  static from(
    album: GaleriaAlbumWithRelations,
    profilesById: Map<string, UserProfile>,
  ): GalleryAlbumResponseDto {
    const dto = new GalleryAlbumResponseDto();
    dto.id = album.id;
    dto.evento_nome = album.evento?.nome ?? null;
    dto.evento_data = album.evento?.data_evento ?? null;
    dto.comunidade_nome = album.comunidade?.nome ?? null;
    dto.created_by_nome = resolveProfileName(
      album.created_by ? profilesById.get(album.created_by) : undefined,
    );
    dto.created_at = album.created_at;
    dto.fotos = album.fotos.map((foto) =>
      GalleryFotoResponseDto.from(foto, profilesById),
    );
    return dto;
  }
}
