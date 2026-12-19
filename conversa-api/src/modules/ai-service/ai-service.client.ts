import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GenerateAiResponseRequest,
  GenerateAiResponseResponse,
} from './interfaces/ai-service.interface';

@Injectable()
export class AiServiceClient {
  private readonly serviceUrl: string;
  private readonly serviceToken: string;

  constructor(private readonly configService: ConfigService) {
    this.serviceUrl = this.configService.getOrThrow<string>(
      'AI_SERVICE_URL',
    );

    this.serviceToken = this.configService.getOrThrow<string>(
      'AI_SERVICE_TOKEN',
    );
  }

  async generateResponse(
    request: GenerateAiResponseRequest,
  ): Promise<string> {
    const response = await fetch(
      `${this.serviceUrl}/api/ai/generate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.serviceToken}`,
        },
        body: JSON.stringify(request),
      },
    );

    const data = (await response.json()) as
      | GenerateAiResponseResponse
      | { message?: string };

    if (!response.ok) {
      const message =
        'message' in data && data.message
          ? data.message
          : `AI Service request failed: ${response.status}`;

      throw new InternalServerErrorException(message);
    }

    if (
      !('content' in data) ||
      typeof data.content !== 'string' ||
      !data.content.trim()
    ) {
      throw new InternalServerErrorException(
        'AI Service returned an invalid response.',
      );
    }

    return data.content;
  }
}