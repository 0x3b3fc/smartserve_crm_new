import { DataSource } from 'typeorm';
import { createDataSource } from '../data-source';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

// Import entities
import { User, UserStatus } from '../../../domain/entities/user.entity';
import { Role } from '../../../domain/entities/role.entity';
import { Resource } from '../../../domain/entities/resource.entity';
import { Scope } from '../../../domain/entities/scope.entity';
import { ResourceScope } from '../../../domain/entities/resource-scope.entity';
import { Permission } from '../../../domain/entities/permission.entity';
import { UserRole } from '../../../domain/entities/user-role.entity';

async function runSeeds() {
  const configService = new ConfigService();
  const dataSource = createDataSource(configService);

  try {
    await dataSource.initialize();
    console.log('✅ Database connection established');

    // Default tenant ID for seeding
    const defaultTenantId = 'default-tenant-' + uuidv4();

    // Create default resources
    console.log('🌱 Creating default resources...');
    const resources = await createDefaultResources(dataSource, defaultTenantId);

    // Create default scopes
    console.log('🌱 Creating default scopes...');
    const scopes = await createDefaultScopes(dataSource, defaultTenantId);

    // Create resource-scope mappings
    console.log('🌱 Creating resource-scope mappings...');
    const resourceScopes = await createResourceScopes(dataSource, resources, scopes, defaultTenantId);

    // Create default roles
    console.log('🌱 Creating default roles...');
    const roles = await createDefaultRoles(dataSource, defaultTenantId);

    // Create permissions for roles
    console.log('🌱 Creating permissions...');
    await createPermissions(dataSource, roles, resourceScopes, defaultTenantId);

    // Create super admin user
    console.log('🌱 Creating super admin user...');
    await createSuperAdmin(dataSource, defaultTenantId);

    console.log('✅ Database seeding completed successfully!');
    console.log(`📧 Super Admin Email: admin@example.com`);
    console.log(`🔑 Super Admin Password: admin123`);
    console.log(`🏢 Tenant ID: ${defaultTenantId}`);

  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  } finally {
    await dataSource.destroy();
  }
}

async function createDefaultResources(dataSource: DataSource, tenantId: string): Promise<Resource[]> {
  const resourceRepository = dataSource.getRepository(Resource);

  const defaultResources = [
    { name: 'user', description: 'User management' },
    { name: 'role', description: 'Role management' },
    { name: 'permission', description: 'Permission management' },
    { name: 'contact', description: 'Contact management' },
    { name: 'ticket', description: 'Ticket management' },
    { name: 'campaign', description: 'Campaign management' },
    { name: 'call-log', description: 'Call log management' },
    { name: 'auth', description: 'Authentication' },
  ];

  const resources: Resource[] = [];
  for (const resourceData of defaultResources) {
    let resource = await resourceRepository.findOne({ where: { name: resourceData.name } });
    if (!resource) {
      resource = resourceRepository.create(resourceData);
      await resourceRepository.save(resource);
    }
    resources.push(resource);
  }

  return resources;
}

async function createDefaultScopes(dataSource: DataSource, tenantId: string): Promise<Scope[]> {
  const scopeRepository = dataSource.getRepository(Scope);

  const defaultScopes = [
    { name: 'list', description: 'List/view all records' },
    { name: 'create', description: 'Create new records' },
    { name: 'read', description: 'Read/view specific record' },
    { name: 'update', description: 'Update existing records' },
    { name: 'delete', description: 'Delete records' },
    { name: 'assign', description: 'Assign records to users' },
    { name: 'export', description: 'Export data' },
    { name: 'import', description: 'Import data' },
    { name: 'logout', description: 'User logout' },
  ];

  const scopes: Scope[] = [];
  for (const scopeData of defaultScopes) {
    let scope = await scopeRepository.findOne({ where: { name: scopeData.name } });
    if (!scope) {
      scope = scopeRepository.create(scopeData);
      await scopeRepository.save(scope);
    }
    scopes.push(scope);
  }

  return scopes;
}

