# Multi-Tenant CRM SaaS Backend

A comprehensive, enterprise-grade multi-tenant CRM SaaS backend built with NestJS, TypeORM, and PostgreSQL, featuring a robust Role-Based Access Control (RBAC) system.

## 🚀 Features

### Core Features

- **Multi-Tenant Architecture**: Complete tenant isolation with tenant-specific data
- **Role-Based Access Control (RBAC)**: Keycloak-style authorization model
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **RESTful API**: Comprehensive CRUD operations for all entities
- **Swagger Documentation**: Interactive API documentation
- **Rate Limiting**: Built-in request throttling
- **Validation**: Request/response validation with class-validator
- **Logging**: Structured logging with Pino

### CRM Features

- **Contact Management**: Full contact lifecycle management
- **Ticket System**: Support ticket tracking and management
- **Campaign Management**: Marketing campaign organization
- **Call Logging**: Track and manage call activities
- **User Management**: Complete user administration
- **Role Management**: Flexible role assignment system

### RBAC System

- **Resources**: Define system resources (user, contact, ticket, etc.)
- **Scopes**: Define actions (list, create, read, update, delete, assign, etc.)
- **ResourceScope**: Map resources to available scopes
- **Permissions**: Assign resource-scope combinations to roles
- **UserRole**: Assign roles to users
- **Permission Guards**: Automatic permission checking on all endpoints

## 🏗️ Architecture

The project follows Clean/Hexagonal Architecture with clear separation of concerns:

bash```
src/
├── domain/                 # Domain layer (entities, business rules)
│   └── entities/          # TypeORM entities
├── application/           # Application layer (use cases, DTOs)
│   ├── controllers/       # REST API controllers
│   ├── services/         # Business logic services
│   ├── dto/             # Data Transfer Objects
│   └── modules/         # NestJS modules
├── infrastructure/       # Infrastructure layer (database, external services)
│   ├── database/        # Database configuration and migrations
│   ├── guards/          # Authentication and authorization guards
│   ├── decorators/      # Custom decorators
│   └── strategies/      # Passport strategies
└── config/              # Configuration management
bash```

## 🛠️ Technology Stack

- **Framework**: NestJS (Node.js)
- **Language**: TypeScript
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with Passport.js
- **Validation**: class-validator & class-transformer
- **Documentation**: Swagger/OpenAPI
- **Logging**: Pino
- **Testing**: Jest
- **Containerization**: Docker & Docker Compose

## 📋 Prerequisites

- Node.js v18+
- PostgreSQL 12+
- Redis (optional, for caching)
- Docker & Docker Compose (for containerized setup)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd crm-saas-backend
npm install
```

### 2. Environment Configuration

Copy the environment file and configure it:

```bash
cp .env.example .env
```

Update the `.env` file with your configuration:

```env
# Application Configuration
PORT=3008
NODE_ENV=development
LOG_LEVEL=debug
SERVICE_NAME=crm-saas

# Database Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DATABASE=crm_saas

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-jwt-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis Configuration (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
REDIS_PREFIX=tenant-crm:
```

### 3. Database Setup

#### Option A: Docker Compose (Recommended)

```bash
# Start infrastructure services
docker-compose -f infra/docker-compose.infra.yaml up -d

# Start the application
docker-compose up -d
```

#### Option B: Local Setup

1. Create PostgreSQL database:
sql```sql
CREATE DATABASE crm_saas;
sql```

2. Run the application:
bash```bash
npm run start:dev
bash```

### 4. Database Seeding

Initialize the database with default data:

```bash
npm run seed
```

This will create:

- Default resources and scopes
- Predefined roles (Super Admin, Admin, Manager, Agent, Viewer)
- Permission mappings
- Super admin user ([admin@example.com](mailto:admin@example.com) / admin123)

### 5. Access the Application

- **API**: <http://localhost:3008/api>
- **Swagger Documentation**: <http://localhost:3008/api/docs>
- **Health Check**: <http://localhost:3008/api/health>

## 🔐 Authentication & Authorization

### Login

```bash
curl -X POST http://localhost:3008/api/auth/login \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: your-tenant-id" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123"
  }'
