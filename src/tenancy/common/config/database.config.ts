import { DataSourceOptions } from 'typeorm';

// Define configuration interfaces to avoid external dependencies
export interface DatabaseConfig {
  NODE_ENV?: string;
  POSTGRES_HOST?: string;
  POSTGRES_PORT?: number;
  POSTGRES_USER?: string;
  POSTGRES_PASSWORD?: string;
  POSTGRES_DATABASE?: string;
}

// Shared PostgreSQL options
export const createSharedPostgresOrmOptions = (
  config?: DatabaseConfig,
): Partial<DataSourceOptions> => ({
  type: 'postgres',
  logging: config?.NODE_ENV === 'development' ? false : false,
  synchronize: false,
  migrations: [`${__dirname}/../**/migrations/*{.ts,.js}`],
});

// PostgreSQL options for master database - can be used by the main app
export const createPostgresMasterOptions = (
  config: DatabaseConfig,
): DataSourceOptions => ({
  type: 'postgres',
  host: config.POSTGRES_HOST,
  port: config.POSTGRES_PORT,
  username: config.POSTGRES_USER,
  password: config.POSTGRES_PASSWORD,
  database: config.POSTGRES_DATABASE,
  logging: config.NODE_ENV === 'development' ? true : false,
  synchronize: false,
  entities: [__dirname + '/../**/*.entity.{js,ts}'],
  migrations: [`${__dirname}/../**/migrations/*{.ts,.js}`],
});
