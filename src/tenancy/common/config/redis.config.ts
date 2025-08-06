import { RedisOptions } from 'ioredis';

// Define configuration interfaces to avoid external dependencies
export interface RedisConfig {
  NODE_ENV: string;
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_PASSWORD: string;
  REDIS_DB: number;
  REDIS_PREFIX: string;
}

// Create sharable Redis options
export const createSharedRedisOptions = (
  config?: RedisConfig,
): Partial<RedisOptions> => ({
  lazyConnect: true,
  showFriendlyErrorStack: config?.NODE_ENV === 'development' ? true : false,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
});

// Redis options for master instance - can be used by the main app
export const createRedisMasterOptions = (
  config: RedisConfig,
): RedisOptions => ({
  ...createSharedRedisOptions(config),
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  password: config.REDIS_PASSWORD || undefined,
  db: config.REDIS_DB,
  keyPrefix: config.REDIS_PREFIX,
});
