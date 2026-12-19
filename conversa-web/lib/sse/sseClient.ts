import { getAccessToken } from '@/lib/auth/auth.storage';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'
).replace(/\/+$/, '');

export interface SseEvent {
  id?: string;
  type?: string;
  data: string;
}

export interface SseHandlers {
  onOpen?: () => void;
  onEvent: (event: SseEvent) => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
}

export interface SseConnection {
  close: () => void;
}

/**
 * Fetch-based SSE client.
 * چرا fetch و نه EventSource؟
 * چون backend به Authorization: Bearer نیاز دارد و EventSource native
 * امکان ارسال header سفارشی را نمی‌دهد.
 */
export function connectSse(
  endpoint: string,
  handlers: SseHandlers,
): SseConnection {
  const controller = new AbortController();
  let closed = false;

  async function run(): Promise<void> {
    const token = getAccessToken();
    if (!token) {
      handlers.onError?.(new Error('Not authenticated'));
      handlers.onClose?.();
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`,
        {
          method: 'GET',
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        },
      );

      if (!response.ok || !response.body) {
        throw new Error(
          `SSE connection failed with status ${response.status}`,
        );
      }

      handlers.onOpen?.();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE frames با \n\n یا \r\n\r\n جدا می‌شوند
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const event = parseFrame(frame);
          if (event) {
            handlers.onEvent(event);
          }
        }
      }
    } catch (err) {
      if (closed) return; // close عمدی
      if (err instanceof DOMException && err.name === 'AbortError') return;
      handlers.onError?.(
        err instanceof Error ? err : new Error('SSE connection error'),
      );
    } finally {
      if (!closed) {
        handlers.onClose?.();
      }
    }
  }

  void run();

  return {
    close: () => {
      if (closed) return;
      closed = true;
      controller.abort();
    },
  };
}

function parseFrame(frame: string): SseEvent | null {
  if (!frame.trim()) return null;

  const lines = frame.split(/\r?\n/);
  let id: string | undefined;
  let type: string | undefined;
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith(':')) continue; // comment
    const idx = line.indexOf(':');
    if (idx === -1) continue;

    const field = line.slice(0, idx);
    let value = line.slice(idx + 1);
    if (value.startsWith(' ')) value = value.slice(1);

    if (field === 'id') id = value;
    else if (field === 'event') type = value;
    else if (field === 'data') dataLines.push(value);
  }

  if (dataLines.length === 0) return null;

  return { id, type, data: dataLines.join('\n') };
}