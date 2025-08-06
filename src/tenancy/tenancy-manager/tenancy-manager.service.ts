import {
  Injectable,
  GoneException,
  OnModuleDestroy,
  ServiceUnavailableException,
  PreconditionFailedException,
  Inject,
  Logger,
} from '@nestjs/common';
import { DataSource, DataSourceOptions } from 'typeorm';
import {
  DatabaseType,
  ICorporateFromDatabase,
  ICorporateRequest,
  TenantManagerOptions,
} from '../common/interfaces/Corporate-request.interface';
import {
  CachedData,
  subDomainSource,
  subDomainSourceEnum,
} from '../common/utils/utils';
import { CorporateStatus } from '../common/enum/corporate-status.enum';
import { createSharedPostgresOrmOptions } from '../common/config/database.config';
import { createSharedRedisOptions } from '../common/config/redis.config';
import Redis, { RedisOptions } from 'ioredis';

// Injection tokens
export const TENANT_MANAGER_OPTIONS = 'TENANT_MANAGER_OPTIONS';

@Injectable()
export class TenantManagerService implements OnModuleDestroy {
  private readonly tenantConnections = new Map<string, Promise<CachedData>>();
  private readonly logger = new Logger(TenantManagerService.name);
  private readonly databases: DatabaseType[];

  constructor(
    @Inject('ADMIN_DATA_SOURCE')
    private readonly superAdminDataSource: DataSource,
    @Inject(TENANT_MANAGER_OPTIONS)
    private readonly options: TenantManagerOptions,
  ) {
    this.logger.log('TENANT MANAGER INSTANCE INITIALIZED');
    // Initialize databases array, defaulting to all database types if not specified
    this.databases = options.databases || [];
  }

  private async saveTenantConnection(
    corporate: ICorporateFromDatabase,
    source: subDomainSourceEnum,
  ): Promise<CachedData> {
    // Conditionally validate corporate status for HTTP requests only
    if (subDomainSourceEnum.HTTP === source) {
      this.isActiveCorporate(corporate);
    }

    // Determine which database types to use
    const usePostgres = this.databases.includes(DatabaseType.POSTGRES);
    const useRedis = this.databases.includes(DatabaseType.REDIS);

    // Create connections based on options
    let dbConnection: DataSource | null = null;
    let redisClient: Redis | null = null;

    // Create connections in parallel only for the requested services
    const connectionPromises: Promise<any>[] = [];

    // Add database connection promise if enabled
    if (usePostgres) {
      connectionPromises.push(this.createDatabaseConnection(corporate));
    }

    // Add Redis connection promise if enabled
    if (useRedis) {
      connectionPromises.push(this.createRedisClient(corporate));
    }

    // Wait for all requested connections to be established
    const connections = await Promise.all(connectionPromises);

    // Assign the connections based on which were requested
    let connectionIndex = 0;
    if (usePostgres) {
      dbConnection = connections[connectionIndex++];
    }

    if (useRedis) {
      redisClient = connections[connectionIndex++];
    }

    const corporateInjectedInRequest: ICorporateRequest = {
      id: corporate.id,
      subdomain: corporate.subdomain,
      dbVersion: corporate.db_version,
    };

    const tenantConnectionData: CachedData = {
      dataSource: dbConnection,
      redisClient,
      corporateData: corporateInjectedInRequest,
    };

    return tenantConnectionData;
  }

  // must not be async or race condition will create multiple connections for the same tenant
  private getCachedTenantConnection(
    subdomain: string,
    isMigrationConnection = false,
  ): Promise<CachedData | void> | undefined {
    if (!isMigrationConnection && this.tenantConnections.has(subdomain)) {
      return this.tenantConnections
        .get(subdomain)!
        .then((data) => {
          // Check if database connection is required and initialized
          const usePostgres = this.databases.includes(DatabaseType.POSTGRES);
          if (
            usePostgres &&
            data?.dataSource &&
            !data.dataSource.isInitialized
          ) {
            this.tenantConnections.delete(subdomain);
            return;
          }
          return data;
        })
        .catch((error) => {
          this.tenantConnections.delete(subdomain);
          this.logger.error(
            `Error retrieving cached connection: ${error.message}`,
            { error, subdomain, stack: error.stack },
          );
        });
    }
  }

  // Retrieves or creates a tenant-specific connection based on the subdomain
  async getTenantConnection(
    subdomainObject: subDomainSource,
    isMigrationConnection = false,
  ): Promise<CachedData> {
    const { subdomain } = subdomainObject;

    const cachedData = this.getCachedTenantConnection(
      subdomain,
      isMigrationConnection,
    );

    if (cachedData) {
      const connection = await cachedData;
      if (connection) {
        return connection;
      }
    }

    const promise = this.getCachedDataForCorporateBySubdomain(subdomainObject);

    if (!isMigrationConnection) {
      this.tenantConnections.set(subdomain, promise);
    }

    return promise;
  }

