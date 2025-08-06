import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { UserRole } from './user-role.entity';
import { Permission } from './permission.entity';

@Entity('roles')
@Index(['name', 'tenant_id'], { unique: true })
@Index(['tenant_id'])
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ default: false })
  isSystem: boolean;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToMany(() => User, (user) => user.roles)
  users: User[];

  @OneToMany(() => UserRole, (userRole) => userRole.role)
  userRoles: UserRole[];

  @OneToMany(() => Permission, (permission) => permission.role)
  permissions: Permission[];

  // Helper methods
  hasPermission(resource: string, scope: string): boolean {
    return this.permissions?.some(
      (permission) =>
        permission.resourceScope.resource.name === resource &&
        permission.resourceScope.scope.name === scope,
    ) || false;
  }

  hasAnyPermission(permissions: Array<{ resource: string; scope: string }>): boolean {
    return permissions.some(({ resource, scope }) => this.hasPermission(resource, scope));
  }
} 