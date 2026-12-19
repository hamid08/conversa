export type AiServiceRole = 'user' | 'assistant';

export interface AiServiceMessage {
  role: AiServiceRole;
  content: string;
}

export interface GenerateAiResponseRequest {
  history: AiServiceMessage[];
  model: string | null;
}

export interface GenerateAiResponseResponse {
  content: string;
}
