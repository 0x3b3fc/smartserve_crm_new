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
import { Campaign } from './campaign.entity';
import { User } from './user.entity';
import { Contact } from './contact.entity';

export enum AssignmentStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('campaign_assignments')
@Index(['campaign_id', 'user_id', 'contact_id'], { unique: true })
@Index(['tenant_id'])
@Index(['status', 'tenant_id'])
export class CampaignAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  campaign_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'uuid' })
  contact_id: string;

  @Column({
    type: 'enum',
    enum: AssignmentStatus,
    default: AssignmentStatus.PENDING,
  })
  status: AssignmentStatus;

  @Column({ nullable: true })
  assignedAt: Date;

  @Column({ nullable: true })
  completedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Campaign, (campaign) => campaign.assignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'campaign_id' })
  campaign: Campaign;

  @ManyToOne(() => User, (user) => user.campaignAssignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Contact, (contact) => contact.campaignAssignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: Contact;

  // Helper methods
  isPending(): boolean {
    return this.status === AssignmentStatus.PENDING;
  }

  isCompleted(): boolean {
    return this.status === AssignmentStatus.COMPLETED;
  }

  isInProgress(): boolean {
    return this.status === AssignmentStatus.IN_PROGRESS;
  }

  canBeStarted(): boolean {
    return this.status === AssignmentStatus.PENDING;
  }

  canBeCompleted(): boolean {
    return this.status === AssignmentStatus.IN_PROGRESS;
  }
} 