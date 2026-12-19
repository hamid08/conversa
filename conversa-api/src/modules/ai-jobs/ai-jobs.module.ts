import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AiJob } from './entities/ai-job.entity';
import { AiJobsService } from './ai-jobs.service';
import { Message } from '@app/messages/entities/message.entity';
import { Conversation } from '@app/conversations/entities/conversation.entity';
import { ConversationEventsModule } from '@app/conversation-events/conversation-events.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AiJob, Message, Conversation]),
    ConversationEventsModule,
  ],
  providers: [AiJobsService],
  exports: [AiJobsService],
})
export class AiJobsModule {}
