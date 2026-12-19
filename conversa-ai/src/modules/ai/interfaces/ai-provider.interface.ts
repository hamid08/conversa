export type AiProviderRole = 'user' | 'assistant';

export interface AiProviderMessage {
  role: AiProviderRole;
  content: string;
}

export interface AiProvider {
  generateResponse(
    history: AiProviderMessage[],
    model: string | null,
  ): Promise<string>;
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');
