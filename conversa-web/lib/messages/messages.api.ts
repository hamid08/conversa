import { api } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/auth.storage';
import { AssistantReply, CreateMessageRequest, CreateMessageResponse, Message, MessageListResponse, UserMessage } from '../types/message';

function authOptions(): { token: string } {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }
  return { token };
}

export interface FindMessagesParams {
  page?: number;
  limit?: number;
}

export async function fetchMessages(
  conversationId: string,
  params: FindMessagesParams = {},
): Promise<MessageListResponse> {
  const { page = 1, limit = 50 } = params;
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return api.get<MessageListResponse>(
    `/conversations/${conversationId}/messages?${query.toString()}`,
    authOptions(),
  );
}

/**
 * UserMessage + replies را به آرایه‌ی flat از Message تبدیل می‌کند.
 * ترتیب: برای هر user message، خودش و بعد replyهایش.
 * createdAt برای reply از createdAt والد استفاده می‌شود (چون reply.createdAt ندارد).
 */
export function flattenMessages(
  conversationId: string,
  items: UserMessage[],
): Message[] {
  const flat: Message[] = [];

  for (const um of items) {
    flat.push({
      id: um.id,
      conversationId,
      idempotencyKey: null,
      role: 'user',
      content: um.content,
      createdAt: um.createdAt,
      updatedAt: um.createdAt,
    });

    const replies: AssistantReply[] = um.replies ?? [];
    for (const r of replies) {
      flat.push({
        id: r.id,
        conversationId,
        idempotencyKey: null,
        role: 'assistant',
        content: r.content,
        createdAt: um.createdAt,
        updatedAt: um.createdAt,
        replyToMessageId: r.replyToMessageId,
      });
    }
  }

  return flat;
}

/**
 * همه‌ی پیام‌های یک مکالمه را با پیمایش صفحات می‌گیرد و flat برمی‌گرداند.
 * backend ASC مرتب می‌کند (قدیمی‌ترین user اول).
 */
export async function fetchAllMessages(
  conversationId: string,
): Promise<Message[]> {
  const PAGE_SIZE = 100;
  const allUserMessages: UserMessage[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const res = await fetchMessages(conversationId, {
      page,
      limit: PAGE_SIZE,
    });
    allUserMessages.push(...res.items);
    totalPages = res.meta.totalPages;
    page += 1;
  } while (page <= totalPages);

  return flattenMessages(conversationId, allUserMessages);
}

export async function createMessage(
  conversationId: string,
  payload: CreateMessageRequest,
): Promise<CreateMessageResponse> {
  return api.post<CreateMessageResponse>(
    `/conversations/${conversationId}/messages`,
    payload,
    authOptions(),
  );
}