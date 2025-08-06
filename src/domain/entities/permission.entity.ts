import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Role } from './role.entity';
import { ResourceScope } from './resource-scope.entity';

@Entity('permissions')
@Index(['role_id', 'resource_scope_id', 'tenant_id'], { unique: true })
@Index(['tenant_id'])
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  role_id: string;

  @Column({ type: 'uuid' })
  resource_scope_id: string;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Role, (role) => role.permissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @ManyToOne(() => ResourceScope, (resourceScope) => resourceScope.permissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'resource_scope_id' })
  resourceScope: ResourceScope;

  // Helper methods
  getFullPermission(): string {
    return this.resourceScope?.getFullPermission() || '';
  }
} 