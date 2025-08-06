import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Permission } from './entities/permission.entity';
import { Resource } from './entities/resource.entity';
import { Scope } from './entities/scope.entity';
import { RolePermission } from './entities/role-permission.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Permission, Resource, Scope, RolePermission])],
  controllers: [],
  providers: [],
  exports: [TypeOrmModule],
})
export class PermissionsModule {} 