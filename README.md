# 🚀 CRM SaaS Backend Platform

A comprehensive, production-ready multi-tenant CRM SaaS backend built with **NestJS**, **PostgreSQL**, and **Redis**. Features enterprise-grade **RBAC**, **multi-tenancy**, **VoIP integration**, and **real-time capabilities**.

## 🎯 Features

### 🔐 **Authentication & Authorization**
- **JWT-based authentication** with access & refresh tokens
- **Multi-Factor Authentication (MFA)** - TOTP, SMS, Email
- **Keycloak-style RBAC** with Resources, Scopes, and Permissions
- **Organization-based multi-tenancy**
- **Session management** with Redis
- **Password policies** and secure password reset

### 👥 **User & Organization Management**
- **Multi-tenant user management**
- **Role-based access control**
- **Organization isolation**
- **User preferences** and settings
- **Audit logging** for all user actions

### 📞 **CRM Core Features**
- **Contact management** with custom fields
- **Campaign management** with assignments
- **Ticket system** with SLA tracking
- **VoIP call integration** with Jambonz/SIP
- **Call logging** and analytics
- **Bulk import/export** capabilities

### 🔔 **Notifications & Communication**
- **Multi-channel notifications** (Email, SMS, Push)
- **WebSocket support** for real-time updates
- **Template-based messaging**
- **Delivery tracking** and status

### 📊 **Analytics & Reporting**
- **Agent performance metrics**
- **Call analytics** and outcomes
- **Engagement scoring**
- **Custom reports** and dashboards
- **Data export** capabilities

### ⚙️ **System Features**
- **Rate limiting** and throttling
- **File upload** and storage
- **Health checks** and monitoring
- **Docker** and **Docker Compose** support
- **Comprehensive API documentation** with Swagger

## 🏗️ Architecture

### **Clean Architecture Layers**
```
src/
├── auth/                 # Authentication & Authorization
├── users/               # User management
├── organizations/       # Multi-tenant organizations
├── roles/              # RBAC roles
├── permissions/        # RBAC permissions
├── contacts/           # Contact management
├── campaigns/          # Campaign management
├── tickets/            # Ticket system
├── calls/              # VoIP & call management
├── analytics/          # Analytics & reporting
├── settings/           # System settings
├── notifications/      # Notification system
└── shared/             # Shared services & utilities
```

### **Technology Stack**
- **Framework**: NestJS with Express
- **Database**: PostgreSQL with TypeORM
- **Cache**: Redis for sessions and caching
- **Authentication**: JWT + Passport.js
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker & Docker Compose
- **Validation**: class-validator & class-transformer

## 🚀 Quick Start

### **Prerequisites**
- Node.js 18+ 
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

### **1. Clone & Install**
```bash
git clone <repository-url>
cd crm-saas-backend
yarn install
```

### **2. Environment Setup**
```bash
cp .env.example .env
```

Configure your `.env` file:
```env
# Application
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3001

# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DATABASE=crm_saas

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis123
REDIS_DB=0
REDIS_PREFIX=crm:

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# Swagger
SWAGGER_TITLE=CRM SaaS API
SWAGGER_DESCRIPTION=Multi-tenant CRM SaaS Backend API
SWAGGER_VERSION=1.0.0
```

### **3. Database Setup**

#### **Option A: Local PostgreSQL**
```bash
# Create database
createdb crm_saas

# Run migrations
yarn migration:run

# Seed initial data
yarn seed
```

#### **Option B: Docker Compose**
```bash
# Start all services
yarn docker:compose:dev

# Or for production
yarn docker:compose:prod
```

### **4. Start Application**
```bash
# Development
yarn start:dev

# Production
yarn build
yarn start:prod
```

## 📚 API Documentation

Once the application is running, visit:
- **Swagger UI**: http://localhost:3000/api/docs
- **Health Check**: http://localhost:3000/api/health

## 🔐 Authentication

### **Default Super Admin**
After seeding, you can login with:
- **Email**: `admin@example.com`
- **Password**: `Admin123!`

### **JWT Token Usage**
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "Admin123!"
  }'

# Use token in subsequent requests
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🏢 Multi-Tenancy

The system supports **organization-based multi-tenancy**:

```typescript
// Each request includes organization context
@Permissions('contact:view')
async getContacts(@Request() req) {
  const organizationId = req.user.organizationId;
  // Data is automatically filtered by organization
}
```

## 🔒 RBAC System

