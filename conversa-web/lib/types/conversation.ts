import type { Message } from './message';

export interface Conversation {
  id: string;
  userId: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  /** در پاسخ‌های backend فعلی برگردانده نمی‌شود؛ برای سازگاری با UI mock نگه داشته شده */
  messages?: Message[];
}

export interface ConversationListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ConversationListResponse {
  items: Conversation[];
  meta: ConversationListMeta;
}

export interface CreateConversationRequest {
  title?: string;
}

export interface UpdateConversationRequest {
  title: string;
}

export interface DeleteConversationResponse {
  id: string;
  deleted: boolean;
}