import { Injectable, NotFoundException } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Conversation } from './entities/conversation.entity';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { FindConversationsQueryDto } from './dto/find-conversations-query.dto';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,
  ) {}

  async create(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<Conversation> {
    const conversation = this.conversationRepository.create({
      userId,
      title: dto.title?.trim() || null,
    });

    return this.conversationRepository.save(conversation);
  }

  async findAll(userId: string, query: FindConversationsQueryDto) {
    const { page, limit } = query;

    const [items, total] = await this.conversationRepository.findAndCount({
      where: { userId },
      order: {
        updatedAt: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string, id: string): Promise<Conversation> {
    const conversation = await this.conversationRepository.findOne({
      where: {
        id,
        userId,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return conversation;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateConversationDto,
  ): Promise<Conversation> {
    const conversation = await this.findOne(userId, id);

    conversation.title = dto.title.trim();

    return this.conversationRepository.save(conversation);
  }

  async remove(
    userId: string,
    id: string,
  ): Promise<{ id: string; deleted: boolean }> {
    const conversation = await this.findOne(userId, id);

    await this.conversationRepository.remove(conversation);

    return {
      id,
      deleted: true,
    };
  }
}
