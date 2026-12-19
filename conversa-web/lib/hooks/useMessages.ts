'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/types';
import {
  fetchAllMessages,
  createMessage as apiCreateMessage,
} from '@/lib/messages/messages.api';
import { generateUUID } from '@/lib/utils/uuid';
import { Message } from '../types/message';

export interface UseMessagesResult {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  isSending: boolean;
  sendError: string | null;
  reload: () => Promise<void>;
  send: (content: string) => Promise<Message | null>;
  appendAssistantMessage: (message: Message) => void;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

export function useMessages(conversationId: string | null): UseMessagesResult {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const activeConvIdRef = useRef<string | null>(conversationId);

  useEffect(() => {
    activeConvIdRef.current = conversationId;
  }, [conversationId]);

  const reload = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const seq = ++requestSeqRef.current;
    const targetConv = conversationId;

    setIsLoading(true);
    setError(null);

    try {
      const items = await fetchAllMessages(targetConv);
      if (
        seq === requestSeqRef.current &&
        activeConvIdRef.current === targetConv
      ) {
        setMessages(items);
      }
    } catch (err) {
      if (
        seq === requestSeqRef.current &&
        activeConvIdRef.current === targetConv
      ) {
        setError(extractErrorMessage(err));
      }
    } finally {
      if (
        seq === requestSeqRef.current &&
        activeConvIdRef.current === targetConv
      ) {
        setIsLoading(false);
      }
    }
  }, [conversationId]);

  useEffect(() => {
    setMessages([]);
    void reload();
  }, [reload]);

  const send = useCallback(
    async (content: string): Promise<Message | null> => {
      const trimmed = content.trim();
      if (!trimmed) return null;
      if (!conversationId) return null;

      const targetConv = conversationId;
      const idempotencyKey = generateUUID();

      setIsSending(true);
      setSendError(null);

      const optimistic: Message = {
        id: `optimistic-${idempotencyKey}`,
        conversationId: targetConv,
        idempotencyKey,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimistic]);

      try {
        const res = await apiCreateMessage(targetConv, {
          idempotencyKey,
          content: trimmed,
        });

        if (activeConvIdRef.current === targetConv) {
          setMessages((prev) => {
            const withoutOptimistic = prev.filter(
              (m) => m.id !== optimistic.id,
            );
            if (withoutOptimistic.some((m) => m.id === res.message.id)) {
              return withoutOptimistic;
            }
            return [...withoutOptimistic, res.message];
          });
        }
        return res.message;
      } catch (err) {
        if (activeConvIdRef.current === targetConv) {
          setMessages((prev) =>
            prev.filter((m) => m.id !== optimistic.id),
          );
          setSendError(extractErrorMessage(err));
        }
        return null;
      } finally {
        if (activeConvIdRef.current === targetConv) {
          setIsSending(false);
        }
      }
    },
    [conversationId],
  );

  const appendAssistantMessage = useCallback((message: Message) => {
    if (activeConvIdRef.current !== message.conversationId) return;

    setMessages((prev) => {
      if (prev.some((m) => m.id === message.id)) return prev;
      return [...prev, message];
    });
  }, []);

  return {
    messages,
    isLoading,
    error,
    isSending,
    sendError,
    reload,
    send,
    appendAssistantMessage,
  };
}