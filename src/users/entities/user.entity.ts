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
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Exclude } from 'class-transformer';

import { Organization } from '../../organizations/entities/organization.entity';
import { UserRole } from './user-role.entity';
import { Contact } from '../../contacts/entities/contact.entity';
import { Ticket } from '../../tickets/entities/ticket.entity';
import { CallLog } from '../../calls/entities/call-log.entity';
import { CampaignAssignment } from '../../campaigns/entities/campaign-assignment.entity';

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
}

export enum UserType {
  ADMIN = 'admin',
  MANAGER = 'manager',
  AGENT = 'agent',
  USER = 'user',
}

@Entity('users')
@Index(['email', 'organizationId'], { unique: true })
@Index(['organizationId'])
@Index(['status'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ length: 255 })
  @Exclude()
  password: string;

  @Column({ length: 100 })
  firstName: string;

  @Column({ length: 100 })
  lastName: string;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.PENDING,
  })
  status: UserStatus;

  @Column({
    type: 'enum',
    enum: UserType,
    default: UserType.USER,
  })
  type: UserType;

  @Column({ default: false })
  isActive: boolean;

  @Column({ default: false })
  emailVerified: boolean;

  @Column({ nullable: true })
  emailVerificationToken: string;

  @Column({ nullable: true })
  emailVerificationExpires: Date;

  @Column({ nullable: true })
  passwordResetToken: string;

  @Column({ nullable: true })
  passwordResetExpires: Date;

  @Column({ nullable: true })
  passwordChangedAt: Date;

  @Column({ default: false })
  mfaEnabled: boolean;

  @Column({ default: false })
  mfaVerified: boolean;

  @Column({ nullable: true })
  @Exclude()
  mfaSecret: string;

  @Column({ default: 0 })
  loginAttempts: number;

  @Column({ nullable: true })
  lastLoginAt: Date;

  @Column({ nullable: true })
  lastLogoutAt: Date;

  @Column({ nullable: true })
  lastPasswordChangeAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  preferences: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  deletedAt: Date;

  // Relations
  @ManyToOne(() => Organization, (organization) => organization.users)
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @OneToMany(() => UserRole, (userRole) => userRole.user)
  userRoles: UserRole[];

  @OneToMany(() => Contact, (contact) => contact.createdBy)
  createdContacts: Contact[];

  @OneToMany(() => Contact, (contact) => contact.updatedBy)
  updatedContacts: Contact[];

  @OneToMany(() => Ticket, (ticket) => ticket.assignedTo)
  assignedTickets: Ticket[];

  @OneToMany(() => Ticket, (ticket) => ticket.createdBy)
  createdTickets: Ticket[];

  @OneToMany(() => CallLog, (callLog) => callLog.user)
  callLogs: CallLog[];

  @OneToMany(() => CampaignAssignment, (assignment) => assignment.user)
  campaignAssignments: CampaignAssignment[];

  // Virtual properties
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  get isVerified(): boolean {
    return this.emailVerified && this.isActive;
  }

  get requiresMfa(): boolean {
    return this.mfaEnabled && !this.mfaVerified;
  }

  // Hooks
  @BeforeInsert()
  @BeforeUpdate()
  updateTimestamps() {
    if (this.passwordChangedAt) {
      this.lastPasswordChangeAt = this.passwordChangedAt;
    }
  }
} 