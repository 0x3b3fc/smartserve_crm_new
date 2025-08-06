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

import { Organization } from '../../organizations/entities/organization.entity';
import { User } from '../../users/entities/user.entity';
import { Contact } from '../../contacts/entities/contact.entity';

export enum CallStatus {
  INITIATED = 'initiated',
  RINGING = 'ringing',
  ANSWERED = 'answered',
  COMPLETED = 'completed',
  FAILED = 'failed',
  BUSY = 'busy',
  NO_ANSWER = 'no_answer',
  CANCELLED = 'cancelled',
}

export enum CallDirection {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
}

export enum CallOutcome {
  SUCCESS = 'success',
  FAILED = 'failed',
  BUSY = 'busy',
  NO_ANSWER = 'no_answer',
  VOICEMAIL = 'voicemail',
  WRONG_NUMBER = 'wrong_number',
  NOT_INTERESTED = 'not_interested',
  CALLBACK_REQUESTED = 'callback_requested',
  SALE = 'sale',
  APPOINTMENT = 'appointment',
}

@Entity('call_logs')
@Index(['organizationId'])
@Index(['userId'])
@Index(['contactId'])
@Index(['status'])
@Index(['direction'])
@Index(['outcome'])
@Index(['timestamp'])
export class CallLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @Column({ type: 'uuid', nullable: true })
  contactId: string;

  @Column({ length: 20 })
  fromNumber: string;

  @Column({ length: 20 })
  toNumber: string;

  @Column({
    type: 'enum',
    enum: CallDirection,
    default: CallDirection.OUTBOUND,
  })
  direction: CallDirection;

  @Column({
    type: 'enum',
    enum: CallStatus,
    default: CallStatus.INITIATED,
  })
  status: CallStatus;

  @Column({
    type: 'enum',
    enum: CallOutcome,
    nullable: true,
  })
  outcome: CallOutcome;

  @Column({ nullable: true })
  duration: number; // in seconds

  @Column({ nullable: true })
  timestamp: Date;

  @Column({ nullable: true })
  answeredAt: Date;

  @Column({ nullable: true })
  endedAt: Date;

  @Column({ length: 255, nullable: true })
  sipCallId: string;

  @Column({ length: 255, nullable: true })
  externalCallId: string;

  @Column({ type: 'jsonb', nullable: true })
  sipData: {
    callId?: string;
    sessionId?: string;
    gateway?: string;
    trunk?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  recording: {
    url?: string;
    duration?: number;
    size?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Organization, (organization) => organization.callLogs)
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ManyToOne(() => User, (user) => user.callLogs)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Contact, (contact) => contact.callLogs)
  @JoinColumn({ name: 'contactId' })
  contact: Contact;
} 