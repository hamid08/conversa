import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Conversation } from '@app/conversations/entities/conversation.entity';
import { ConversationEventsController } from './conversation-events.controller';
import { ConversationEventsService } from './conversation-events.service';

@Module({
  imports: [TypeOrmModule.forFeature([Conversation])],
  controllers: [ConversationEventsController],
  providers: [ConversationEventsService],
  exports: [ConversationEventsService],
})
export class ConversationEventsModule {}
