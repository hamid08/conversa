'use client';
import { useRef, useEffect } from 'react';
import type { KeyboardEvent } from 'react';
import { Paperclip, Send, Cpu, ChevronDown, Loader2 } from 'lucide-react';
import styles from './Composer.module.css';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
  isSending?: boolean;
  model: string;
  onModelClick: () => void;
}

export default function Composer({
  value,
  onChange,
  onSend,
  disabled,
  isSending = false,
  model,
  onModelClick,
}: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = Math.min(ref.current.scrollHeight, 200) + 'px';
    }
  }, [value]);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && !isSending) {
        onSend();
      }
    }
  }

  const sendDisabled = disabled || isSending || !value.trim();

  return (
    <div className={styles.composerArea}>
      <div className={styles.composerInner}>
        <div className={styles.box}>
          <textarea
            ref={ref}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message Conversa..."
            disabled={isSending}
          />
          <div className={styles.actions}>
            <button className={styles.btn} data-tooltip="Attach file (mock)">
              <Paperclip size={18} />
            </button>
            <button
              className={`${styles.btn} ${styles.sendBtn}`}
              disabled={sendDisabled}
              onClick={onSend}
              data-tooltip="Send (Enter)"
            >
              {isSending ? (
                <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </div>
        <div className={styles.footer}>
          <div className={styles.model} onClick={onModelClick}>
            <Cpu size={14} />
            <span>{model}</span>
            <ChevronDown size={14} />
          </div>
          <span>Enter to send · Shift+Enter for new line</span>
        </div>
      </div>
    </div>
  );
}