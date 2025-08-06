import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { ResourceScope } from './resource-scope.entity';

@Entity('resources')
@Index(['name'], { unique: true })
export class Resource {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100, unique: true })
  name: string;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @OneToMany(() => ResourceScope, (resourceScope) => resourceScope.resource)
  resourceScopes: ResourceScope[];

  // Helper methods
  getDefaultScopes(): string[] {
    return ['list', 'create', 'read', 'update', 'delete'];
  }
} 