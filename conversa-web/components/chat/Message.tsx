'use client';
import { Copy, RefreshCw, Edit3 } from 'lucide-react';
import type { Message as MessageType } from '@/lib/types/message';
import styles from './Message.module.css';

interface MessageProps {
  msg: MessageType;
  onCopy: () => void;
  onRegenerate: () => void;
  onEdit: () => void;
}

function formatContent(text: string): string {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  html = html.replace(/```([\s\S]*?)```/g, (_, code: string) => `<pre><code>${code.trim()}</code></pre>`);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\n/g, '<br/>');
  return html;
}

export default function Message({ msg, onCopy, onRegenerate, onEdit }: MessageProps) {
  const isUser = msg.role === 'user';
  const isReply = Boolean(msg.replyToMessageId);
  const time = isReply
    ? null
    : new Date(msg.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

  return (
    <div className={`${styles.message} ${isUser ? styles.user : styles.assistant}`}>
      <div className={styles.avatar}>{isUser ? 'JD' : 'AI'}</div>
      <div className={styles.content}>
        <div
          className={styles.bubble}
          dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }}
        />
        {time && <div className={styles.meta}>{time}</div>}
        <div className={styles.actions}>
          {isUser ? (
            <button className={styles.actionBtn} onClick={onEdit} data-tooltip="Edit">
              <Edit3 size={14} />
            </button>
          ) : (
            <>
              <button className={styles.actionBtn} onClick={onCopy} data-tooltip="Copy">
                <Copy size={14} />
              </button>
              <button className={styles.actionBtn} onClick={onRegenerate} data-tooltip="Regenerate">
                <RefreshCw size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}