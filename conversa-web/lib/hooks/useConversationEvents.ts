'use client';

import { useEffect, useRef } from 'react';
import { connectSse } from '@/lib/sse/sseClient';
import type { SseConnection } from '@/lib/sse/sseClient';
import { Message } from '../types/message';

export interface UseConversationEventsOptions {
  conversationId: string | null;
  onAssistantMessage: (message: Message) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
  onReconnect?: () => void;
  enabled?: boolean;
}

const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_BASE_DELAY_MS = 1000;

/**
 * payload ممکن است به یکی از این شکل‌ها باشد:
 *  1. assistant reply مستقیم: { id, role: 'assistant', content, replyToMessageId }
 *  2. wrapper: { message: {...} }  یا  { reply: {...} }
 *  3. string JSON
 * در همه حالات، id/content/role باید موجود باشند.
 * createdAt اختیاری است (replyها معمولاً ندارند) → fallback به now.
 */
function parseAssistantMessage(
  rawData: unknown,
  expectedConversationId: string,
): Message | null {
  let data: unknown = rawData;

  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }

  if (!data || typeof data !== 'object') return null;

  const obj = data as Record<string, unknown>;
  const candidate = (obj.message ?? obj.reply ?? obj) as Record<string, unknown>;

  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.content !== 'string' ||
    candidate.role !== 'assistant'
  ) {
    return null;
  }

  if (
    typeof candidate.conversationId === 'string' &&
    candidate.conversationId !== expectedConversationId
  ) {
    return null;
  }

  const createdAt =
    typeof candidate.createdAt === 'string'
      ? candidate.createdAt
      : new Date().toISOString();

  return {
    id: candidate.id,
    conversationId: expectedConversationId,
    idempotencyKey: null,
    role: 'assistant',
    content: candidate.content,
    createdAt,
    updatedAt: createdAt,
    replyToMessageId:
      typeof candidate.replyToMessageId === 'string'
        ? candidate.replyToMessageId
        : undefined,
  };
}

export function useConversationEvents({
  conversationId,
  onAssistantMessage,
  onConnected,
  onDisconnected,
  onReconnect,
  enabled = true,
}: UseConversationEventsOptions): void {
  const onAssistantMessageRef = useRef(onAssistantMessage);
  const onConnectedRef = useRef(onConnected);
  const onDisconnectedRef = useRef(onDisconnected);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onAssistantMessageRef.current = onAssistantMessage;
    onConnectedRef.current = onConnected;
    onDisconnectedRef.current = onDisconnected;
    onReconnectRef.current = onReconnect;
  });

  useEffect(() => {
    if (!enabled || !conversationId) return;

    const targetConvId = conversationId;
    let connection: SseConnection | null = null;
    let reconnectAttempts = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let didReconnect = false;
    let cancelled = false;

    function cleanupConnection(): void {
      if (connection) {
        connection.close();
        connection = null;
      }
    }

    function scheduleReconnect(): void {
      if (cancelled) return;
      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) return;

      const delay = RECONNECT_BASE_DELAY_MS * Math.pow(2, reconnectAttempts);
      reconnectAttempts += 1;

      reconnectTimer = setTimeout(() => {
        if (cancelled) return;
        connect();
      }, delay);
    }

    function connect(): void {
      cleanupConnection();
      if (cancelled) return;

      connection = connectSse(`/conversations/${targetConvId}/events`, {
        onOpen: () => {
          if (cancelled) return;
          reconnectAttempts = 0;
          if (didReconnect) {
            onReconnectRef.current?.();
            didReconnect = false;
          }
          onConnectedRef.current?.();
        },
        onEvent: (evt) => {
          if (cancelled) return;
          if (evt.type === 'connected') return;

          const msg = parseAssistantMessage(evt.data, targetConvId);
          if (msg) {
            onAssistantMessageRef.current(msg);
          }
        },
        onError: () => {
          if (cancelled) return;
        },
        onClose: () => {
          if (cancelled) return;
          onDisconnectedRef.current?.();
          didReconnect = true;
          scheduleReconnect();
        },
      });
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      cleanupConnection();
    };
  }, [conversationId, enabled]);
}