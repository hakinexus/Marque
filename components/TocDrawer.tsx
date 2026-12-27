'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { List, X } from 'lucide-react';
import type { TocHeading } from '@/lib/types';

export interface TocDrawerProps {
  open: boolean;
  headings: TocHeading[];
  activeId: string | null;
  onClose: () => void;
  onSelectHeading: (id: string) => void;
}

export function TocDrawer({
  open,
  headings,
  activeId,
  onClose,
  onSelectHeading,
}: TocDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="toc-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="print-hide fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.aside
            key="toc-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Table of contents"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="print-hide fixed right-0 top-0 bottom-0 z-50 flex w-[min(320px,88vw)] flex-col border-l backdrop-blur-xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <div
              className="flex h-13 shrink-0 items-center justify-between border-b px-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <List
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <h2
                  className="text-sm font-semibold tracking-tight"
                  style={{ color: 'var(--text-heading)' }}
                >
                  Contents
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close table of contents"
                className="marque-focus inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav
              className="marque-scroll flex-1 overflow-y-auto px-3 py-4"
              aria-label="Document outline"
            >
              {headings.length === 0 ? (
                <div
                  className="px-2 py-8 text-center text-xs leading-relaxed"
                  style={{ color: 'var(--text-muted)' }}
                >
                  No headings yet. Add <code className="font-mono">#</code>,{' '}
                  <code className="font-mono">##</code>, or{' '}
                  <code className="font-mono">###</code> headings to build an outline.
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {headings.map((heading) => {
                    const isActive = activeId === heading.id;
                    const indentClass =
                      heading.level === 1
                        ? 'pl-2.5 font-medium'
                        : heading.level === 2
                          ? 'pl-5'
                          : 'pl-8 text-[12.5px]';

                    return (
                      <li key={heading.id}>
                        <button
                          type="button"
                          onClick={() => onSelectHeading(heading.id)}
                          dir="auto"
                          className={`marque-focus flex min-h-[40px] md:min-h-[34px] w-full items-center rounded-md pr-2.5 py-1.5 text-left text-[13px] leading-snug transition-colors duration-150 cursor-pointer ${indentClass}`}
                          style={{
                            backgroundColor: isActive
                              ? 'var(--bg-surface)'
                              : 'transparent',
                            color: isActive
                              ? 'var(--text-heading)'
                              : heading.level === 1
                                ? 'var(--text-primary)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          <span className="truncate">{heading.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </nav>

            <div
              className="shrink-0 border-t px-4 py-2.5 text-[11px] tabular-nums"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {headings.length} {headings.length === 1 ? 'section' : 'sections'}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
