'use client';
import { useEffect, useRef } from 'react';
import { Sun, Moon, Plus, Menu, Loader2, AlertCircle } from 'lucide-react';
import Message from './Message';
import Composer from './Composer';
import WelcomeScreen from '../common/WelcomeScreen';
import styles from './MainChat.module.css';
import type { Conversation } from '@/lib/types/conversation';
import type { Message as MessageType } from '@/lib/types/message';

interface MainChatProps {
  conversation: Conversation | null;
  messages: MessageType[];
  messagesLoading: boolean;
  messagesError: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNewChat: () => void | Promise<void>;
  onMobileMenu: () => void;
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  isSending: boolean;
  model: string;
  onModelClick: () => void;
  onPickSuggestion: (prompt: string) => void;
  onCopy: (msg: MessageType) => void;
  onRegenerate: () => void;
  onEdit: (index: number) => void;
}

export default function MainChat({
  conversation,
  messages,
  messagesLoading,
  messagesError,
  theme,
  onToggleTheme,
  onNewChat,
  onMobileMenu,
  input,
  onInputChange,
  onSend,
  isSending,
  model,
  onModelClick,
  onPickSuggestion,
  onCopy,
  onRegenerate,
  onEdit,
}: MainChatProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isSending]);

  const title = conversation?.title || 'New conversation';

  return (
    <div className={styles.main}>
      <header className={styles.header}>
        <div className={styles.left}>
          <button className={styles.mobileBtn} onClick={onMobileMenu}>
            <Menu size={18} />
          </button>
          <h2 className={styles.title}>{title}</h2>
        </div>
        <div className={styles.right}>
          <button className={styles.iconBtn} onClick={onToggleTheme} data-tooltip="Toggle theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button className={styles.iconBtn} onClick={onNewChat} data-tooltip="New chat">
            <Plus size={18} />
          </button>
        </div>
      </header>

      <div className={styles.chatArea} ref={scrollRef}>
        {messagesLoading ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: 'var(--color-text-tertiary)',
            }}
          >
            <Loader2 size={20} style={{ animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : messagesError ? (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-2)',
              height: '100%',
              color: 'var(--color-danger)',
              fontSize: '0.875rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{messagesError}</span>
          </div>
        ) : messages.length === 0 ? (
          <WelcomeScreen onPick={onPickSuggestion} />
        ) : (
          <div className={styles.messages}>
            {messages.map((m, i) => (
              <Message
                key={m.id}
                msg={m}
                onCopy={() => onCopy(m)}
                onRegenerate={onRegenerate}
                onEdit={() => onEdit(i)}
              />
            ))}
            {isSending && (
              <div className={styles.typingWrap}>
                <div className={styles.avatar}>AI</div>
                <div className={styles.typing}>
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Composer
        value={input}
        onChange={onInputChange}
        onSend={onSend}
        disabled={messagesLoading || Boolean(messagesError)}
        isSending={isSending}
        model={model}
        onModelClick={onModelClick}
      />
    </div>
  );
}