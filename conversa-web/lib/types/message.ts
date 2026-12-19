export type Role = 'user' | 'assistant' | 'system';

export interface UserMessage {
  id: string;
  role: 'user';
  content: string;
  createdAt: string;
  replies: AssistantReply[];
}

export interface AssistantReply {
  id: string;
  role: 'assistant';
  content: string;
  replyToMessageId: string;
}

export interface Message {
  id: string;
  conversationId: string;
  idempotencyKey: string | null;
  role: Role;
  content: string;
  createdAt: string;
  updatedAt: string;
  replyToMessageId?: string;
  isError?: boolean;
}

export interface MessageListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MessageListResponse {
  items: UserMessage[];
  meta: MessageListMeta;
}

export interface CreateMessageRequest {
  idempotencyKey: string;
  content: string;
}

export interface CreateMessageResponse {
  message: Message;
  aiJob?: unknown;
}

export type { AssistantReply as Reply };