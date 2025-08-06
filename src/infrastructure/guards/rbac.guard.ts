import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../domain/entities/user.entity';
import { Role } from '../../domain/entities/role.entity';
import { Permission } from '../../domain/entities/permission.entity';
import { ResourceScope } from '../../domain/entities/resource-scope.entity';
import { Resource } from '../../domain/entities/resource.entity';
import { Scope } from '../../domain/entities/scope.entity';

export interface RbacMetadata {
  resource: string;
  scope: string;
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(ResourceScope)
    private resourceScopeRepository: Repository<ResourceScope>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rbacMetadata = this.reflector.get<RbacMetadata>(
      'rbac',
      context.getHandler(),
    );

    if (!rbacMetadata) {
      return true; // No RBAC metadata means no permission check required
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new ForbiddenException('Access token required');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      const user = await this.getUserWithRoles(payload.sub, payload.tenant_id);

      if (!user) {
        throw new ForbiddenException('User not found');
      }

      if (user.isSuperAdmin) {
        return true; // Super admin has all permissions
      }

      const hasPermission = await this.checkPermission(
        user,
        rbacMetadata.resource,
        rbacMetadata.scope,
        payload.tenant_id,
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `Insufficient permissions: ${rbacMetadata.resource}:${rbacMetadata.scope}`,
        );
      }

      // Add user to request for use in controllers
      request.user = user;
      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException('Invalid token');
    }
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private async getUserWithRoles(
    userId: string,
    tenantId: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId, tenant_id: tenantId },
      relations: ['roles', 'roles.permissions', 'roles.permissions.resourceScope'],
    });
  }

  private async checkPermission(
    user: User,
    resource: string,
    scope: string,
    tenantId: string,
  ): Promise<boolean> {
    // Check if user has any role with the required permission
    for (const role of user.roles) {
      for (const permission of role.permissions) {
        if (
          permission.resourceScope?.resource?.name === resource &&
          permission.resourceScope?.scope?.name === scope &&
          permission.tenant_id === tenantId &&
          permission.isActive
        ) {
          return true;
        }
      }
    }

    return false;
  }
} 