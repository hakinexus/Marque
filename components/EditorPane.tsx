'use client';

import React, { useCallback } from 'react';
import {
  Bold,
  Code2,
  Heading2,
  Italic,
  Link2,
  Table2,
  Trash2,
} from 'lucide-react';
import { insertMarkdownSnippet, insertTabIndent } from '@/lib/markdown-utils';
import type { SnippetAction } from '@/lib/types';

export interface EditorPaneProps {
  value: string;
  onChange: (value: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onScroll?: () => void;
  showFormattingToolbar: boolean;
  onClear?: () => void;
}

const SNIPPET_BUTTONS: Array<{
  action: SnippetAction;
  label: string;
  icon: React.ElementType;
  shortcut?: string;
}> = [
  { action: 'bold', label: 'Bold', icon: Bold, shortcut: 'B' },
  { action: 'italic', label: 'Italic', icon: Italic, shortcut: 'I' },
  { action: 'heading', label: 'Heading', icon: Heading2 },
  { action: 'link', label: 'Link', icon: Link2 },
  { action: 'code', label: 'Code block', icon: Code2 },
  { action: 'table', label: 'Table', icon: Table2 },
];

export const EditorPane = React.memo(function EditorPane({
  value,
  onChange,
  textareaRef,
  onScroll,
  showFormattingToolbar,
  onClear,
}: EditorPaneProps) {
  const applyResult = useCallback(
    (next: { value: string; selectionStart: number; selectionEnd: number }) => {
      onChange(next.value);
      window.requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus({ preventScroll: true });
        el.setSelectionRange(next.selectionStart, next.selectionEnd);
      });
    },
    [onChange, textareaRef]
  );

  const handleSnippet = useCallback(
    (action: SnippetAction) => {
      const el = textareaRef.current;
      const start = el?.selectionStart ?? value.length;
      const end = el?.selectionEnd ?? value.length;
      applyResult(insertMarkdownSnippet(value, start, end, action));
    },
    [value, textareaRef, applyResult]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const el = e.currentTarget;
        applyResult(
          insertTabIndent(el.value, el.selectionStart, el.selectionEnd, e.shiftKey)
        );
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'b') {
          e.preventDefault();
          handleSnippet('bold');
        } else if (key === 'i') {
          e.preventDefault();
          handleSnippet('italic');
        }
      }
    },
    [applyResult, handleSnippet]
  );

  return (
    <div
      className="print-hide flex h-full min-h-0 min-w-0 w-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {showFormattingToolbar && (
        <div
          className="flex h-11 shrink-0 items-center justify-between gap-2 border-b px-2.5 sm:px-4 overflow-x-auto marque-code-scroll"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
          }}
          role="toolbar"
          aria-label="Formatting shortcuts"
        >
          <div className="flex items-center gap-0.5 shrink-0">
            {SNIPPET_BUTTONS.map(({ action, label, icon: Icon, shortcut }) => (
              <button
                key={action}
                type="button"
                onClick={() => handleSnippet(action)}
                aria-label={label}
                title={shortcut ? `${label} (Cmd/Ctrl+${shortcut})` : label}
                className="marque-focus inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer shrink-0 hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Icon className="h-4 w-4 sm:h-[15px] sm:w-[15px]" aria-hidden="true" />
              </button>
            ))}
          </div>

          {onClear && value.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear editor"
              title="Clear editor"
              className="marque-focus hidden md:inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      <div className="relative min-h-0 flex-1 w-full">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={onScroll}
          aria-label="Markdown editor"
          placeholder="Start writing in Markdown…"
          spellCheck={false}
          autoCapitalize="sentences"
          autoCorrect="off"
          data-testid="editor-textarea"
          className="marque-editor-textarea marque-scroll h-full w-full resize-none border-0 px-5 py-6 sm:px-7 sm:py-8 lg:px-9 lg:py-9 focus:outline-none"
        />
      </div>
    </div>
  );
});
