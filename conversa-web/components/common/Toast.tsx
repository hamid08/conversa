'use client';
import { Info } from 'lucide-react';
import styles from './Toast.module.css';

interface ToastProps {
  message: string;
}

export default function Toast({ message }: ToastProps) {
  return (
    <div className={styles.toast}>
      <Info size={16} color="var(--color-primary)" />
      <span>{message}</span>
    </div>
  );
}