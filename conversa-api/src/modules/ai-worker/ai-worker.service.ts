import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { AiJobsService } from '@app/ai-jobs/ai-jobs.service';
import { AiJob } from '@app/ai-jobs/entities/ai-job.entity';
import { AiJobStatus } from '@app/ai-jobs/enums/ai-job-status.enum';
import { Message } from '@app/messages/entities/message.entity';
import { MessageRole } from '@app/messages/enums/message-role.enum';

import { Conversation } from '@app/conversations/entities/conversation.entity';
import { ConversationEventsService } from '@app/conversation-events/conversation-events.service';
import { AiServiceClient } from '@app/ai-service/ai-service.client';

@Injectable()
export class AiWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AiWorkerService.name);

  private readonly pollingInterval = 1000;
  private readonly batchSize = 10;
  private readonly maxConcurrentConversations = 5;

  private pollingTimer: ReturnType<typeof setInterval> | null = null;

  private isPolling = false;
  private isShuttingDown = false;

  constructor(
    private readonly aiJobsService: AiJobsService,
    private readonly aiServiceClient: AiServiceClient,
    private readonly conversationEventsService: ConversationEventsService,
    private readonly dataSource: DataSource,
  ) { }

  onModuleInit(): void {
    this.logger.log('AI Worker started.');

    void this.poll();

    this.pollingTimer = setInterval(() => {
      void this.poll();
    }, this.pollingInterval);
  }

  onModuleDestroy(): void {
    this.isShuttingDown = true;

    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
      this.pollingTimer = null;
    }

    this.logger.log('AI Worker stopped.');
  }

  private async poll(): Promise<void> {
    if (this.isPolling || this.isShuttingDown) {
      return;
    }

    this.isPolling = true;

    try {
      const recoveredCount = await this.aiJobsService.recoverStaleJobs();

      if (recoveredCount > 0) {
        this.logger.warn(`Recovered ${recoveredCount} stale AI job(s).`);
      }

      const jobs = await this.aiJobsService.claimPendingJobs(this.batchSize);

      if (jobs.length === 0) {
        return;
      }

      this.logger.log(`Claimed ${jobs.length} AI job(s).`);

      const groups = this.groupJobsByConversation(jobs);
      const conversationGroups = Array.from(groups.values());

      // Process different conversations concurrently.
      for (
        let i = 0;
        i < conversationGroups.length;
        i += this.maxConcurrentConversations
      ) {
        const batch = conversationGroups.slice(
          i,
          i + this.maxConcurrentConversations,
        );

        await Promise.all(
          batch.map((conversationJobs) =>
            this.processConversationJobs(conversationJobs),
          ),
        );
      }
    } catch (error) {
      this.logger.error('An error occurred while polling AI jobs.', error);
    } finally {
      this.isPolling = false;
    }
  }

  private groupJobsByConversation(jobs: AiJob[]): Map<string, AiJob[]> {
    const groups = new Map<string, AiJob[]>();

    for (const job of jobs) {
      const conversationId = job.message.conversationId;

      const conversationJobs = groups.get(conversationId) ?? [];

      conversationJobs.push(job);

      groups.set(conversationId, conversationJobs);
    }

    for (const conversationJobs of groups.values()) {
      conversationJobs.sort((a, b) => {
        const dateDiff =
          a.message.createdAt.getTime() - b.message.createdAt.getTime();

        return dateDiff !== 0
          ? dateDiff
          : a.message.id.localeCompare(b.message.id);
      });
    }

    return groups;
  }

  private async processConversationJobs(jobs: AiJob[]): Promise<void> {
    // Jobs belonging to the same conversation
    // are processed sequentially.
    for (const job of jobs) {
      if (this.isShuttingDown) {
        return;
      }

      await this.processJob(job);
    }
  }

  private async processJob(job: AiJob): Promise<void> {
    const startedAt = Date.now();

    let assistantMessage: Message;
    let durationMs: number;

    try {
      const history = await this.getConversationHistory(job);

      const conversationHistory = history.map((message) => ({
        role:
          message.role === MessageRole.USER
            ? ('user' as const)
            : ('assistant' as const),
        content: message.content,
      }));

      const response = await this.aiServiceClient.generateResponse({
        history: conversationHistory,
        model: job.requestedModel,
      });

      durationMs = Date.now() - startedAt;

      assistantMessage = await this.dataSource.transaction(async (manager) => {
        const messageRepository = manager.getRepository(Message);
        const jobRepository = manager.getRepository(AiJob);
        const conversationRepository = manager.getRepository(Conversation);

        const newMessage = messageRepository.create({
          conversationId: job.message.conversationId,
          role: MessageRole.ASSISTANT,
          content: response,
          idempotencyKey: null,
          replyToMessageId: job.message.id,
        });

        const savedMessage = await messageRepository.save(newMessage);

        const result = await jobRepository.update(
          {
            id: job.id,
            status: AiJobStatus.PROCESSING,
            executionCount: job.executionCount,
          },
          {
            status: AiJobStatus.COMPLETED,
            durationMs: String(durationMs),
            completedAt: new Date(),
            errorMessage: null,
            nextRetryAt: null,
          },
        );

        if (result.affected !== 1) {
          throw new Error(
            `AI job ${job.id} is no longer owned by this execution.`,
          );
        }

        await conversationRepository.update(job.message.conversationId, {
          updatedAt: new Date(),
        });

        return savedMessage;
      });
    } catch (error) {
      durationMs = Date.now() - startedAt;

      this.logger.error(`AI job ${job.id} failed.`, error);

      try {
        await this.aiJobsService.fail(
          job.id,
          error,
          durationMs,
          job.executionCount,
        );
      } catch (failError) {
        this.logger.error(
          `Could not mark AI job ${job.id} as failed.`,
          failError,
        );
      }

      return;
    }

    try {
      await this.conversationEventsService.publish({
        conversationId: job.message.conversationId,
        type: 'message.created',
        id: assistantMessage.id,
        data: assistantMessage,
      });
    } catch (error) {
      this.logger.error(
        `Could not publish message.created event for job ${job.id}.`,
        error,
      );
    }

    this.logger.log(`AI job ${job.id} completed in ${durationMs}ms.`);
  }

  private async getConversationHistory(job: AiJob): Promise<Message[]> {
    const messageRepository = this.dataSource.getRepository(Message);

    const userMessages = await messageRepository.find({
      where: {
        conversationId: job.message.conversationId,
        role: MessageRole.USER,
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
    });

    const history: Message[] = [];

    for (const userMessage of userMessages) {
      history.push(userMessage);

      const assistantReplies = (userMessage.replies ?? [])
        .filter((reply) => reply.role === MessageRole.ASSISTANT)
        .sort((a, b) => {
          const dateDiff = a.createdAt.getTime() - b.createdAt.getTime();

          return dateDiff !== 0 ? dateDiff : a.id.localeCompare(b.id);
        });

      history.push(...assistantReplies);

      if (userMessage.id === job.message.id) {
        break;
      }
    }

    return history;
  }
}
