'use client';
import { useState } from 'react';
import {
  MessageSquare,
  Plus,
  Search,
  MoreHorizontal,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Trash2,
  LogOut,
  Loader2,
} from 'lucide-react';
import type { AuthUser } from '@/lib/auth/auth.types';
import styles from './Sidebar.module.css';
import { Conversation } from '@/lib/types/conversation';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isLoading: boolean;
  error: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  searchQuery: string;
  onSearch: (value: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  user: AuthUser | null;
  onLogout: () => void;
}

const DAY_MS = 1000 * 60 * 60 * 24;

function daysSince(iso: string): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 999;
  return Math.floor((Date.now() - t) / DAY_MS);
}

export default function Sidebar({
  conversations,
  activeId,
  isLoading,
  error,
  onSelect,
  onNew,
  onRename,
  onDelete,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  searchQuery,
  onSearch,
  theme,
  onToggleTheme,
  user,
  onLogout,
}: SidebarProps) {
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const filtered = conversations.filter((c) =>
    (c.title ?? '').toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const groups: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  };

  filtered.forEach((c) => {
    const days = daysSince(c.updatedAt);
    if (days <= 0) groups.Today.push(c);
    else if (days === 1) groups.Yesterday.push(c);
    else if (days <= 7) groups['Previous 7 Days'].push(c);
    else groups.Older.push(c);
  });

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    : 'JD';

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : 'Guest';

  const hasConversations = filtered.length > 0;

  return (
    <aside
      className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''} ${mobileOpen ? styles.mobileOpen : ''}`}
    >
      <div className={styles.header}>
        <div className={styles.brand}>
          <MessageSquare size={24} color="var(--color-primary)" />
          {!collapsed && <span>Conversa</span>}
        </div>
        <button
          className={styles.collapseBtn}
          onClick={onToggleCollapse}
          data-tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
        </button>
      </div>

      <div className={styles.newChat}>
        <button className={styles.newChatBtn} onClick={onNew}>
          <Plus size={18} />
          {!collapsed && <span>New chat</span>}
        </button>
      </div>

      {!collapsed && (
        <div className={styles.search}>
          <div className={styles.searchWrapper}>
            <Search size={16} />
            <input
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search conversations..."
            />
          </div>
        </div>
      )}

      <div className={styles.conversations}>
        {isLoading && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: 'var(--spacing-4)',
              color: 'var(--color-text-tertiary)',
            }}
          >
            <Loader2 size={16} className="spin" />
          </div>
        )}

        {!isLoading && error && (
          <div
            role="alert"
            style={{
              padding: 'var(--spacing-3)',
              fontSize: '0.75rem',
              color: 'var(--color-danger)',
            }}
          >
            {error}
          </div>
        )}

        {!isLoading && !error && !hasConversations && !collapsed && (
          <div
            style={{
              padding: 'var(--spacing-3)',
              fontSize: '0.75rem',
              color: 'var(--color-text-tertiary)',
              textAlign: 'center',
            }}
          >
            No conversations yet
          </div>
        )}

        {!isLoading &&
          !error &&
          Object.entries(groups).map(([label, list]) =>
            list.length === 0 ? null : (
              <div key={label}>
                <div className={styles.sectionLabel}>{label}</div>
                {list.map((conv) => (
                  <div
                    key={conv.id}
                    className={`${styles.convItem} ${conv.id === activeId ? styles.active : ''}`}
                    onClick={() => onSelect(conv.id)}
                  >
                    <span className={styles.convTitle}>
                      {conv.title ?? 'Untitled'}
                    </span>
                    <button
                      className={styles.convMenu}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuFor(menuFor === conv.id ? null : conv.id);
                      }}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                    {menuFor === conv.id && (
                      <div className={styles.menu}>
                        <button
                          onClick={() => {
                            const t = prompt(
                              'Rename conversation',
                              conv.title ?? '',
                            );
                            if (t !== null && t.trim()) {
                              onRename(conv.id, t.trim());
                            }
                            setMenuFor(null);
                          }}
                        >
                          <Edit2 size={14} /> Rename
                        </button>
                        <button
                          className={styles.danger}
                          onClick={() => {
                            onDelete(conv.id);
                            setMenuFor(null);
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ),
          )}
      </div>

      <div className={styles.footer}>
        <div className={styles.profile}>
          <div className={styles.avatar}>{initials}</div>
          {!collapsed && (
            <div className={styles.profileInfo}>
              <span className={styles.name}>{displayName}</span>
              <span className={styles.plan}>
                {user ? user.role : 'Not signed in'}
              </span>
            </div>
          )}
        </div>
        <button
          className={styles.settingsBtn}
          onClick={onLogout}
          data-tooltip="Sign out"
        >
          <LogOut size={18} />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}