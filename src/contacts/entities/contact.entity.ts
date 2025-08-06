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

import { Organization } from '../../organizations/entities/organization.entity';
import { User } from '../../users/entities/user.entity';
import { Ticket } from '../../tickets/entities/ticket.entity';
import { CampaignAssignment } from '../../campaigns/entities/campaign-assignment.entity';
import { CallLog } from '../../calls/entities/call-log.entity';

export enum ContactStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LEAD = 'lead',
  CUSTOMER = 'customer',
  PROSPECT = 'prospect',
}

export enum ContactSource {
  MANUAL = 'manual',
  IMPORT = 'import',
  WEBSITE = 'website',
  REFERRAL = 'referral',
  SOCIAL = 'social',
  EMAIL = 'email',
  PHONE = 'phone',
  OTHER = 'other',
}

@Entity('contacts')
@Index(['email', 'organizationId'])
@Index(['phone', 'organizationId'])
@Index(['organizationId'])
@Index(['status'])
@Index(['source'])
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  firstName: string;

  @Column({ length: 100 })
  lastName: string;

  @Column({ length: 255, nullable: true })
  email: string;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ length: 255, nullable: true })
  company: string;

  @Column({ length: 100, nullable: true })
  jobTitle: string;

  @Column({ length: 255, nullable: true })
  website: string;

  @Column({
    type: 'enum',
    enum: ContactStatus,
    default: ContactStatus.LEAD,
  })
  status: ContactStatus;

  @Column({
    type: 'enum',
    enum: ContactSource,
    default: ContactSource.MANUAL,
  })
  source: ContactSource;

  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({ type: 'uuid', nullable: true })
  createdById: string;

  @Column({ type: 'uuid', nullable: true })
  updatedById: string;

  @Column({ type: 'uuid', nullable: true })
  assignedToId: string;

  @Column({ type: 'jsonb', nullable: true })
  address: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  socialMedia: {
    linkedin?: string;
    twitter?: string;
    facebook?: string;
    instagram?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  customFields: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  tags: string[];

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ nullable: true })
  lastContactedAt: Date;

  @Column({ nullable: true })
  lastEmailSentAt: Date;

  @Column({ nullable: true })
  lastCallAt: Date;

  @Column({ default: 0 })
  emailCount: number;

  @Column({ default: 0 })
  callCount: number;

  @Column({ default: 0 })
  ticketCount: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  engagementScore: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  deletedAt: Date;

  // Relations
  @ManyToOne(() => Organization, (organization) => organization.contacts)
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ManyToOne(() => User, (user) => user.createdContacts)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @ManyToOne(() => User, (user) => user.updatedContacts)
  @JoinColumn({ name: 'updatedById' })
  updatedBy: User;

  @ManyToOne(() => User, (user) => user.assignedTickets)
  @JoinColumn({ name: 'assignedToId' })
  assignedTo: User;

  @OneToMany(() => Ticket, (ticket) => ticket.contact)
  tickets: Ticket[];

  @OneToMany(() => CampaignAssignment, (assignment) => assignment.contact)
  campaignAssignments: CampaignAssignment[];

  @OneToMany(() => CallLog, (callLog) => callLog.contact)
  callLogs: CallLog[];

  // Virtual properties
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  get isActive(): boolean {
    return this.status === ContactStatus.ACTIVE || this.status === ContactStatus.CUSTOMER;
  }

  get isLead(): boolean {
    return this.status === ContactStatus.LEAD;
  }

  get isCustomer(): boolean {
    return this.status === ContactStatus.CUSTOMER;
  }
} 