'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="print-hide fixed bottom-12 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-xl max-w-[calc(100vw-24px)]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-popover)',
          }}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Check
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--success)' }}
              aria-hidden="true"
            />
            <span className="truncate">{toast.text}</span>
          </span>

          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss();
              }}
              className="marque-focus inline-flex min-h-[28px] items-center gap-1 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity duration-150 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
              }}
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{toast.undoLabel ?? 'Undo'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="marque-focus inline-flex h-6 w-6 items-center justify-center rounded-md shrink-0 cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
