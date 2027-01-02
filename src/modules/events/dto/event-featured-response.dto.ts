import { ApiProperty } from '@nestjs/swagger';
import { EventoFeaturedFields } from '../repositories/evento.repository.interface';

export class EventFeaturedResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Identificador do evento.',
    example: '11111111-1111-4111-8111-000000000001',
  })
  id!: string;

  @ApiProperty({
    description: 'Nome do evento no endereço da página. Único.',
    example: 'meetup-react-exemplo',
  })
  slug!: string;

  @ApiProperty({
    description: 'Nome do evento.',
    example: 'Meetup de React (exemplo)',
  })
  nome!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Descrição do evento.',
    example: 'Evento fictício para desenvolvimento local.',
  })
  descricao!: string | null;

  @ApiProperty({
    description: 'Data no formato DD/MM/YYYY. É texto livre, não uma data ISO.',
    example: '25/03/2027',
  })
  data_evento!: string;

  @ApiProperty({
    description: 'Horário de início, em texto.',
    example: '19:00',
  })
  horario!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Endereço da imagem de divulgação.',
    example: 'https://placehold.co/800x450?text=React',
  })
  imagem!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Quando o evento foi cadastrado, em UTC.',
    example: '2027-01-02T12:00:00.000Z',
  })
  created_at!: Date;

  static fromEntity(entity: EventoFeaturedFields): EventFeaturedResponseDto {
    const dto = new EventFeaturedResponseDto();
    dto.id = entity.id;
    dto.slug = entity.slug;
    dto.nome = entity.nome;
    dto.descricao = entity.descricao;
    dto.data_evento = entity.data_evento;
    dto.horario = entity.horario;
    dto.imagem = entity.imagem;
    dto.created_at = entity.created_at;
    return dto;
  }
}
