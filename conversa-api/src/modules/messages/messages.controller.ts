import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { User } from '@common/decorators/user.decorator';
import type { CurrentUser } from '@common/interfaces/current-user';

import { MessagesService } from './messages.service';

import { CreateMessageDto } from './dto/create-message.dto';
import { FindMessagesQueryDto } from './dto/find-messages-query.dto';

@ApiTags('Messages')
@ApiBearerAuth('JWT-auth')
@Controller('conversations/:conversationId/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Send a message' })
  create(
    @User() user: CurrentUser,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.create(user.sub, conversationId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get conversation messages' })
  findAll(
    @User() user: CurrentUser,
    @Param('conversationId', ParseUUIDPipe)
    conversationId: string,
    @Query() query: FindMessagesQueryDto,
  ) {
    return this.messagesService.findAll(user.sub, conversationId, query);
  }
}