async function createResourceScopes(
  dataSource: DataSource,
  resources: Resource[],
  scopes: Scope[],
  tenantId: string,
): Promise<ResourceScope[]> {
  const resourceScopeRepository = dataSource.getRepository(ResourceScope);

  const resourceScopeMappings = [
    // User resource scopes
    { resource: 'user', scopes: ['list', 'create', 'read', 'update', 'delete', 'assign'] },
    // Role resource scopes
    { resource: 'role', scopes: ['list', 'create', 'read', 'update', 'delete'] },
    // Permission resource scopes
    { resource: 'permission', scopes: ['list', 'create', 'read', 'update', 'delete'] },
    // Contact resource scopes
    { resource: 'contact', scopes: ['list', 'create', 'read', 'update', 'delete', 'export', 'import'] },
    // Ticket resource scopes
    { resource: 'ticket', scopes: ['list', 'create', 'read', 'update', 'delete', 'assign'] },
    // Campaign resource scopes
    { resource: 'campaign', scopes: ['list', 'create', 'read', 'update', 'delete', 'assign'] },
    // Call log resource scopes
    { resource: 'call-log', scopes: ['list', 'create', 'read', 'update', 'delete'] },
    // Auth resource scopes
    { resource: 'auth', scopes: ['logout'] },
  ];

  const resourceScopes: ResourceScope[] = [];
  for (const mapping of resourceScopeMappings) {
    const resource = resources.find(r => r.name === mapping.resource);
    if (!resource) continue;

    for (const scopeName of mapping.scopes) {
      const scope = scopes.find(s => s.name === scopeName);
      if (!scope) continue;

      let resourceScope = await resourceScopeRepository.findOne({
        where: { resource_id: resource.id, scope_id: scope.id },
      });

      if (!resourceScope) {
        resourceScope = resourceScopeRepository.create({
          resource_id: resource.id,
          scope_id: scope.id,
        });
        await resourceScopeRepository.save(resourceScope);
      }

      resourceScopes.push(resourceScope);
    }
  }

  return resourceScopes;
}

async function createDefaultRoles(dataSource: DataSource, tenantId: string): Promise<Role[]> {
  const roleRepository = dataSource.getRepository(Role);

  const defaultRoles = [
    { name: 'Super Admin', description: 'Full system access', isSystem: true },
    { name: 'Admin', description: 'Administrative access', isSystem: true },
    { name: 'Manager', description: 'Management access', isSystem: true },
    { name: 'Agent', description: 'Standard agent access', isSystem: true },
    { name: 'Viewer', description: 'Read-only access', isSystem: true },
  ];

  const roles: Role[] = [];
  for (const roleData of defaultRoles) {
    let role = await roleRepository.findOne({
      where: { name: roleData.name, tenant_id: tenantId },
    });

    if (!role) {
      role = roleRepository.create({
        ...roleData,
        tenant_id: tenantId,
      });
      await roleRepository.save(role);
    }
    roles.push(role);
  }

  return roles;
}

