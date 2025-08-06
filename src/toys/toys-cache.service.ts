import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { InjectTenantRedis } from '../tenancy/common/decorators/tenant-redis.decorator';
import { Toy } from './entities/toy.entity';

@Injectable()
export class ToysCacheService {
  private readonly logger = new Logger(ToysCacheService.name);
  private readonly TTL = 60 * 60; // 1 hour in seconds

  constructor(@InjectTenantRedis() private readonly redis: Redis) {}

  /**
   * Cache a toy by ID
   */
  async cacheToy(toy: Toy): Promise<void> {
    try {
      await this.redis.set(
        `toy:${toy.id}`,
        JSON.stringify(toy),
        'EX',
        this.TTL,
      );
      this.logger.debug(`Cached toy with ID ${toy.id}`);
    } catch (error) {
      this.logger.error(`Failed to cache toy: ${error.message}`);
    }
  }

  /**
   * Get a toy from cache by ID
   */
  async getCachedToy(id: number): Promise<Toy | null> {
    try {
      const cachedToy = await this.redis.get(`toy:${id}`);
      if (cachedToy) {
        this.logger.debug(`Cache hit for toy with ID ${id}`);
        return JSON.parse(cachedToy);
      }
      this.logger.debug(`Cache miss for toy with ID ${id}`);
      return null;
    } catch (error) {
      this.logger.error(`Failed to get toy from cache: ${error.message}`);
      return null;
    }
  }

  /**
   * Remove a toy from cache
   */
  async invalidateToyCache(id: number): Promise<void> {
    try {
      await this.redis.del(`toy:${id}`);
      this.logger.debug(`Invalidated cache for toy with ID ${id}`);
    } catch (error) {
      this.logger.error(`Failed to invalidate toy cache: ${error.message}`);
    }
  }

  /**
   * Cache a list of toys by category
   */
  async cacheToysByCategory(category: string, toys: Toy[]): Promise<void> {
    try {
      await this.redis.set(
        `toys:category:${category}`,
        JSON.stringify(toys),
        'EX',
        this.TTL,
      );
      this.logger.debug(`Cached ${toys.length} toys for category ${category}`);
    } catch (error) {
      this.logger.error(`Failed to cache toys by category: ${error.message}`);
    }
  }

  /**
   * Get toys by category from cache
   */
  async getCachedToysByCategory(category: string): Promise<Toy[] | null> {
    try {
      const cachedToys = await this.redis.get(`toys:category:${category}`);
      if (cachedToys) {
        this.logger.debug(`Cache hit for toys in category ${category}`);
        return JSON.parse(cachedToys);
      }
      this.logger.debug(`Cache miss for toys in category ${category}`);
      return null;
    } catch (error) {
      this.logger.error(`Failed to get toys from cache: ${error.message}`);
      return null;
    }
  }

  /**
   * Invalidate category cache when toys are updated
   */
  async invalidateCategoryCache(category: string): Promise<void> {
    try {
      await this.redis.del(`toys:category:${category}`);
    } catch (error) {
      this.logger.error(
        `Failed to invalidate category cache: ${error.message}`,
      );
    }
  }

  /**
   * Store inventory statistics in cache
   */
  async cacheInventoryStats(stats: any): Promise<void> {
    try {
      await this.redis.set(
        'toys:stats:inventory',
        JSON.stringify(stats),
        'EX',
        this.TTL,
      );
      this.logger.debug('Cached inventory statistics');
    } catch (error) {
      this.logger.error(`Failed to cache inventory stats: ${error.message}`);
    }
  }

  /**
   * Get inventory statistics from cache
   */
  async getCachedInventoryStats(): Promise<any | null> {
    try {
      const cachedStats = await this.redis.get('toys:stats:inventory');
      if (cachedStats) {
        this.logger.debug('Cache hit for inventory statistics');
        return JSON.parse(cachedStats);
      }
      this.logger.debug('Cache miss for inventory statistics');
      return null;
    } catch (error) {
      this.logger.error(
        `Failed to get inventory stats from cache: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Clear all toys cache for current tenant
   */
  async clearAllToysCache(): Promise<void> {
    try {
      // Get all keys with the pattern "toy*"
      const keys = await this.redis.keys('toy*');
      if (keys.length > 0) {
        await this.redis.del(...keys);
        this.logger.debug(`Cleared ${keys.length} keys from toys cache`);
      }
    } catch (error) {
      this.logger.error(`Failed to clear toys cache: ${error.message}`);
    }
  }
}
