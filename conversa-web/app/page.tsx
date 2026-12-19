'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/sidebar/Sidebar';
import MainChat from '@/components/chat/MainChat';
import Toast from '@/components/common/Toast';
import AuthGuard from '@/components/auth/AuthGuard';
import { useAuth } from '@/lib/auth/auth.context';
import { useConversations } from '@/lib/hooks/useConversations';
import { useMessages } from '@/lib/hooks/useMessages';
import { useConversationEvents } from '@/lib/hooks/useConversationEvents';
import { MODELS } from '@/lib/mockData';
import { ApiError } from '@/lib/api/types';
import './globals.css';
import { Conversation } from '@/lib/types/conversation';
import { Message } from '@/lib/types/message';

const THEME_KEY = 'conversa_theme';

function generateId(): string {
  return 'id_' + Math.random().toString(36).slice(2, 9) + Date.now();
}

interface ToastItem {
  id: string;
  message: string;
}

function AppContent() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const {
    conversations,
    isLoading: conversationsLoading,
    error: conversationsError,
    create: createConversationApi,
    rename: renameConversationApi,
    remove: deleteConversationApi,
  } = useConversations();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [input, setInput] = useState('');
  const [modelIdx, setModelIdx] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const {
    messages,
    isLoading: messagesLoading,
    error: messagesError,
    isSending,
    sendError,
    reload: reloadMessages,
    send: sendMessageApi,
    appendAssistantMessage,
  } = useMessages(activeId);

  // SSE connection برای مکالمه‌ی فعال
  useConversationEvents({
    conversationId: activeId,
    onAssistantMessage: appendAssistantMessage,
    onReconnect: () => {
      void reloadMessages();
    },
  });

  // theme init + persist
  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // انتخاب اولین مکالمه بعد از بارگذاری
  useEffect(() => {
    if (activeId === null && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
    if (
      activeId !== null &&
      !conversations.some((c) => c.id === activeId) &&
      conversations.length > 0
    ) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  function showToast(message: string): void {
    const id = generateId();
    setToasts((t) => [...t, { id, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }

  // نمایش sendError به‌صورت toast
  useEffect(() => {
    if (sendError) {
      const id = generateId();
      setToasts((t) => [...t, { id, message: sendError }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
    }
  }, [sendError]);

  const activeConv: Conversation | null =
    conversations.find((c) => c.id === activeId) ?? null;

  function handleLogout(): void {
    logout();
    router.replace('/login');
  }

  async function handleNewChat(): Promise<void> {
    try {
      const created = await createConversationApi({});
      setActiveId(created.id);
      setMobileOpen(false);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Failed to create conversation',
      );
    }
  }

  async function handleDelete(id: string): Promise<void> {
    try {
      await deleteConversationApi(id);
      showToast('Conversation deleted');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Failed to delete conversation',
      );
    }
  }

  async function handleRename(id: string, title: string): Promise<void> {
    try {
      await renameConversationApi(id, title);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Failed to rename conversation',
      );
    }
  }

  async function handleSend(): Promise<void> {
    const text = input.trim();
    if (!text || isSending || !activeId) return;
    setInput('');
    const msg = await sendMessageApi(text);
    if (!msg) {
      setInput(text);
    }
  }

  function handleRegenerate(): void {
    showToast('Regenerate is not available yet');
  }

  function handleEdit(): void {
    showToast('Edit is not available yet');
  }

  function handleCopy(msg: Message): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(msg.content)
        .then(() => showToast('Copied to clipboard'));
    }
  }

  function toggleTheme(): void {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }

  function cycleModel(): void {
    setModelIdx((i) => (i + 1) % MODELS.length);
  }

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isLoading={conversationsLoading}
        error={conversationsError}
        onSelect={(id: string) => {
          setActiveId(id);
          setMobileOpen(false);
        }}
        onNew={handleNewChat}
        onRename={handleRename}
        onDelete={handleDelete}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        theme={theme}
        onToggleTheme={toggleTheme}
        user={user}
        onLogout={handleLogout}
      />

      <MainChat
        conversation={activeConv}
        messages={messages}
        messagesLoading={messagesLoading}
        messagesError={messagesError}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNewChat={handleNewChat}
        onMobileMenu={() => setMobileOpen((m) => !m)}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        isSending={isSending}
        model={MODELS[modelIdx]}
        onModelClick={cycleModel}
        onPickSuggestion={(prompt: string) => setInput(prompt)}
        onCopy={handleCopy}
        onRegenerate={handleRegenerate}
        onEdit={handleEdit}
      />

      <div
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          zIndex: 1000,
        }}
      >
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <AuthGuard>
      <AppContent />
    </AuthGuard>
  );
}