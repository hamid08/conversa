import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
    format: 'email',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password (max 72 characters)',
    example: 'P@ssw0rd!',
    minLength: 1,
    maxLength: 72,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password: string;
}
