/**
 * Interface for tenant/corporate information received from the database
 */
export interface ICorporateFromDatabase {
  id: number;
  subdomain: string;
  service: string;
  db_host: string;
  db_port: number;
  db_name: string;
  db_user: string;
  db_password: string;
  db_version: number;
  status: number;

  redis_host: string;
  redis_port: number;
  redis_password: string;
  redis_db: number;
}

/**
 * Interface for tenant/corporate information injected into the request
 * Contains only the essential information needed by services
 */
export interface ICorporateRequest {
  id: number;
  subdomain: string;
  dbVersion: number;
}

/**
 * Enum for available database types
 */
export enum DatabaseType {
  POSTGRES = 'postgres',
  REDIS = 'redis',
}

/**
 * Configuration for the tenant manager module
 */
export interface TenantManagerOptions {
  /**
   * Name of the service using the tenant manager
   */
  serviceName: string;

  /**
   * Name of the environment (e.g., development, production)
   */
  NODE_ENV: string;

  /**
   * Entity classes for tenant databases
   */
  entities: any[];

  /**
   * Array of database types to be used by the service
   * If not provided, both database types will be used by default
   */
  databases?: DatabaseType[];

  /**
   * Optional configuration for tenant databases
   */
  databaseConfig?: any;

  /**
   * Optional configuration for tenant Redis
   */
  redisConfig?: any;

  /**
   * Additional metadata about the service
   * This will be stored in the services table
   */
  metadata?: Record<string, any>;
}
