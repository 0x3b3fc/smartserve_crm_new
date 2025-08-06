import { Module } from '@nestjs/common';
import { ToysService } from './toys.service';
import { ToysController } from './toys.controller';
import { ToyRepository } from './repositories/toy.repository';
import { ToysCacheService } from './toys-cache.service';
import { TENANT_CONNECTION } from '../tenancy/common/decorators/tenant-connection.decorator';

@Module({
  controllers: [ToysController],
  providers: [ToysService, ToyRepository, ToysCacheService],
  exports: [ToysService],
})
export class ToysModule {}