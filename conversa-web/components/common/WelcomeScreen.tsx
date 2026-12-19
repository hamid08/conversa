'use client';
import { Sparkles, PenLine, BookOpen, Code, BarChart3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { SUGGESTIONS } from '@/lib/mockData';
import styles from './WelcomeScreen.module.css';

interface WelcomeScreenProps {
  onPick: (prompt: string) => void;
}

const ICONS: Record<string, LucideIcon> = {
  'pen-line': PenLine,
  'book-open': BookOpen,
  code: Code,
  'bar-chart-3': BarChart3,
};

export default function WelcomeScreen({ onPick }: WelcomeScreenProps) {
  return (
    <div className={styles.welcome}>
      <div className={styles.icon}>
        <Sparkles size={32} />
      </div>
      <h1>What can I help you with?</h1>
      <p>Conversa is an AI assistant that can help you write, code, analyze, and learn.</p>
      <div className={styles.grid}>
        {SUGGESTIONS.map((s) => {
          const Icon = ICONS[s.icon] ?? Sparkles;
          return (
            <button key={s.title} className={styles.card} onClick={() => onPick(s.prompt)}>
              <Icon size={20} color="var(--color-primary)" />
              <span className={styles.title}>{s.title}</span>
              <span className={styles.desc}>{s.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}