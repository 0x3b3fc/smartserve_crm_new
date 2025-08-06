import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { CampaignAssignment } from './campaign-assignment.entity';
import { CallLog } from './call-log.entity';

export enum CampaignType {
  EMAIL = 'email',
  PHONE = 'phone',
  SMS = 'sms',
  SOCIAL_MEDIA = 'social_media',
  DIRECT_MAIL = 'direct_mail',
  DIGITAL_ADS = 'digital_ads',
}

export enum CampaignStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('campaigns')
@Index(['tenant_id'])
@Index(['status', 'tenant_id'])
@Index(['type', 'tenant_id'])
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: CampaignType,
    default: CampaignType.EMAIL,
  })
  type: CampaignType;

  @Column({
    type: 'enum',
    enum: CampaignStatus,
    default: CampaignStatus.DRAFT,
  })
  status: CampaignStatus;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  budget: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  spent: number;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @Column({ type: 'uuid', nullable: true })
  created_by: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @OneToMany(() => CampaignAssignment, (assignment) => assignment.campaign)
  assignments: CampaignAssignment[];

  @OneToMany(() => CallLog, (callLog) => callLog.campaign)
  callLogs: CallLog[];

  // Helper methods
  isActive(): boolean {
    return this.status === CampaignStatus.ACTIVE;
  }

  isCompleted(): boolean {
    return this.status === CampaignStatus.COMPLETED;
  }

  isOverBudget(): boolean {
    return this.spent > this.budget;
  }

  getRemainingBudget(): number {
    return Math.max(0, this.budget - this.spent);
  }

  getProgress(): number {
    if (!this.startDate || !this.endDate) return 0;
    const now = new Date();
    const total = this.endDate.getTime() - this.startDate.getTime();
    const elapsed = now.getTime() - this.startDate.getTime();
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }
} 