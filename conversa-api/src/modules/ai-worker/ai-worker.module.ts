import { Module } from '@nestjs/common';

import { AiJobsModule } from '@app/ai-jobs/ai-jobs.module';
import { AiWorkerService } from './ai-worker.service';
import { ConversationEventsModule } from '@app/conversation-events/conversation-events.module';
import { AiServiceModule } from '@app/ai-service/ai-service.module';

@Module({
  imports: [AiJobsModule, ConversationEventsModule, AiServiceModule],
  providers: [AiWorkerService],
})
export class AiWorkerModule {}
