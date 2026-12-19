import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({
    description: 'Client-generated unique message identifier',
    example: 'a8a5c8f0-40c2-4d1d-9c21-92e1e9e70f42',
    format: 'uuid',
  })
  @IsUUID()
  idempotencyKey: string;

  @ApiProperty({
    description: 'Message content',
    example: 'Explain dependency injection in NestJS',
  })
  @IsString()
  @IsNotEmpty()
  content: string;
}
