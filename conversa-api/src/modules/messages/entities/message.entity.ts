import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';

import { AppBaseEntity } from '@common/entities/app-base.entity';
import { Conversation } from '@app/conversations/entities/conversation.entity';
import { AiJob } from '@app/ai-jobs/entities/ai-job.entity';
import { MessageRole } from '../enums/message-role.enum';

@Entity('messages')
@Index(['conversationId', 'createdAt', 'id'])
@Index(['conversationId', 'idempotencyKey'], { unique: true })
@Index(['replyToMessageId'])
export class Message extends AppBaseEntity {
  @Column({
    name: 'conversation_id',
    type: 'uuid',
  })
  conversationId: string;

  @Column({
    name: 'idempotency_key',
    type: 'uuid',
    nullable: true,
  })
  idempotencyKey: string | null;

  @Column({
    type: 'varchar',
    length: 20,
  })
  role: MessageRole;

  @Column({
    type: 'text',
  })
  content: string;

  @Column({
    name: 'reply_to_message_id',
    type: 'uuid',
    nullable: true,
  })
  replyToMessageId: string | null;

  @ManyToOne(() => Conversation, (conversation) => conversation.messages, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Conversation;

  @OneToOne(() => AiJob, (job) => job.message)
  aiJob: AiJob | null;

  @ManyToOne(() => Message, (message) => message.replies, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'reply_to_message_id' })
  replyToMessage: Message | null;

  @OneToMany(() => Message, (message) => message.replyToMessage)
  replies: Message[];
}
