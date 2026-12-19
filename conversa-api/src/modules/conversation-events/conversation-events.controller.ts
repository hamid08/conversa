import {
  Controller,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Sse,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Observable, map, startWith } from 'rxjs';
import type { MessageEvent } from '@nestjs/common';
import { Repository } from 'typeorm';

import { Conversation } from '@app/conversations/entities/conversation.entity';
import { ConversationEventsService } from './conversation-events.service';
import { User } from '@common/decorators/user.decorator';
import type { CurrentUser } from '@common/interfaces/current-user';

@Controller('conversations/:conversationId/events')
export class ConversationEventsController {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,
    private readonly conversationEventsService: ConversationEventsService,
  ) {}

  @Sse()
  async stream(
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
    @User() user: CurrentUser,
  ): Promise<Observable<MessageEvent>> {
    const conversation = await this.conversationRepository.findOne({
      where: {
        id: conversationId,
        userId: user.sub,
      },
      select: {
        id: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return this.conversationEventsService.subscribe(conversationId).pipe(
      map((event) => ({
        id: event.id,
        type: event.type,
        data: event.data,
      })),
      startWith({
        type: 'connected',
        data: { conversationId },
      }),
    );
  }
}
