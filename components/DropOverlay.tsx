'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileUp } from 'lucide-react';

export interface DropOverlayProps {
  visible: boolean;
}

export function DropOverlay({ visible }: DropOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="drop-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="print-hide pointer-events-none fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 78%, transparent)',
          }}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-10 py-9 text-center"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--accent-focus)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <FileUp
              className="h-8 w-8"
              style={{ color: 'var(--accent-focus)' }}
              aria-hidden="true"
            />
            <div>
              <p
                className="text-base font-semibold tracking-tight"
                style={{ color: 'var(--text-heading)' }}
              >
                Drop to open in Marque
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Supports .md, .markdown, and .txt files
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