async function createPermissions(
  dataSource: DataSource,
  roles: Role[],
  resourceScopes: ResourceScope[],
  tenantId: string,
): Promise<void> {
  const permissionRepository = dataSource.getRepository(Permission);

  // Super Admin gets all permissions
  const superAdminRole = roles.find(r => r.name === 'Super Admin');
  if (superAdminRole) {
    for (const resourceScope of resourceScopes) {
      let permission = await permissionRepository.findOne({
        where: {
          role_id: superAdminRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        },
      });

      if (!permission) {
        permission = permissionRepository.create({
          role_id: superAdminRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        });
        await permissionRepository.save(permission);
      }
    }
  }

  // Admin gets most permissions except user management
  const adminRole = roles.find(r => r.name === 'Admin');
  if (adminRole) {
    const adminResourceScopes = resourceScopes.filter(rs => 
      rs.resource?.name !== 'user' && rs.resource?.name !== 'role' && rs.resource?.name !== 'permission'
    );

    for (const resourceScope of adminResourceScopes) {
      let permission = await permissionRepository.findOne({
        where: {
          role_id: adminRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        },
      });

      if (!permission) {
        permission = permissionRepository.create({
          role_id: adminRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        });
        await permissionRepository.save(permission);
      }
    }
  }

  // Manager gets contact, ticket, campaign, and call-log permissions
  const managerRole = roles.find(r => r.name === 'Manager');
  if (managerRole) {
    const managerResourceScopes = resourceScopes.filter(rs => 
      ['contact', 'ticket', 'campaign', 'call-log'].includes(rs.resource?.name || '')
    );

    for (const resourceScope of managerResourceScopes) {
      let permission = await permissionRepository.findOne({
        where: {
          role_id: managerRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        },
      });

      if (!permission) {
        permission = permissionRepository.create({
          role_id: managerRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        });
        await permissionRepository.save(permission);
      }
    }
  }

  // Agent gets basic contact and ticket permissions
  const agentRole = roles.find(r => r.name === 'Agent');
  if (agentRole) {
    const agentResourceScopes = resourceScopes.filter(rs => 
      ['contact', 'ticket'].includes(rs.resource?.name || '') && 
      ['list', 'read', 'update'].includes(rs.scope?.name || '')
    );

    for (const resourceScope of agentResourceScopes) {
      let permission = await permissionRepository.findOne({
        where: {
          role_id: agentRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        },
      });

      if (!permission) {
        permission = permissionRepository.create({
          role_id: agentRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        });
        await permissionRepository.save(permission);
      }
    }
  }

  // Viewer gets read-only permissions
  const viewerRole = roles.find(r => r.name === 'Viewer');
  if (viewerRole) {
    const viewerResourceScopes = resourceScopes.filter(rs => 
      ['list', 'read'].includes(rs.scope?.name || '')
    );

    for (const resourceScope of viewerResourceScopes) {
      let permission = await permissionRepository.findOne({
        where: {
          role_id: viewerRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        },
      });

      if (!permission) {
        permission = permissionRepository.create({
          role_id: viewerRole.id,
          resource_scope_id: resourceScope.id,
          tenant_id: tenantId,
        });
        await permissionRepository.save(permission);
      }
    }
  }
}

async function createSuperAdmin(dataSource: DataSource, tenantId: string): Promise<void> {
  const userRepository = dataSource.getRepository(User);
  const roleRepository = dataSource.getRepository(Role);
  const userRoleRepository = dataSource.getRepository(UserRole);

  // Check if super admin already exists
  const existingSuperAdmin = await userRepository.findOne({
    where: { email: 'admin@example.com', tenant_id: tenantId },
  });

  if (existingSuperAdmin) {
    console.log('Super admin already exists, skipping creation');
    return;
  }

  // Create super admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const superAdmin = userRepository.create({
    email: 'admin@example.com',
    password: hashedPassword,
    firstName: 'Super',
    lastName: 'Admin',
    status: UserStatus.ACTIVE,
    isSuperAdmin: true,
    isEmailVerified: true,
    tenant_id: tenantId,
  });

  const savedSuperAdmin = await userRepository.save(superAdmin);

  // Assign super admin role
  const superAdminRole = await roleRepository.findOne({
    where: { name: 'Super Admin', tenant_id: tenantId },
  });

  if (superAdminRole) {
    const userRole = userRoleRepository.create({
      user_id: savedSuperAdmin.id,
      role_id: superAdminRole.id,
      tenant_id: tenantId,
    });
    await userRoleRepository.save(userRole);
  }
}

// Run the seeds if this file is executed directly
if (require.main === module) {
  runSeeds()
    .then(() => {
      console.log('✅ Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

export { runSeeds }; 