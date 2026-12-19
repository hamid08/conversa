import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  AI_PROVIDER,
  AiProvider,
} from './interfaces/ai-provider.interface.js';

import { AiController } from './ai.controller.js';
import { GapGptAiProvider } from './providers/gapgpt/gapgpt-ai.provider.js';
import { MockAiProvider } from './providers/mock/mock-ai.provider.js';

@Module({
  controllers: [AiController],
  providers: [
    MockAiProvider,
    GapGptAiProvider,
    {
      provide: AI_PROVIDER,
      inject: [ConfigService, MockAiProvider, GapGptAiProvider],
      useFactory: (
        configService: ConfigService,
        mockProvider: MockAiProvider,
        gapGptProvider: GapGptAiProvider,
      ): AiProvider => {
        const provider = configService.get<string>('AI_PROVIDER', 'mock');

        switch (provider) {
          case 'mock':
            return mockProvider;

          case 'gapgpt':
            return gapGptProvider;

          default:
            throw new Error(`Unsupported AI provider: ${provider}`);
        }
      },
    },
  ],
  exports: [AI_PROVIDER],
})
export class AiModule {}