import { AppBaseEntity } from '@common/entities/app-base.entity';
import { Column, Entity, OneToMany } from 'typeorm';

import { UserRole } from '../enums/user-role.enum';
import { Conversation } from '../../conversations/entities/conversation.entity';

@Entity('users')
export class User extends AppBaseEntity {
  @Column({
    type: 'varchar',
    length: 150,
    unique: true,
  })
  email: string;

  @Column({
    type: 'varchar',
    length: 255,
    select: false,
    name: 'password_hash',
  })
  passwordHash: string;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'first_name',
  })
  firstName: string;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'last_name',
  })
  lastName: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  @Column({
    type: 'boolean',
    default: true,
    name: 'is_active',
  })
  isActive: boolean;

  @OneToMany(() => Conversation, (conversation) => conversation.user)
  conversations: Conversation[];
}