  private async getCachedDataForCorporateBySubdomain(
    subdomainObject: subDomainSource,
  ): Promise<CachedData> {
    const { source } = subdomainObject;
    // Fetch corporate data
    const corporate = await this.getCorporateBySubdomain(subdomainObject);

    return await this.saveTenantConnection(corporate, source);
  }

  private async getCorporateById(
    corporateId: number,
  ): Promise<ICorporateFromDatabase> {
    const query = `SELECT * FROM corporates WHERE id = $1`;
    const params = [corporateId];

    const corporate: ICorporateFromDatabase[] =
      await this.superAdminDataSource.query(query, params);

    if (!corporate.length) {
      throw new GoneException('Corporate does not exist');
    }

    return corporate[0];
  }

  async getTenantConnectionById(
    corporateId: number,
    source: subDomainSourceEnum,
  ): Promise<CachedData> {
    const corporate = await this.getCorporateById(corporateId);

    const cachedData = this.getCachedTenantConnection(corporate.subdomain);

    if (cachedData) {
      const data = await cachedData;
      if (data) {
        return data;
      }
    }

    const promise = this.saveTenantConnection(corporate, source);
    this.tenantConnections.set(corporate.subdomain, promise);
    return promise;
  }

  // Fetch corporate data based on the subdomain
  private getCorporateQuery(subdomain: string): {
    query: string;
    params: any[];
  } {
    // Use PostgreSQL parameter placeholders ($1, $2, etc.)
    let query = `
        SELECT
          c.id AS id,
          c.subdomain AS subdomain,
          c.service AS service,
          c.status AS status,

          c.db_name AS db_name,
          c.db_user AS db_user,
          c.db_password AS db_password,
          c.db_host AS db_host,
          c.db_port AS db_port,

          c.db_version AS db_version,

          c.redis_host AS redis_host,
          c.redis_port AS redis_port,
          c.redis_password AS redis_password,
          c.redis_db AS redis_db
        FROM tenants c
      WHERE c.subdomain = $1 AND c.service = $2
    `;
    let params: any[] = [subdomain, this.options.serviceName];

    return { query, params };
  }

  // Get corporate data by subdomain
  private async getCorporateBySubdomain(
    subdomainObject: subDomainSource,
  ): Promise<ICorporateFromDatabase> {
    const { subdomain, source } = subdomainObject;

    // Get the SQL query and parameters based on subdomain and service name
    const { query, params } = this.getCorporateQuery(subdomain);

    // Execute query
    const corporate: ICorporateFromDatabase[] =
      await this.superAdminDataSource.query(query, params);

    if (!corporate.length) {
      throw new GoneException('Corporate does not exist');
    }

    // If source is HTTP and db_version = 0 => throw PreconditionFailed
    if (source === subDomainSourceEnum.HTTP && corporate[0].db_version === 0) {
      throw new PreconditionFailedException('Corporate is not ready yet');
    }

    return corporate[0];
  }

  // Check if the corporate is active
  private isActiveCorporate(corporate: ICorporateFromDatabase): void {
    if (CorporateStatus.HOLD === corporate.status) {
      throw new GoneException('Corporate is currently on hold');
    }
  }

  // Creates a new tenant-specific connections for DB and Redis based on corporate details
  private async createTenantConnections(
    corporate: ICorporateFromDatabase,
  ): Promise<{ dbConnection: DataSource | null; redisClient: Redis | null }> {
    const usePostgres = this.databases.includes(DatabaseType.POSTGRES);
    const useRedis = this.databases.includes(DatabaseType.REDIS);

    // Create connections in parallel only for the requested services
    const connectionPromises: Promise<any>[] = [];

    // Add database connection promise if enabled
    if (usePostgres) {
      connectionPromises.push(this.createDatabaseConnection(corporate));
    } else {
      connectionPromises.push(Promise.resolve(null));
    }

    // Add Redis connection promise if enabled
    if (useRedis) {
      connectionPromises.push(this.createRedisClient(corporate));
    } else {
      connectionPromises.push(Promise.resolve(null));
    }

    // Wait for all requested connections to be established
    const [dbConnection, redisClient] = await Promise.all(connectionPromises);

    return { dbConnection, redisClient };
  }

