import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { Brackets, DataSource, EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

import { AiJob } from './entities/ai-job.entity';
import { AiJobStatus } from './enums/ai-job-status.enum';
import { Conversation } from '@app/conversations/entities/conversation.entity';
import { MessageRole } from '@app/messages/enums/message-role.enum';
import { Message } from '@app/messages/entities/message.entity';
import { ConversationEventsService } from '@app/conversation-events/conversation-events.service';

@Injectable()
export class AiJobsService {
  private readonly logger = new Logger(AiJobsService.name);

  constructor(
    @InjectRepository(AiJob)
    private readonly aiJobRepository: Repository<AiJob>,
    private readonly dataSource: DataSource,
    private readonly conversationEventsService: ConversationEventsService,
  ) {}

  /**
   * Create a job for a message.
   * An optional transaction manager allows the caller
   * to create the message and job in the same transaction.
   */
  async createForMessage(
    messageId: string,
    requestedModel = 'mock',
    manager?: EntityManager,
  ): Promise<AiJob> {
    const repository = manager
      ? manager.getRepository(AiJob)
      : this.aiJobRepository;

    const job = repository.create({
      messageId,
      requestedModel,
      status: AiJobStatus.PENDING,
      executionCount: 0,
    });

    return repository.save(job);
  }

  /**
   * Get pending jobs without claiming them.
   * This method is useful for monitoring and inspection.
   */
  async findPendingJobs(limit = 20): Promise<AiJob[]> {
    return this.aiJobRepository.find({
      where: {
        status: AiJobStatus.PENDING,
      },
      order: {
        createdAt: 'ASC',
      },
      take: Math.min(Math.max(limit, 1), 100),
    });
  }

  /**
   * Atomically claim pending or retryable jobs for processing.
   *
   * Multiple workers may call this method concurrently.
   * Only one worker can claim a job.
   */
  async claimPendingJobs(limit = 10): Promise<AiJob[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const maxAttempts = 3;

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(AiJob);

      // Select eligible jobs that have no older blocking job
      // in the same conversation.
      const candidates = await repository
        .createQueryBuilder('job')
        .innerJoin('job.message', 'message')
        .select('job.id', 'id')
        .where(
          new Brackets((qb) => {
            qb.where(
              new Brackets((pendingQb) => {
                pendingQb
                  .where('job.status = :pending', {
                    pending: AiJobStatus.PENDING,
                  })
                  .andWhere('job.executionCount < :maxAttempts', {
                    maxAttempts,
                  });
              }),
            ).orWhere(
              new Brackets((retryQb) => {
                retryQb
                  .where('job.status = :failed', {
                    failed: AiJobStatus.FAILED,
                  })
                  .andWhere('job.executionCount < :maxAttempts', {
                    maxAttempts,
                  })
                  .andWhere('job.nextRetryAt IS NOT NULL')
                  .andWhere('job.nextRetryAt <= CURRENT_TIMESTAMP');
              }),
            );
          }),
        )
        .andWhere((qb) => {
          const subQuery = qb
            .subQuery()
            .select('1')
            .from(AiJob, 'olderJob')
            .innerJoin('olderJob.message', 'olderMessage')
            .where('olderMessage.conversationId = message.conversationId')
            .andWhere(
              `
            (
              olderMessage.createdAt < message.createdAt
              OR (
                olderMessage.createdAt = message.createdAt
                AND olderMessage.id < message.id
              )
            )
          `,
            )
            .andWhere(
              `
            (
              (
                olderJob.status = :pending
                AND olderJob.executionCount < :maxAttempts
              )
              OR olderJob.status = :processing
              OR (
                olderJob.status = :failed
                AND olderJob.executionCount < :maxAttempts
              )
            )
          `,
            )
            .getQuery();

          return `NOT EXISTS ${subQuery}`;
        })
        .setParameters({
          pending: AiJobStatus.PENDING,
          processing: AiJobStatus.PROCESSING,
          failed: AiJobStatus.FAILED,
          maxAttempts,
        })
        .orderBy('message.createdAt', 'ASC')
        .addOrderBy('message.id', 'ASC')
        .limit(safeLimit)
        .getRawMany<{ id: string }>();

      const claimedIds: string[] = [];

      // Atomically claim each eligible job.
      for (const candidate of candidates) {
        const result = await repository
          .createQueryBuilder()
          .update(AiJob)
          .set({
            status: AiJobStatus.PROCESSING,
            executionCount: () => '"execution_count" + 1',
            startedAt: () => 'CURRENT_TIMESTAMP',
            completedAt: null,
            durationMs: null,
            errorMessage: null,
            nextRetryAt: null,
          })
          .where('id = :id', {
            id: candidate.id,
          })
          .andWhere(
            new Brackets((qb) => {
              qb.where(
                new Brackets((pendingQb) => {
                  pendingQb
                    .where('status = :pending', {
                      pending: AiJobStatus.PENDING,
                    })
                    .andWhere('execution_count < :maxAttempts', {
                      maxAttempts,
                    });
                }),
              ).orWhere(
                new Brackets((retryQb) => {
                  retryQb
                    .where('status = :failed', {
                      failed: AiJobStatus.FAILED,
                    })
                    .andWhere('execution_count < :maxAttempts', {
                      maxAttempts,
                    })
                    .andWhere('next_retry_at IS NOT NULL')
                    .andWhere('next_retry_at <= CURRENT_TIMESTAMP');
                }),
              );
            }),
          )
          .execute();

        if (result.affected === 1) {
          claimedIds.push(candidate.id);
        }
      }

      if (claimedIds.length === 0) {
        return [];
      }

      // Return successfully claimed jobs with their messages.
      return repository.find({
        where: claimedIds.map((id) => ({ id })),
        relations: {
          message: true,
        },
        order: {
          createdAt: 'ASC',
        },
      });
    });
  }

  /**
   * Mark a processing job as completed.
   */
  async complete(jobId: string, durationMs: number): Promise<AiJob> {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new ConflictException('Invalid job duration.');
    }

    const result = await this.aiJobRepository.update(
      {
        id: jobId,
        status: AiJobStatus.PROCESSING,
      },
      {
        status: AiJobStatus.COMPLETED,
        durationMs: String(Math.trunc(durationMs)),
        completedAt: new Date(),
        errorMessage: null,
      },
    );

    if (result.affected !== 1) {
      throw new ConflictException(
        'Job was not found or is not being processed.',
      );
    }

    return this.findOne(jobId);
  }

  /**
   * Mark a processing job as failed.
   */

  async fail(
    jobId: string,
    error: unknown,
    durationMs: number | undefined,
    executionCount: number,
  ): Promise<AiJob> {
    if (
      durationMs !== undefined &&
      (!Number.isFinite(durationMs) || durationMs < 0)
    ) {
      throw new ConflictException('Invalid job duration.');
    }

    if (
      !Number.isInteger(executionCount) ||
      executionCount < 1 ||
      executionCount > 3
    ) {
      throw new ConflictException('Invalid job execution count.');
    }

    const maxAttempts = 3;
    const hasRemainingAttempts = executionCount < maxAttempts;

    const retryDelayMs = 2 ** executionCount * 1000;

    const nextRetryAt = hasRemainingAttempts
      ? new Date(Date.now() + retryDelayMs)
      : null;

    const errorMessage = error instanceof Error ? error.message : String(error);

    let systemMessage: Message | null = null;

    await this.dataSource.transaction(async (manager) => {
      const jobRepository = manager.getRepository(AiJob);
      const messageRepository = manager.getRepository(Message);

      const job = await jobRepository.findOneOrFail({
        where: { id: jobId },
      });

      const originalMessage = await messageRepository.findOne({
        where: {
          id: job.messageId,
        },
      });

      if (!originalMessage) {
        throw new NotFoundException('Original message not found.');
      }

      const result = await jobRepository.update(
        {
          id: jobId,
          status: AiJobStatus.PROCESSING,
          executionCount,
        },
        {
          status: AiJobStatus.FAILED,
          durationMs:
            durationMs === undefined ? null : String(Math.trunc(durationMs)),
          completedAt: new Date(),
          errorMessage,
          nextRetryAt,
        },
      );

      if (result.affected !== 1) {
        throw new ConflictException(
          'Job was not found or is not being processed.',
        );
      }

      // Create a system message after the final failed attempt.
      if (!hasRemainingAttempts) {
        systemMessage = messageRepository.create({
          conversationId: originalMessage.conversationId,
          role: MessageRole.SYSTEM,
          content: 'This message could not be processed. Please try again.',
          replyToMessageId: originalMessage.id,
          idempotencyKey: null,
        });

        systemMessage = await messageRepository.save(systemMessage);

        await manager.update(
          Conversation,
          { id: originalMessage.conversationId },
          { updatedAt: new Date() },
        );
      }
    });

    // Publish the event only after the transaction commits.
    if (systemMessage) {
      await this.publishSystemMessage(systemMessage);
    }

    return this.findOne(jobId);
  }

  /**
   * Find a job by its ID.
   */
  async findOne(jobId: string): Promise<AiJob> {
    const job = await this.aiJobRepository.findOne({
      where: {
        id: jobId,
      },
    });

    if (!job) {
      throw new NotFoundException('AI job not found.');
    }

    return job;
  }

  async recoverStaleJobs(timeoutMs = 5 * 60 * 1000): Promise<number> {
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new BadRequestException('Invalid recovery timeout.');
    }

    const cutoff = new Date(Date.now() - timeoutMs);
    const maxAttempts = 3;

    const recoveryError =
      'Job processing timed out because the worker stopped responding.';

    const { recoveredCount, systemMessages } =
      await this.dataSource.transaction(async (manager) => {
        const jobRepository = manager.getRepository(AiJob);
        const messageRepository = manager.getRepository(Message);
        const conversationRepository = manager.getRepository(Conversation);

        const staleJobs = await jobRepository
          .createQueryBuilder('job')
          .innerJoinAndSelect('job.message', 'message')
          .where('job.status = :status', {
            status: AiJobStatus.PROCESSING,
          })
          .andWhere('job.startedAt IS NOT NULL')
          .andWhere('job.startedAt < :cutoff', { cutoff })
          .getMany();

        let recoveredCount = 0;

        const systemMessages: Message[] = [];

        for (const job of staleJobs) {
          const hasRemainingAttempts = job.executionCount < maxAttempts;

          const nextRetryAt = hasRemainingAttempts
            ? new Date(Date.now() + 2 ** job.executionCount * 1000)
            : null;

          const result = await jobRepository.update(
            {
              id: job.id,
              status: AiJobStatus.PROCESSING,
              executionCount: job.executionCount,
            },
            {
              status: AiJobStatus.FAILED,
              completedAt: new Date(),
              durationMs: null,
              errorMessage: recoveryError,
              nextRetryAt,
            },
          );

          // Another worker may have completed or recovered this job.
          if (result.affected !== 1) {
            continue;
          }

          recoveredCount++;

          // Create a system message after the final failed attempt.
          if (!hasRemainingAttempts) {
            const systemMessage = messageRepository.create({
              conversationId: job.message.conversationId,
              role: MessageRole.SYSTEM,
              content: 'This message could not be processed. Please try again.',
              replyToMessageId: job.message.id,
              idempotencyKey: null,
            });

            const savedMessage = await messageRepository.save(systemMessage);

            systemMessages.push(savedMessage);

            await conversationRepository.update(job.message.conversationId, {
              updatedAt: new Date(),
            });
          }
        }

        return {
          recoveredCount,
          systemMessages,
        };
      });

    // Publish events after the transaction commits.
    for (const message of systemMessages) {
      await this.publishSystemMessage(message);
    }

    return recoveredCount;
  }

  private async publishSystemMessage(message: Message): Promise<void> {
    try {
      await this.conversationEventsService.publish({
        conversationId: message.conversationId,
        type: 'message.created',
        id: message.id,
        data: {
          ...message,
          role: MessageRole.ASSISTANT,
        },
      });

      this.logger.log(`Published terminal failure message ${message.id}.`);
    } catch (error) {
      this.logger.error(
        `Could not publish terminal failure message ${message.id}.`,
        error,
      );
    }
  }
}
