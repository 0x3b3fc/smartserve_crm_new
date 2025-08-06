import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export enum MfaType {
  TOTP = 'totp',
  SMS = 'sms',
  EMAIL = 'email',
}

export class MfaSetupDto {
  @ApiProperty({
    description: 'Type of MFA to setup',
    enum: MfaType,
    example: MfaType.TOTP,
  })
  @IsEnum(MfaType)
  @IsNotEmpty()
  type: MfaType;

  @ApiProperty({
    description: 'Phone number for SMS MFA (required if type is SMS)',
    example: '+1234567890',
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  phone?: string;
} 