  // Create database connection
  private async createDatabaseConnection(
    corporate: ICorporateFromDatabase,
  ): Promise<DataSource> {
    // Skip if database is not required
    if (!this.databases.includes(DatabaseType.POSTGRES)) {
      throw new Error('Postgres database connection is disabled');
    }

    // Use the configured entities from the options
    let tenantOrmOptions: DataSourceOptions;
    tenantOrmOptions = {
      ...createSharedPostgresOrmOptions(this.options.databaseConfig),
      type: 'postgres',
      host: corporate.db_host,
      port: corporate.db_port,
      database: corporate.db_name,
      username: corporate.db_user,
      password: corporate.db_password,
      entities: this.options.entities || [],
      synchronize: true, // TODO: implement the migrations
    } as DataSourceOptions;

    this.logger.debug(
      `Creating database connection for tenant: ${corporate.subdomain}`,
    );
    const tenantDataSource = new DataSource(tenantOrmOptions);

    // try to init and if its failed then throw an error
    try {
      await tenantDataSource.initialize();
      this.logger.log(
        `Database connection established for tenant: ${corporate.subdomain}`,
      );
      return tenantDataSource;
    } catch (error) {
      this.logger.error(
        `Failed to initialize database for tenant ${corporate.subdomain}: ${error.message}`,
        {
          error,
          tenant: corporate.subdomain,
          stack: error.stack,
          dbHost: corporate.db_host,
          dbPort: corporate.db_port,
        },
      );
      throw new ServiceUnavailableException(
        `Failed to connect to the tenant database: ${error.message}`,
      );
    }
  }

  // Create Redis client
  private async createRedisClient(
    corporate: ICorporateFromDatabase,
  ): Promise<Redis> {
    // Skip if Redis is not required
    if (!this.databases.includes(DatabaseType.REDIS)) {
      throw new Error('Redis connection is disabled');
    }

    const redisOptions: RedisOptions = {
      ...createSharedRedisOptions(this.options.redisConfig),
      host: corporate.redis_host,
      port: corporate.redis_port,
      password: corporate.redis_password,
      db: corporate.redis_db,
      keyPrefix: `${corporate.subdomain}:`,
    };

    this.logger.debug(
      `Creating Redis client for tenant: ${corporate.subdomain}`,
    );

    try {
      const redisClient = new Redis(redisOptions);

      // Setup event listeners
      redisClient.on('error', (error) => {
        this.logger.error(
          `Redis error for tenant ${corporate.subdomain}: ${error.message}`,
          { error, tenant: corporate.subdomain },
        );
      });

      redisClient.on('connect', () => {
        this.logger.log(`Redis connected for tenant: ${corporate.subdomain}`);
      });

      redisClient.on('reconnecting', (delay) => {
        this.logger.warn(
          `Redis reconnecting for tenant ${corporate.subdomain} after ${delay}ms`,
          { tenant: corporate.subdomain, delay },
        );
      });

      // Test connection with PING command
      const pingResult = await redisClient.ping();
      if (pingResult !== 'PONG') {
        throw new Error('Redis ping failed');
      }

      return redisClient;
    } catch (error) {
      this.logger.error(
        `Failed to create Redis client for tenant ${corporate.subdomain}: ${error.message}`,
        {
          error,
          tenant: corporate.subdomain,
          stack: error.stack,
          redisHost: corporate.redis_host,
          redisPort: corporate.redis_port,
        },
      );

      throw new ServiceUnavailableException(
        `Failed to connect to the Redis server: ${error.message}`,
      );
    }
  }

  // Cleanup method to remove inactive tenant connections
  async closeTenantConnection(subdomain: string): Promise<void> {
    if (this.tenantConnections.has(subdomain)) {
      const connection = await this.getCachedTenantConnection(subdomain);
      if (connection) {
        this.logger.log(`Closing connections for tenant: ${subdomain}`);

        // Close database connection if it exists
        if (connection.dataSource) {
          try {
            await connection.dataSource.destroy();
            this.logger.debug(
              `Database connection closed for tenant: ${subdomain}`,
            );
          } catch (error) {
            this.logger.error(
              `Error closing database connection for tenant ${subdomain}: ${error.message}`,
            );
          }
        }

        // Close Redis connection if it exists
        if (connection.redisClient) {
          try {
            connection.redisClient.disconnect();
            this.logger.debug(
              `Redis connection closed for tenant: ${subdomain}`,
            );
          } catch (error) {
            this.logger.error(
              `Error closing Redis connection for tenant ${subdomain}: ${error.message}`,
            );
          }
        }

        this.tenantConnections.delete(subdomain);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    // close all current connections
    this.logger.log('Cleaning up all tenant connections');
    const tenantSubdomains = [...this.tenantConnections.keys()];

    for (const subdomain of tenantSubdomains) {
      await this.closeTenantConnection(subdomain);
    }

    this.logger.log('All tenant connections cleaned up');
  }
}
