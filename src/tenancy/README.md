# Tenant Manager

A powerful multi-tenant connection manager for microservices built with NestJS.

## Features

- Automatic tenant detection from HTTP requests, RabbitMQ messages, and more
- Dynamic database and Redis connections per tenant
- Connection pooling and reuse
- Graceful connection handling
- Support for multiple data sources
- TypeScript decorators for easy tenant-aware services
- Built-in tenant middleware for Express

## Installation

```bash
npm install @your-org/tenant-manager
```

## Quick Start

### 1. Import the module in your app

```typescript
import { Module } from '@nestjs/common';
import { TenancyModule } from '@your-org/tenant-manager';
import { DataSource } from 'typeorm';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { Toy } from './toys/entities/toy.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TenancyModule.forRoot(
      {
        serviceName: 'my-service',
        entities: [Toy], // These will be used for tenant databases
        databaseConfig: {
          NODE_ENV: process.env.NODE_ENV
        },
        redisConfig: {
          NODE_ENV: process.env.NODE_ENV
        },
      },
        host: process.env.POSTGRES_HOST,
        port: parseInt(process.env.POSTGRES_PORT, 10),
        username: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB,
    ),
    // Your other modules
  ],
})
export class AppModule {}
```

### 2. Set up the tenant middleware for HTTP applications

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TenantContextMiddleware } from '@your-org/tenant-manager';

@Module({})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantContextMiddleware)
      .forRoutes('*');
  }
}
```

### 3. Use the tenant-aware decorators in your services

```typescript
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  InjectTenantConnection,
  InjectTenantRedis
} from '@your-org/tenant-manager';
import Redis from 'ioredis';
import { Toy } from './entities/toy.entity';

@Injectable()
export class ToysService {
  constructor(
    @InjectTenantConnection() private readonly dataSource: DataSource,
    @InjectTenantRedis() private readonly redis: Redis,
  ) {}

  async findAll(): Promise<Toy[]> {
    const repository = this.dataSource.getRepository(Toy);
    return repository.find();
  }
}
```

## Required Database Schema

The tenant manager expects your admin database to have a `tenants` table with the following schema:

```sql
CREATE TABLE tenants (
  id SERIAL PRIMARY KEY,
  subdomain VARCHAR(50) NOT NULL UNIQUE,
  service VARCHAR(50) NOT NULL,
  status INTEGER NOT NULL DEFAULT 1,
  db_name VARCHAR(100) NOT NULL,
  db_user VARCHAR(100) NOT NULL,
  db_password VARCHAR(100) NOT NULL,
  db_host VARCHAR(100) NOT NULL,
  db_port INTEGER NOT NULL,
  db_version INTEGER NOT NULL DEFAULT 0,
  redis_host VARCHAR(100) NOT NULL,
  redis_port INTEGER NOT NULL,
  redis_password VARCHAR(100),
  redis_db INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tenant_subdomain_service ON tenants(subdomain, service);
```

## API Reference

### TenancyModule

- `forRoot(options, dataSource)`: Configure the tenancy module
- `forRequestScope(options)`: Add request-scoped providers

### Decorators

- `@InjectTenantConnection()`: Inject the current tenant's database connection
- `@InjectTenantRedis()`: Inject the current tenant's Redis client
- `@InjectCurrentCorporate()`: Inject the current tenant's metadata

### Services

- `TenantManagerService`: Core service for managing tenant connections

### Middleware

- `TenantContextMiddleware`: Extract tenant information from HTTP requests

## License

MIT
