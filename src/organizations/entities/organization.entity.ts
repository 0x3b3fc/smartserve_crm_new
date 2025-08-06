import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
  BeforeInsert,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { Contact } from '../../contacts/entities/contact.entity';
import { Campaign } from '../../campaigns/entities/campaign.entity';
import { Ticket } from '../../tickets/entities/ticket.entity';
import { CallLog } from '../../calls/entities/call-log.entity';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';

export enum OrganizationStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  TRIAL = 'trial',
}

export enum OrganizationPlan {
  FREE = 'free',
  BASIC = 'basic',
  PROFESSIONAL = 'professional',
  ENTERPRISE = 'enterprise',
}

@Entity('organizations')
@Index(['slug'], { unique: true })
@Index(['status'])
@Index(['plan'])
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 255, unique: true })
  slug: string;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ length: 255, nullable: true })
  website: string;

  @Column({ length: 255, nullable: true })
  logo: string;

  @Column({
    type: 'enum',
    enum: OrganizationStatus,
    default: OrganizationStatus.ACTIVE,
  })
  status: OrganizationStatus;

  @Column({
    type: 'enum',
    enum: OrganizationPlan,
    default: OrganizationPlan.FREE,
  })
  plan: OrganizationPlan;

  @Column({ nullable: true })
  trialEndsAt: Date;

  @Column({ nullable: true })
  subscriptionEndsAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    timezone?: string;
    dateFormat?: string;
    currency?: string;
    language?: string;
    notifications?: {
      email?: boolean;
      sms?: boolean;
      push?: boolean;
    };
    features?: {
      mfa?: boolean;
      auditLog?: boolean;
      apiAccess?: boolean;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  billing: {
    stripeCustomerId?: string;
    subscriptionId?: string;
    planId?: string;
    amount?: number;
    currency?: string;
    interval?: string;
    status?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ default: 0 })
  userCount: number;

  @Column({ default: 0 })
  contactCount: number;

  @Column({ default: 0 })
  ticketCount: number;

  @Column({ default: 0 })
  campaignCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  deletedAt: Date;

  // Relations
  @OneToMany(() => User, (user) => user.organization)
  users: User[];

  @OneToMany(() => Contact, (contact) => contact.organization)
  contacts: Contact[];

  @OneToMany(() => Campaign, (campaign) => campaign.organization)
  campaigns: Campaign[];

  @OneToMany(() => Ticket, (ticket) => ticket.organization)
  tickets: Ticket[];

  @OneToMany(() => CallLog, (callLog) => callLog.organization)
  callLogs: CallLog[];

  @OneToMany(() => Role, (role) => role.organization)
  roles: Role[];

  @OneToMany(() => Permission, (permission) => permission.organization)
  permissions: Permission[];

  // Virtual properties
  get isActive(): boolean {
    return this.status === OrganizationStatus.ACTIVE;
  }

  get isTrial(): boolean {
    return this.status === OrganizationStatus.TRIAL && this.trialEndsAt > new Date();
  }

  get isSubscriptionActive(): boolean {
    if (this.plan === OrganizationPlan.FREE) return true;
    return this.subscriptionEndsAt && this.subscriptionEndsAt > new Date();
  }

  // Hooks
  @BeforeInsert()
  generateSlug() {
    if (!this.slug) {
      this.slug = this.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
  }
} 