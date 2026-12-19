import { api } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/auth.storage';
import { Conversation, ConversationListResponse, CreateConversationRequest, DeleteConversationResponse, UpdateConversationRequest } from '../types/conversation';

function authOptions(): { token: string } {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }
  return { token };
}

export interface FindConversationsParams {
  page?: number;
  limit?: number;
}

export async function fetchConversations(
  params: FindConversationsParams = {},
): Promise<ConversationListResponse> {
  const { page = 1, limit = 100 } = params;
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return api.get<ConversationListResponse>(
    `/conversations?${query.toString()}`,
    authOptions(),
  );
}

export async function createConversation(
  payload: CreateConversationRequest = {},
): Promise<Conversation> {
  return api.post<Conversation>('/conversations', payload, authOptions());
}

export async function getConversation(id: string): Promise<Conversation> {
  return api.get<Conversation>(`/conversations/${id}`, authOptions());
}

export async function updateConversation(
  id: string,
  payload: UpdateConversationRequest,
): Promise<Conversation> {
  return api.patch<Conversation>(
    `/conversations/${id}`,
    payload,
    authOptions(),
  );
}

export async function deleteConversation(
  id: string,
): Promise<DeleteConversationResponse> {
  return api.delete<DeleteConversationResponse>(
    `/conversations/${id}`,
    authOptions(),
  );
}