import { DynamicModule, Global, Module, Provider, Scope } from '@nestjs/common';
import {
  TenantManagerModule,
  DatabaseCredentials,
} from './tenancy-manager/tenancy-manager.module';
import { TenantManagerService } from './tenancy-manager/tenancy-manager.service';
import {
  DatabaseType,
  ICorporateRequest,
  TenantManagerOptions,
} from './common/interfaces/Corporate-request.interface';
import { TENANT_CONNECTION } from './common/decorators/tenant-connection.decorator';
import { ContextIdFactory, REQUEST } from '@nestjs/core';
import { subDomainSource } from './common/utils/utils';
import { corporateRequestKey } from './common/constant/current-corporate.constant';
import { TENANT_REDIS } from './common/decorators/tenant-redis.decorator';
import Redis from 'ioredis';
import { CURRENT_CORPORATE } from './common/decorators/inject-current-corporate';
import { ContextualEventEmitterService } from './providers/context-event-emitter.provider';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';

/**
 * Main module for multi-tenancy support
 */
@Global()
@Module({})
export class TenancyModule {
  /**
   * Configure the Tenancy module with the provided options
   *
   * @param options Configuration options for tenant manager
   * @param databaseCredentials Credentials to directly connect to the admin database
   * @returns Configured module
   */
  static forRoot(
    options: TenantManagerOptions,
    databaseCredentials: DatabaseCredentials,
  ): DynamicModule {
    // Set default databases if not provided
    const databases = options.databases || [];

    // Determine which database types to use
    const usePostgres = databases.includes(DatabaseType.POSTGRES);
    const useRedis = databases.includes(DatabaseType.REDIS);

    // Prepare providers array
    const providers: Provider[] = [
      {
        provide: CURRENT_CORPORATE,
        scope: Scope.TRANSIENT,
        durable: true,
        inject: [REQUEST, TenantManagerService],
        useFactory: async (
          request: any,
          tenantManagerService: TenantManagerService,
        ): Promise<ICorporateRequest> => {
          const contextId = ContextIdFactory.getByRequest(request);
          const subdomainObject = contextId.payload as subDomainSource;
          const { corporateData } =
            await tenantManagerService.getTenantConnection(subdomainObject);
          return corporateData;
        },
      },
      ContextualEventEmitterService,
    ];

    // Add database connection provider if enabled
    if (usePostgres) {
      providers.push({
        provide: TENANT_CONNECTION,
        scope: Scope.REQUEST,
        durable: true,
        inject: [REQUEST, TenantManagerService],
        useFactory: async (
          request: any,
          tenantManagerService: TenantManagerService,
        ): Promise<DataSource> => {
          const contextId = ContextIdFactory.getByRequest(request);
          const subdomainObject = contextId.payload as subDomainSource;
          const { corporateData, dataSource } =
            await tenantManagerService.getTenantConnection(subdomainObject);
          request[corporateRequestKey] = corporateData;
          return dataSource!;
        },
      });
    }

    // Add Redis client provider if enabled
    if (useRedis) {
      providers.push({
        provide: TENANT_REDIS,
        scope: Scope.REQUEST,
        durable: true,
        inject: [REQUEST, TenantManagerService],
        useFactory: async (
          request: any,
          tenantManagerService: TenantManagerService,
        ): Promise<Redis> => {
          const contextId = ContextIdFactory.getByRequest(request);
          const subdomainObject = contextId.payload as subDomainSource;
          const { redisClient } =
            await tenantManagerService.getTenantConnection(subdomainObject);
          return redisClient!;
        },
      });
    }

    const exports = [
      TenantManagerModule,
      ContextualEventEmitterService,
      CURRENT_CORPORATE,
    ];

    // Add database and Redis to exports if enabled
    if (usePostgres) exports.push(TENANT_CONNECTION);
    if (useRedis) exports.push(TENANT_REDIS);

    return {
      module: TenancyModule,
      imports: [
        TenantManagerModule.forRoot(options, databaseCredentials),
        EventEmitterModule.forRoot(),
      ],
      providers: providers,
      exports: exports,
      global: true,
    };
  }
}

// Export all the important components from the module
export * from './common/interfaces/Corporate-request.interface';
export * from './common/enum/corporate-status.enum';
export * from './common/utils/utils';
export * from './common/decorators/tenant-connection.decorator';
export * from './common/decorators/tenant-redis.decorator';
export * from './common/decorators/inject-current-corporate';
export * from './common/decorators/tenant-service.decorator';
export * from './common/config/database.config';
export * from './common/config/redis.config';
export * from './tenancy-manager/tenancy-manager.service';
export * from './services/service-registry.service';
