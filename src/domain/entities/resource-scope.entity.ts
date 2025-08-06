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
import { Permission } from './permission.entity';

@Entity('resource_scopes')
@Index(['resource_id', 'scope_id'], { unique: true })
export class ResourceScope {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  resource_id: string;

  @Column({ type: 'uuid' })
  scope_id: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Resource, (resource) => resource.resourceScopes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'resource_id' })
  resource: Resource;

  @ManyToOne(() => Scope, (scope) => scope.resourceScopes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'scope_id' })
  scope: Scope;

  @OneToMany(() => Permission, (permission) => permission.resourceScope)
  permissions: Permission[];

  // Helper methods
  getFullPermission(): string {
    return `${this.resource?.name}:${this.scope?.name}`;
  }
} 