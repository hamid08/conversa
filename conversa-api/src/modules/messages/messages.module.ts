import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Message } from './entities/message.entity';
import { Conversation } from '../conversations/entities/conversation.entity';

import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { AiJobsModule } from '@app/ai-jobs/ai-jobs.module';

@Module({
  imports: [TypeOrmModule.forFeature([Message, Conversation]), AiJobsModule],
  controllers: [MessagesController],
  providers: [MessagesService],
})
export class MessagesModule {}
