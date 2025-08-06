import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

export class MfaVerifyDto {
  @ApiProperty({
    description: 'MFA verification code',
    example: '123456',
    minLength: 6,
    maxLength: 8,
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 8)
  code: string;
} 