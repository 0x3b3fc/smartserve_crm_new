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
import { User } from './user.entity';
import { Ticket } from './ticket.entity';
import { CampaignAssignment } from './campaign-assignment.entity';
import { CallLog } from './call-log.entity';

export enum ContactStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  LEAD = 'lead',
  CUSTOMER = 'customer',
  PROSPECT = 'prospect',
}

export enum ContactSource {
  WEBSITE = 'website',
  PHONE = 'phone',
  EMAIL = 'email',
  REFERRAL = 'referral',
  SOCIAL_MEDIA = 'social_media',
  OTHER = 'other',
}

@Entity('contacts')
@Index(['email', 'tenant_id'])
@Index(['phone', 'tenant_id'])
@Index(['tenant_id'])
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

  @Column({ length: 100, nullable: true })
  company: string;

  @Column({ length: 100, nullable: true })
  jobTitle: string;

  @Column({
    type: 'enum',
    enum: ContactStatus,
    default: ContactStatus.LEAD,
  })
  status: ContactStatus;

  @Column({
    type: 'enum',
    enum: ContactSource,
    default: ContactSource.OTHER,
  })
  source: ContactSource;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @Column({ type: 'uuid', nullable: true })
  created_by: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.createdContacts, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @OneToMany(() => Ticket, (ticket) => ticket.contact)
  tickets: Ticket[];

  @OneToMany(() => CampaignAssignment, (assignment) => assignment.contact)
  campaignAssignments: CampaignAssignment[];

  @OneToMany(() => CallLog, (callLog) => callLog.contact)
  callLogs: CallLog[];

  // Helper methods
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  isCustomer(): boolean {
    return this.status === ContactStatus.CUSTOMER;
  }

  isLead(): boolean {
    return this.status === ContactStatus.LEAD;
  }
} 