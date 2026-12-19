import { Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';

import { AppBaseEntity } from '@common/entities/app-base.entity';
import { Message } from '@app/messages/entities/message.entity';
import { AiJobStatus } from '../enums/ai-job-status.enum';

@Entity('ai_jobs')
@Index(['messageId'], { unique: true })
@Index(['status', 'createdAt'])
export class AiJob extends AppBaseEntity {
  @Column({
    name: 'message_id',
    type: 'uuid',
  })
  messageId: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: AiJobStatus.PENDING,
  })
  status: AiJobStatus;

  @Column({
    name: 'requested_model',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  requestedModel: string | null;

  @Column({
    name: 'execution_count',
    type: 'integer',
    default: 0,
  })
  executionCount: number;

  @Column({
    name: 'duration_ms',
    type: 'bigint',
    nullable: true,
  })
  durationMs: string | null;

  @Column({
    name: 'error_message',
    type: 'text',
    nullable: true,
  })
  errorMessage: string | null;

  @Column({
    name: 'started_at',
    type: 'timestamptz',
    nullable: true,
  })
  startedAt: Date | null;

  @Column({
    name: 'completed_at',
    type: 'timestamptz',
    nullable: true,
  })
  completedAt: Date | null;

  @Column({
    name: 'next_retry_at',
    type: 'timestamptz',
    nullable: true,
  })
  nextRetryAt: Date | null;

  @OneToOne(() => Message, (message) => message.aiJob, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'message_id' })
  message: Message;
}
