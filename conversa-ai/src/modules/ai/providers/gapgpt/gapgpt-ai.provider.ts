import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  AiProvider,
  AiProviderMessage,
} from '../../interfaces/ai-provider.interface';

interface GapGptChatCompletionResponse {
  choices?: {
    message?: {
      content?: string | null;
    };
  }[];
  error?: {
    message?: string;
  };
}

@Injectable()
export class GapGptAiProvider implements AiProvider {
  private readonly apiUrl: string;
  private readonly apiToken: string;
  private readonly defaultModel: string;

  constructor(private readonly configService: ConfigService) {
    this.apiUrl = this.configService.getOrThrow<string>('GAPGPT_API_URL');
    this.apiToken = this.configService.getOrThrow<string>('GAPGPT_API_TOKEN');
    this.defaultModel =
      this.configService.get<string>('AI_DEFAULT_MODEL') ?? 'gpt-4o-mini';
  }

  async generateResponse(
    history: AiProviderMessage[],
    model: string | null,
  ): Promise<string> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiToken}`,
      },
      body: JSON.stringify({
        model: model ?? this.defaultModel,
        messages: history,
      }),
    });

    const data = (await response.json()) as GapGptChatCompletionResponse;

    if (!response.ok) {
      throw new InternalServerErrorException(
        data.error?.message ??
          `GapGPT API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const content = data.choices?.[0]?.message?.content;

    if (!content?.trim()) {
      throw new InternalServerErrorException(
        'GapGPT returned an empty response.',
      );
    }

    return content;
  }
}
