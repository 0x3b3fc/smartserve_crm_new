import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { ServiceEntity } from '../common/entities/service.entity';
import {
  DatabaseType,
  TenantManagerOptions,
} from '../common/interfaces/Corporate-request.interface';
import { TENANT_MANAGER_OPTIONS } from '../tenancy-manager/tenancy-manager.service';

@Injectable()
export class ServiceRegistryService implements OnModuleInit {
  private readonly logger = new Logger(ServiceRegistryService.name);
  private serviceRepository: Repository<ServiceEntity>;

  constructor(
    @Inject('ADMIN_DATA_SOURCE') private readonly adminDataSource: DataSource,
    @Inject(TENANT_MANAGER_OPTIONS)
    private readonly options: TenantManagerOptions,
  ) {
    this.serviceRepository = this.adminDataSource.getRepository(ServiceEntity);
  }

  /**
   * Register this service in the services table on module initialization
   */
  async onModuleInit() {
    await this.registerService();
  }

  /**
   * Register or update the current service in the services table
   */
  async registerService() {
    try {
      const { serviceName, databases = Object.values(DatabaseType) } =
        this.options;

      this.logger.log(`Registering service: ${serviceName}`);

      // Create basic metadata with environment information
      const metadata: Record<string, any> = {
        environment: this.options.NODE_ENV,
        registeredAt: new Date().toISOString(),
      };

      // Add any additional metadata from options if provided
      if (this.options.metadata) {
        Object.assign(metadata, this.options.metadata);
      }

      // Upsert the service record (insert or update if exists)
      await this.serviceRepository.upsert(
        {
          name: serviceName,
          requiredDatabases: databases,
          metadata,
        },
        ['name'], // Conflict on name column
      );

      this.logger.log(`Service ${serviceName} successfully registered`);
    } catch (error) {
      this.logger.error(`Failed to register service: ${error.message}`, {
        error,
        stack: error.stack,
      });
      // Don't throw - we don't want to prevent the application from starting
      // if service registration fails
    }
  }

  /**
   * Get all registered services
   */
  async getAllServices(): Promise<ServiceEntity[]> {
    return this.serviceRepository.find();
  }

  /**
   * Get information about a specific service
   */
  async getServiceByName(name: string): Promise<ServiceEntity | null> {
    return this.serviceRepository.findOneBy({ name });
  }
}
