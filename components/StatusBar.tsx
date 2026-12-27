'use client';

import React from 'react';
import { Link2, Link2Off } from 'lucide-react';
import { formatReadingTime } from '@/lib/markdown-utils';
import type { DocumentStats, ViewMode } from '@/lib/types';

export interface StatusBarProps {
  stats: DocumentStats;
  syncScroll: boolean;
  viewMode: ViewMode;
  onToggleSyncScroll: () => void;
}

export function StatusBar({
  stats,
  syncScroll,
  viewMode,
  onToggleSyncScroll,
}: StatusBarProps) {
  return (
    <footer
      className="print-hide flex h-8 shrink-0 items-center justify-between gap-3 border-t px-3 sm:px-4 text-[11.5px] tabular-nums"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
      aria-label="Document statistics"
    >
      <div className="flex items-center gap-2 min-w-0 truncate">
        <span data-testid="stat-words">
          {stats.words.toLocaleString()} {stats.words === 1 ? 'word' : 'words'}
        </span>
        <span aria-hidden="true">·</span>
        <span data-testid="stat-chars">
          {stats.characters.toLocaleString()} chars
        </span>
        <span className="hidden sm:inline" aria-hidden="true">·</span>
        <span className="hidden sm:inline" data-testid="stat-lines">
          {stats.lines.toLocaleString()} {stats.lines === 1 ? 'line' : 'lines'}
        </span>
        <span className="hidden min-[440px]:inline" aria-hidden="true">·</span>
        <span className="hidden min-[440px]:inline" data-testid="stat-reading-time">
          {formatReadingTime(stats.readingTimeMinutes)}
        </span>
      </div>

      <div className="hidden md:flex items-center gap-3 shrink-0">
        {viewMode === 'split' && (
          <button
            type="button"
            onClick={onToggleSyncScroll}
            aria-pressed={syncScroll}
            className="marque-focus inline-flex h-6 items-center gap-1.5 rounded px-1.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{
              color: syncScroll ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {syncScroll ? (
              <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Link2Off className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>Sync scroll</span>
          </button>
        )}
      </div>
    </footer>
  );
}
