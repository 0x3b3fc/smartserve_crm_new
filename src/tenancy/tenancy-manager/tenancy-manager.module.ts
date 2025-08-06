import { DynamicModule, Module, Provider } from '@nestjs/common';
import {
  TenantManagerService,
  TENANT_MANAGER_OPTIONS,
} from './tenancy-manager.service';
import { DataSource, DataSourceOptions } from 'typeorm';
import { TenantManagerOptions } from '../common/interfaces/Corporate-request.interface';
import { createPostgresMasterOptions } from '../common/config/database.config';
import { ServiceEntity } from '../common/entities/service.entity';
import { ServiceRegistryService } from '../services/service-registry.service';

export interface DatabaseCredentials {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl?: boolean | { rejectUnauthorized: boolean };
  schema?: string;
  synchronize?: boolean;
}

@Module({})
export class TenantManagerModule {
  /**
   * Configure the TenantManager module dynamically
   *
   * @param options Configuration options for tenant manager
   * @param databaseCredentials Credentials to connect to the admin database
   * @returns Configured module
   */
  static forRoot(
    options: TenantManagerOptions,
    databaseCredentials: DatabaseCredentials,
  ): DynamicModule {
    const providers: Provider[] = [
      {
        provide: TENANT_MANAGER_OPTIONS,
        useValue: options,
      },
      {
        provide: 'ADMIN_DATA_SOURCE',
        useFactory: async () => {
          // Create the base options from the config
          const baseOptions = createPostgresMasterOptions({
            NODE_ENV: options.NODE_ENV,
            POSTGRES_HOST: databaseCredentials.host,
            POSTGRES_PORT: databaseCredentials.port,
            POSTGRES_DATABASE: databaseCredentials.database,
            POSTGRES_PASSWORD: databaseCredentials.password,
            POSTGRES_USER: databaseCredentials.username,
          });

          // Create a new data source options object to avoid modifying the read-only properties
          const adminDataSourceConfig: DataSourceOptions = {
            type: 'postgres',
            host: databaseCredentials.host,
            port: databaseCredentials.port,
            database: databaseCredentials.database,
            username: databaseCredentials.username,
            password: databaseCredentials.password,
            entities: [ServiceEntity], // Add the ServiceEntity
            synchronize: true, // Enable synchronize with fallback to true
          };

          const dataSource = new DataSource(adminDataSourceConfig);
          return await dataSource.initialize();
        },
      },
      TenantManagerService,
      ServiceRegistryService, 
    ];

    return {
      module: TenantManagerModule,
      providers,
      exports: [
        TenantManagerService,
        ServiceRegistryService, 
        'ADMIN_DATA_SOURCE',
        TENANT_MANAGER_OPTIONS,
      ],
      global: true,
    };
  }
}
