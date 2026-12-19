'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/lib/api/types';
import {
  fetchConversations,
  createConversation as apiCreate,
  updateConversation as apiUpdate,
  deleteConversation as apiDelete,
} from '@/lib/conversations/conversations.api';
import { Conversation, CreateConversationRequest } from '../types/conversation';

export interface UseConversationsResult {
  conversations: Conversation[];
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  create: (payload?: CreateConversationRequest) => Promise<Conversation>;
  rename: (id: string, title: string) => Promise<Conversation>;
  remove: (id: string) => Promise<void>;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

export function useConversations(): UseConversationsResult {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchConversations({ page: 1, limit: 100 });
      setConversations(res.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(
    async (payload: CreateConversationRequest = {}) => {
      const created = await apiCreate(payload);
      setConversations((prev) => [created, ...prev]);
      return created;
    },
    [],
  );

  const rename = useCallback(async (id: string, title: string) => {
    const updated = await apiUpdate(id, { title });
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? updated : c)),
    );
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await apiDelete(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return { conversations, isLoading, error, reload, create, rename, remove };
}