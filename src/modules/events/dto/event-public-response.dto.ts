import { ApiProperty } from '@nestjs/swagger';
import type { EventoPublicFields } from '../repositories/evento.repository.interface';

const PERIODOS = ['Matinal', 'Diurno', 'Vespertino', 'Noturno'] as const;

export class EventPublicResponseDto {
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
    description: 'Dia da semana do evento.',
    example: 'Quinta-feira',
  })
  dia_semana!: string;

  @ApiProperty({
    type: String,
    enum: PERIODOS,
    description: 'Período do dia.',
    example: 'Noturno',
  })
  periodo!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Modalidade, em texto livre. Em geral, Presencial, Online ou Híbrido.',
    example: 'Presencial',
  })
  modalidade!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Endereço do local.',
    example: 'Rua Exemplo, 100',
  })
  endereco!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cidade do evento.',
    example: 'São Paulo',
  })
  cidade!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Estado do evento.',
    example: 'SP',
  })
  estado!: string | null;

  @ApiProperty({
    description: 'Página oficial ou de inscrição.',
    example: 'https://example.com/meetup-react',
  })
  link!: string;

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

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Última alteração do evento, em UTC.',
    example: '2027-01-02T12:00:00.000Z',
  })
  updated_at!: Date;

  static fromEntity(entity: EventoPublicFields): EventPublicResponseDto {
    const dto = new EventPublicResponseDto();
    dto.id = entity.id;
    dto.slug = entity.slug;
    dto.nome = entity.nome;
    dto.descricao = entity.descricao;
    dto.data_evento = entity.data_evento;
    dto.horario = entity.horario;
    dto.dia_semana = entity.dia_semana;
    dto.periodo = entity.periodo;
    dto.modalidade = entity.modalidade;
    dto.endereco = entity.endereco;
    dto.cidade = entity.cidade;
    dto.estado = entity.estado;
    dto.link = entity.link;
    dto.imagem = entity.imagem;
    dto.created_at = entity.created_at;
    dto.updated_at = entity.updated_at;
    return dto;
  }
}
