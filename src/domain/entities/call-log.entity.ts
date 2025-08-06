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

export enum CallOutcome {
  ANSWERED = 'answered',
  NO_ANSWER = 'no_answer',
  BUSY = 'busy',
  VOICEMAIL = 'voicemail',
  WRONG_NUMBER = 'wrong_number',
  CALLBACK_REQUESTED = 'callback_requested',
  SALE = 'sale',
  APPOINTMENT = 'appointment',
  QUALIFIED_LEAD = 'qualified_lead',
  NOT_INTERESTED = 'not_interested',
}

export enum CallDirection {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
}

@Entity('call_logs')
@Index(['tenant_id'])
@Index(['campaign_id', 'tenant_id'])
@Index(['user_id', 'tenant_id'])
@Index(['contact_id', 'tenant_id'])
@Index(['timestamp', 'tenant_id'])
export class CallLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  campaign_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'uuid' })
  contact_id: string;

  @Column({ type: 'timestamp' })
  timestamp: Date;

  @Column({ type: 'int', default: 0 })
  duration: number; // in seconds

  @Column({
    type: 'enum',
    enum: CallOutcome,
    default: CallOutcome.NO_ANSWER,
  })
  outcome: CallOutcome;

  @Column({
    type: 'enum',
    enum: CallDirection,
    default: CallDirection.OUTBOUND,
  })
  direction: CallDirection;

  @Column({ length: 20 })
  phoneNumber: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  cost: number;

  @Column({ type: 'uuid' })
  tenant_id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Campaign, (campaign) => campaign.callLogs, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'campaign_id' })
  campaign: Campaign;

  @ManyToOne(() => User, (user) => user.callLogs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Contact, (contact) => contact.callLogs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: Contact;

  // Helper methods
  getDurationInMinutes(): number {
    return this.duration / 60;
  }

  getDurationFormatted(): string {
    const minutes = Math.floor(this.duration / 60);
    const seconds = this.duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  isSuccessful(): boolean {
    return [
      CallOutcome.ANSWERED,
      CallOutcome.SALE,
      CallOutcome.APPOINTMENT,
      CallOutcome.QUALIFIED_LEAD,
    ].includes(this.outcome);
  }

  isInbound(): boolean {
    return this.direction === CallDirection.INBOUND;
  }

  isOutbound(): boolean {
    return this.direction === CallDirection.OUTBOUND;
  }
} 