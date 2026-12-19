import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { User } from '@common/decorators/user.decorator';

import { ConversationsService } from './conversations.service';

import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { FindConversationsQueryDto } from './dto/find-conversations-query.dto';
import type { CurrentUser } from '@common/interfaces/current-user';

@ApiTags('Conversations')
@ApiBearerAuth('JWT-auth')
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a conversation' })
  create(@User() user: CurrentUser, @Body() dto: CreateConversationDto) {
    return this.conversationsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all conversations' })
  findAll(
    @User() user: CurrentUser,
    @Query() query: FindConversationsQueryDto,
  ) {
    return this.conversationsService.findAll(user.sub, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get conversation details' })
  findOne(@User() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.conversationsService.findOne(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update conversation title' })
  update(
    @User() user: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateConversationDto,
  ) {
    return this.conversationsService.update(user.sub, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a conversation' })
  remove(@User() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.conversationsService.remove(user.sub, id);
  }
}
