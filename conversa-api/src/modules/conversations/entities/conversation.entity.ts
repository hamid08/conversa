import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { Message } from '../../messages/entities/message.entity';
import { AppBaseEntity } from '@common/entities/app-base.entity';

@Entity('conversations')
@Index(['userId', 'updatedAt'])
export class Conversation extends AppBaseEntity {
  @Column({
    name: 'user_id',
    type: 'uuid',
  })
  userId: string;

  @Column({
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  title: string | null;

  @ManyToOne(() => User, (user) => user.conversations, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => Message, (message) => message.conversation)
  messages: Message[];
}