### **Keycloak-style Authorization**
```typescript
// Define permissions on controller methods
@Permissions('contact:view', 'contact:edit')
async getContact(@Param('id') id: string) {
  // Method implementation
}

// Resources and Scopes
// - Resources: contact, user, campaign, ticket
// - Scopes: view, create, edit, delete, assign
// - Permissions: contact:view, user:create, etc.
```

### **Default Roles**
- **Super Admin**: Full system access
- **Organization Admin**: Organization-level admin
- **Manager**: Team management
- **Agent**: Basic CRM operations
- **User**: Limited access

## 📞 VoIP Integration

### **Call Management**
```typescript
// Initiate outbound call
POST /api/calls/initiate
{
  "contactId": "uuid",
  "phoneNumber": "+1234567890",
  "campaignId": "uuid"
}

// Webhook for call events
POST /api/calls/webhook
{
  "callId": "uuid",
  "status": "answered",
  "duration": 120
}
```

## 🐳 Docker Deployment

### **Development**
```bash
# Start with development tools
yarn docker:compose:dev

# Access services:
# - App: http://localhost:3000
# - pgAdmin: http://localhost:8080
# - Redis Commander: http://localhost:8081
```

### **Production**
```bash
# Production deployment
yarn docker:compose:prod

# With Nginx reverse proxy
docker-compose --profile production up -d
```

## 📊 Monitoring & Health

### **Health Checks**
```bash
# Application health
GET /api/health

# Database health
GET /api/health/database

# Redis health
GET /api/health/redis
```

### **Logging**
- **Structured logging** with context
- **Audit trails** for all operations
- **Performance monitoring**
- **Error tracking** and alerting

## 🔧 Development

### **Available Scripts**
```bash
# Development
yarn start:dev          # Start with hot reload
yarn start:debug        # Start with debugger

# Testing
yarn test               # Run tests
yarn test:watch         # Watch mode
yarn test:cov           # Coverage report
yarn test:e2e           # End-to-end tests

# Database
yarn migration:generate # Generate migration
yarn migration:run      # Run migrations
yarn migration:revert   # Revert migration
yarn seed              # Seed database

# Docker
yarn docker:build       # Build image
yarn docker:compose:up  # Start services
yarn docker:compose:down # Stop services
```

### **Code Quality**
```bash
# Linting
yarn lint

# Formatting
yarn format

# Type checking
yarn build
```

## 🏗️ Project Structure

```
src/
├── auth/                    # Authentication module
│   ├── controllers/        # Auth endpoints
│   ├── services/          # Auth business logic
│   ├── guards/            # JWT & RBAC guards
│   ├── strategies/        # Passport strategies
│   ├── dtos/              # Auth DTOs
│   └── auth.module.ts     # Auth module
├── users/                  # User management
├── organizations/          # Multi-tenant orgs
├── roles/                  # RBAC roles
├── permissions/            # RBAC permissions
├── contacts/               # Contact management
├── campaigns/              # Campaign management
├── tickets/                # Ticket system
├── calls/                  # VoIP integration
├── analytics/              # Analytics & reporting
├── settings/               # System settings
├── notifications/          # Notification system
├── shared/                 # Shared services
│   ├── services/          # Common services
│   ├── guards/            # Shared guards
│   ├── interceptors/      # Shared interceptors
│   ├── decorators/        # Custom decorators
│   └── filters/           # Exception filters
├── config/                 # Configuration
├── main.ts                 # Application entry
└── app.module.ts          # Root module
```

## 🔐 Security Features

- **JWT token rotation**
- **Password hashing** with bcrypt
- **Rate limiting** and throttling
- **CORS protection**
- **Input validation** and sanitization
- **SQL injection prevention**
- **XSS protection**
- **Audit logging**

## 📈 Performance

- **Database indexing** for optimal queries
- **Redis caching** for sessions and data
- **Connection pooling** for database
- **Compression** middleware
- **Response caching** strategies

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [API Docs](http://localhost:3000/api/docs)
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)

## 🚀 Roadmap

- [ ] **Advanced Analytics Dashboard**
- [ ] **Mobile App Support**
- [ ] **Third-party Integrations**
- [ ] **Advanced Workflow Automation**
- [ ] **AI-powered Insights**
- [ ] **Multi-language Support**
- [ ] **Advanced Reporting Engine**

---

**Built with ❤️ using NestJS, PostgreSQL, and Redis**
