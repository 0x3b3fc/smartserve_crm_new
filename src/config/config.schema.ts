import * as Joi from 'joi';
import * as dotenv from 'dotenv';
import { LevelWithSilentOrString } from 'pino';
// Load environment variables from .env file
dotenv.config();

export type NodeEnvType = 'development' | 'production' | 'test';

interface IEnv {
  PORT: number;
  NODE_ENV: NodeEnvType;

  // Logging configuration
  LOG_LEVEL: LevelWithSilentOrString;

  // PostgreSQL configuration
  POSTGRES_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_DATABASE: string;

  // Service configuration
  SERVICE_NAME: string;
}

export const configValidationSchema = Joi.object({
  // Application Configuration
  PORT: Joi.number().default(3008),
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug', 'trace').default('debug'),
  SERVICE_NAME: Joi.string().default('crm-saas'),

  // Database Configuration
  POSTGRES_HOST: Joi.string().required(),
  POSTGRES_PORT: Joi.number().default(5432),
  POSTGRES_USER: Joi.string().required(),
  POSTGRES_PASSWORD: Joi.string().required(),
  POSTGRES_DATABASE: Joi.string().required(),

  // JWT Configuration
  JWT_SECRET: Joi.string().required(),
  JWT_REFRESH_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  // Redis Configuration
  REDIS_HOST: Joi.string().default('redis-stack'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().default('waer'),
  REDIS_DB: Joi.number().default(0),
  REDIS_PREFIX: Joi.string().default('tenant-crm:'),

  // Rate Limiting
  RATE_LIMIT_TTL: Joi.number().default(60),
  RATE_LIMIT_LIMIT: Joi.number().default(100),

  // Swagger Configuration
  SWAGGER_TITLE: Joi.string().default('CRM SaaS API'),
  SWAGGER_DESCRIPTION: Joi.string().default('Multi-tenant CRM SaaS Backend API'),
  SWAGGER_VERSION: Joi.string().default('1.0.0'),
});

export interface AppConfig {
  PORT: number;
  NODE_ENV: 'development' | 'production' | 'test';
  LOG_LEVEL: string;
  SERVICE_NAME: string;
  POSTGRES_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_DATABASE: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_PASSWORD: string;
  REDIS_DB: number;
  REDIS_PREFIX: string;
  RATE_LIMIT_TTL: number;
  RATE_LIMIT_LIMIT: number;
  SWAGGER_TITLE: string;
  SWAGGER_DESCRIPTION: string;
  SWAGGER_VERSION: string;
}

export const AppConfig: AppConfig = {
  PORT: parseInt(process.env.PORT || '3008', 10),
  NODE_ENV: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'debug',
  SERVICE_NAME: process.env.SERVICE_NAME || 'crm-saas',
  POSTGRES_HOST: process.env.POSTGRES_HOST!,
  POSTGRES_PORT: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  POSTGRES_USER: process.env.POSTGRES_USER!,
  POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD!,
  POSTGRES_DATABASE: process.env.POSTGRES_DATABASE!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  REDIS_HOST: process.env.REDIS_HOST || 'redis-stack',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || 'waer',
  REDIS_DB: parseInt(process.env.REDIS_DB || '0', 10),
  REDIS_PREFIX: process.env.REDIS_PREFIX || 'tenant-crm:',
  RATE_LIMIT_TTL: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
  RATE_LIMIT_LIMIT: parseInt(process.env.RATE_LIMIT_LIMIT || '100', 10),
  SWAGGER_TITLE: process.env.SWAGGER_TITLE || 'CRM SaaS API',
  SWAGGER_DESCRIPTION: process.env.SWAGGER_DESCRIPTION || 'Multi-tenant CRM SaaS Backend API',
  SWAGGER_VERSION: process.env.SWAGGER_VERSION || '1.0.0',
};
