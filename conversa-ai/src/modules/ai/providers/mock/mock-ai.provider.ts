
import {
  AiProvider,
  AiProviderMessage,
} from '@app/ai/interfaces/ai-provider.interface';
import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type MockAiScenario = 'success' | 'slow' | 'failure';

@Injectable()
export class MockAiProvider implements AiProvider {
  private readonly scenario: MockAiScenario;
  private readonly successDelayMs: number;
  private readonly slowDelayMs: number;

  constructor(private readonly configService: ConfigService) {
    this.scenario =
      this.configService.get<MockAiScenario>(
        'MOCK_AI_SCENARIO',
        'success',
      );

    this.successDelayMs = this.configService.get<number>(
      'MOCK_AI_SUCCESS_DELAY_MS',
      500,
    );

    this.slowDelayMs = this.configService.get<number>(
      'MOCK_AI_SLOW_DELAY_MS',
      15000,
    );
  }

  async generateResponse(
    history: AiProviderMessage[],
    model: string | null,
  ): Promise<string> {
    switch (this.scenario) {
      case 'success':
        await this.delay(this.successDelayMs);
        return this.buildResponse(history, model);

      case 'slow':
        await this.delay(this.slowDelayMs);
        return this.buildResponse(history, model);

      case 'failure':
        throw new InternalServerErrorException(
          'Mock AI provider simulated a temporary failure.',
        );

      default:
        throw new InternalServerErrorException(
          `Unsupported mock AI scenario: ${this.scenario}`,
        );
    }
  }

  private buildResponse(
    history: AiProviderMessage[],
    model: string | null,
  ): string {
    const prompt = history
      .map((message) => {
        const role = message.role === 'user' ? 'User' : 'Assistant';
        return `${role}: ${message.content}`;
      })
      .join('\n');

    return [
      '📤 Sent:',
      prompt,
      '',
      '📥 Model response:',
      `This is a mock response from model "${model ?? 'default'}".`,
    ].join('\n');
  }

  private delay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }
}
