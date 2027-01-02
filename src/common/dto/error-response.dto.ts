import { ApiProperty } from '@nestjs/swagger';

/**
 * Formato de erro de toda a API, montado pelo HttpExceptionFilter. Existe só
 * para documentar o Swagger: se o filtro mudar o corpo do erro, mude aqui.
 */
export class ErrorResponseDto {
  @ApiProperty({ description: 'Código HTTP do erro.', example: 404 })
  statusCode!: number;

  @ApiProperty({
    format: 'date-time',
    description: 'Quando o erro aconteceu, em UTC.',
    example: '2027-01-02T12:00:00.000Z',
  })
  timestamp!: string;

  @ApiProperty({
    description: 'Caminho chamado, com a query string.',
    example: '/events/slug/nao-existe',
  })
  path!: string;

  @ApiProperty({
    description:
      'Texto no 429 e no 500. Nos demais, um objeto com `message` (texto ou, no 400, lista de textos), `error` e `statusCode`.',
    oneOf: [
      { type: 'string' },
      {
        type: 'object',
        required: ['message', 'statusCode'],
        properties: {
          message: {
            oneOf: [
              { type: 'string' },
              { type: 'array', items: { type: 'string' } },
            ],
          },
          error: { type: 'string' },
          statusCode: { type: 'number' },
        },
      },
    ],
  })
  message!: string | Record<string, unknown>;
}
