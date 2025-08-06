import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';

import { Resource } from './resource.entity';
import { Scope } from './scope.entity';
import { RolePermission } from './role-permission.entity';
import { Organization } from '../../organizations/entities/organization.entity';

@Entity('permissions')
@Index(['resourceId', 'scopeId'], { unique: true })
@Index(['resourceId'])
@Index(['scopeId'])
@Index(['organizationId'])
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  resourceId: string;

  @Column({ type: 'uuid' })
  scopeId: string;

  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({ type: 'jsonb', nullable: true })
  attributes: Record<string, any>;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Resource, (resource) => resource.permissions)
  @JoinColumn({ name: 'resourceId' })
  resource: Resource;

  @ManyToOne(() => Scope, (scope) => scope.permissions)
  @JoinColumn({ name: 'scopeId' })
  scope: Scope;

  @ManyToOne(() => Organization, (organization) => organization.permissions)
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @OneToMany(() => RolePermission, (rolePermission) => rolePermission.permission)
  rolePermissions: RolePermission[];

  // Virtual properties
  get permissionName(): string {
    return `${this.resource?.name}:${this.scope?.name}`;
  }
} 