```

### Using the API

Include the JWT token in the Authorization header:

```bash
curl -X GET http://localhost:3008/api/contacts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "x-tenant-id: your-tenant-id"
```

## 📊 RBAC System

### Resources

- `user`: User management
- `role`: Role management
- `permission`: Permission management
- `contact`: Contact management
- `ticket`: Ticket management
- `campaign`: Campaign management
- `call-log`: Call log management
- `auth`: Authentication

### Scopes

- `list`: List/view all records
- `create`: Create new records
- `read`: Read/view specific record
- `update`: Update existing records
- `delete`: Delete records
- `assign`: Assign records to users
- `export`: Export data
- `import`: Import data
- `logout`: User logout

### Default Roles

1. **Super Admin**: Full system access
2. **Admin**: Administrative access (no user/role management)
3. **Manager**: Contact, ticket, campaign, and call-log management
4. **Agent**: Basic contact and ticket operations
5. **Viewer**: Read-only access

## 📚 API Documentation

### Available Endpoints

#### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

#### Contacts

- `GET /api/contacts` - List contacts (with filters)
- `POST /api/contacts` - Create contact
- `GET /api/contacts/:id` - Get contact by ID
- `PATCH /api/contacts/:id` - Update contact
- `DELETE /api/contacts/:id` - Delete contact
- `GET /api/contacts/stats` - Get contact statistics

#### Users (RBAC protected)

- `GET /api/users` - List users
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user by ID
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

#### Roles (RBAC protected)

- `GET /api/roles` - List roles
- `POST /api/roles` - Create role
- `GET /api/roles/:id` - Get role by ID
- `PATCH /api/roles/:id` - Update role
- `DELETE /api/roles/:id` - Delete role

### Query Parameters

Most list endpoints support:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `search`: Search term
- Status/enum filters specific to each entity

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🐳 Docker

### Development

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production

```bash
# Build production image
docker build -t crm-saas-backend .

# Run with production environment
docker run -p 3008:3008 --env-file .env.production crm-saas-backend
```

## 📝 Database Migrations

```bash
# Generate migration
npm run migration:generate -- src/infrastructure/database/migrations/MigrationName

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

## 🔧 Development

### Project Structure

bash```
src/
├── domain/entities/           # TypeORM entities
├── application/
│   ├── controllers/          # REST API controllers
│   ├── services/            # Business logic
│   ├── dto/                 # Data Transfer Objects
│   └── modules/             # NestJS modules
├── infrastructure/
│   ├── database/            # Database configuration
│   ├── guards/              # Authentication guards
│   ├── decorators/          # Custom decorators
│   └── strategies/          # Passport strategies
└── config/                  # Configuration
bash```

### Adding New Features

1. **Create Entity**: Add to `src/domain/entities/`
2. **Create DTOs**: Add to `src/application/dto/`
3. **Create Service**: Add to `src/application/services/`
4. **Create Controller**: Add to `src/application/controllers/`
5. **Create Module**: Add to `src/application/modules/`
6. **Add RBAC**: Update resources, scopes, and permissions
7. **Update App Module**: Import new module

### RBAC Integration

To protect a controller method:

```typescript
@Get()
@Rbac('contact', 'list')
async findAll() {
  // Method implementation
}
```

## 🚨 Security Considerations

- All passwords are hashed using bcrypt
- JWT tokens have configurable expiration
- Rate limiting prevents abuse
- Input validation on all endpoints
- RBAC ensures proper access control
- CORS configured for security
- Environment variables for sensitive data

## 📈 Monitoring & Logging

- Structured logging with Pino
- Request/response logging
- Error tracking
- Performance monitoring
- Health check endpoints

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the API documentation at `/api/docs`
- Review the logs for debugging information

## 🔄 Changelog

### v1.0.0

- Initial release
- Multi-tenant CRM system
- RBAC implementation
- Complete API documentation
- Docker support
- Database seeding
