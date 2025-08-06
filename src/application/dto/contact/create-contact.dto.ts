import { IsEmail, IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ContactStatus, ContactSource } from '../../../domain/entities/contact.entity';

export class CreateContactDto {
  @ApiProperty({
    description: 'Contact first name',
    example: 'John',
  })
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'Contact last name',
    example: 'Doe',
  })
  @IsString()
  lastName: string;

  @ApiProperty({
    description: 'Contact email address',
    example: 'john.doe@example.com',
    required: false,
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'Contact phone number',
    example: '+1234567890',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    description: 'Contact company',
    example: 'Acme Corp',
    required: false,
  })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiProperty({
    description: 'Contact job title',
    example: 'Manager',
    required: false,
  })
  @IsOptional()
  @IsString()
  jobTitle?: string;

  @ApiProperty({
    description: 'Contact status',
    enum: ContactStatus,
    example: ContactStatus.LEAD,
    required: false,
  })
  @IsOptional()
  @IsEnum(ContactStatus)
  status?: ContactStatus;

  @ApiProperty({
    description: 'Contact source',
    enum: ContactSource,
    example: ContactSource.WEBSITE,
    required: false,
  })
  @IsOptional()
  @IsEnum(ContactSource)
  source?: ContactSource;

  @ApiProperty({
    description: 'Contact notes',
    example: 'Interested in our premium plan',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
} 