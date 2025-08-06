import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { EmailService } from './services/email.service';
import { RedisService } from './services/redis.service';
import { LoggerService } from './services/logger.service';
import { FileService } from './services/file.service';
import { ValidationService } from './services/validation.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    EmailService,
    RedisService,
    LoggerService,
    FileService,
    ValidationService,
  ],
  exports: [
    EmailService,
    RedisService,
    LoggerService,
    FileService,
    ValidationService,
  ],
})
export class SharedModule {} 