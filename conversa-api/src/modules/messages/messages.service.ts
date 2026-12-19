import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, QueryFailedError, Repository } from 'typeorm';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Message } from './entities/message.entity';
import { MessageRole } from './enums/message-role.enum';
import { CreateMessageDto } from './dto/create-message.dto';
import { FindMessagesQueryDto } from './dto/find-messages-query.dto';

import { AiJobsService } from '@app/ai-jobs/ai-jobs.service';

@Injectable()
export class MessagesService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,

    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,

    private readonly aiJobsService: AiJobsService,
  ) {}

  async create(userId: string, conversationId: string, dto: CreateMessageDto) {
    const content = dto.content.trim();

    if (!content) {
      throw new BadRequestException('Message content cannot be empty.');
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const conversationRepository = manager.getRepository(Conversation);

        const messageRepository = manager.getRepository(Message);

        const conversation = await conversationRepository.findOne({
          where: {
            id: conversationId,
            userId,
          },
        });

        if (!conversation) {
          throw new NotFoundException('Conversation not found.');
        }

        // Handle client retries.
        const existingMessage = await messageRepository.findOne({
          where: {
            conversationId,
            idempotencyKey: dto.idempotencyKey,
          },
          relations: {
            aiJob: true,
          },
        });

        if (existingMessage) {
          if (existingMessage.content !== content) {
            throw new ConflictException(
              'Idempotency key has already been used with a different message.',
            );
          }

          return {
            message: existingMessage,
          };
        }

        const message = messageRepository.create({
          conversationId,
          idempotencyKey: dto.idempotencyKey,
          role: MessageRole.USER,
          content,
        });

        const savedMessage = await messageRepository.save(message);

        const savedJob = await this.aiJobsService.createForMessage(
          savedMessage.id,
          'mock',
          manager,
        );

        await conversationRepository.update(conversationId, {
          updatedAt: new Date(),
        });

        return {
          message: savedMessage,
          aiJob: savedJob,
        };
      });
    } catch (error) {
      // PostgreSQL unique constraint violation.
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        const existingMessage = await this.messageRepository.findOne({
          where: {
            conversationId,
            idempotencyKey: dto.idempotencyKey,
          },
          relations: {
            aiJob: true,
          },
        });

        if (existingMessage) {
          if (existingMessage.content !== content) {
            throw new ConflictException(
              'Idempotency key has already been used with a different message.',
            );
          }

          return {
            message: existingMessage,
          };
        }
      }

      throw error;
    }
  }

  async findAll(
    userId: string,
    conversationId: string,
    query: FindMessagesQueryDto,
  ) {
    const { page, limit } = query;

    const conversation = await this.conversationRepository.findOne({
      where: {
        id: conversationId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    const [items, total] = await this.messageRepository.findAndCount({
      where: {
        conversationId,
        replyToMessageId: IsNull(),
      },
      relations: {
        replies: true,
      },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
        replies: {
          createdAt: 'ASC',
          id: 'ASC',
        },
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
}
