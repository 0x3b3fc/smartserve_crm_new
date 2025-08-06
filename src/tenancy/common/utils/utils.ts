import { GoneException } from '@nestjs/common';
import {
  EventEmitterConstantName,
  HTTP,
} from '../constant/request-type-constants';
import Redis from 'ioredis';
import { ICorporateRequest } from '../interfaces/Corporate-request.interface';
import { DataSource } from 'typeorm';

/**
 * Enum for all possible sources of subdomain information
 */
export enum subDomainSourceEnum {
  /**
   * Subdomain from HTTP request
   */
  HTTP = 'HTTP',

  /**
   * Subdomain from RabbitMQ message
   */
  RMQ = 'RMQ',

  /**
   * Subdomain from background job
   */
  JOB = 'JOB',

  /**
   * Subdomain from event emitter
   */
  EVENTEMITTER = 'EVENTEMITTER',
}

/**
 * Interface for subdomain source information
 */
export interface subDomainSource {
  /**
   * Source of the subdomain information
   */
  source: subDomainSourceEnum;

  /**
   * The subdomain string
   */
  subdomain: string;
}

/**
 * Interface for cached connection data
 */
export interface CachedData {
  /**
   * TypeORM data source - can be null if database is disabled
   */
  dataSource: DataSource | null;

  /**
   * Redis client instance - can be null if Redis is disabled
   */
  redisClient: Redis | null;

  /**
   * Corporate/tenant data - always available
   */
  corporateData: ICorporateRequest;
}

export function extractSubdomain(request: any): subDomainSource {
  // Check if the request is already a subDomainSource object
  if (
    typeof request === 'object' &&
    request !== null &&
    'source' in request &&
    'subdomain' in request &&
    Object.values(subDomainSourceEnum).includes(
      request.source as subDomainSourceEnum,
    )
  ) {
    return request as subDomainSource;
  }

  // if (request.constructor.name === RabbitMQ) {
  //   return {
  //     source: subDomainSourceEnum.RMQ,
  //     subdomain: request?.data[DBIdentifierRMQ] || ANY_CORPORATE_SUBDOMAIN,
  //   };
  // } else

  if (request.constructor.name === HTTP) {
    let subdomain = request.headers.host.split('.')[0];
    return {
      source: subDomainSourceEnum.HTTP,
      subdomain: subdomain,
    };
  } else if (
    request.constructor.name === EventEmitterConstantName ||
    request?.payload.constructor.name === EventEmitterConstantName
  ) {
    // Handle the new EventEmitterContext object which contains the subdomain directly
    return {
      source: subDomainSourceEnum.EVENTEMITTER,
      subdomain: request?.payload?.subdomain ?? request?.subdomain,
    };
  }

  throw new GoneException('Invalid Request');
}
