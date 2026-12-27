'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
  Printer,
} from 'lucide-react';

export interface ExportMenuProps {
  onCopyMarkdown: () => Promise<boolean>;
  onCopyRichHtml: () => Promise<boolean>;
  onDownloadMd: () => void;
  onDownloadHtml: () => void;
  onPrint: () => void;
  disabled?: boolean;
}

export function ExportMenu({
  onCopyMarkdown,
  onCopyRichHtml,
  onDownloadMd,
  onDownloadHtml,
  onPrint,
  disabled,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const runCopy = async (key: string, fn: () => Promise<boolean>) => {
    const ok = await fn();
    if (ok) {
      setDoneKey(key);
      window.setTimeout(() => {
        setDoneKey((prev) => (prev === key ? null : prev));
        setOpen(false);
      }, 650);
    }
  };

  return (
    <div ref={wrapperRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="menu"
        className="marque-focus inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-opacity duration-150 cursor-pointer hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-ink)',
        }}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Export</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="export-menu"
            role="menu"
            aria-label="Export options"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-xl border p-1.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <MenuItem
              icon={doneKey === 'md' ? Check : Copy}
              label={doneKey === 'md' ? 'Copied Markdown!' : 'Copy Raw Markdown'}
              hint="Plain text"
              highlight={doneKey === 'md'}
              onClick={() => runCopy('md', onCopyMarkdown)}
            />
            <MenuItem
              icon={doneKey === 'html' ? Check : FileText}
              label={doneKey === 'html' ? 'Copied Styled HTML!' : 'Copy Styled HTML'}
              hint="Notion, Docs, Email"
              highlight={doneKey === 'html'}
              onClick={() => runCopy('html', onCopyRichHtml)}
            />

            <div
              className="my-1.5 h-px w-full"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              role="separator"
            />

            <MenuItem
              icon={Download}
              label="Download .md"
              hint="Source file"
              onClick={() => {
                onDownloadMd();
                setOpen(false);
              }}
            />
            <MenuItem
              icon={FileCode2}
              label="Download .html"
              hint="Standalone page"
              onClick={() => {
                onDownloadHtml();
                setOpen(false);
              }}
            />
            <MenuItem
              icon={Printer}
              label="Print / Save as PDF"
              hint="Light layout"
              onClick={() => {
                setOpen(false);
                window.setTimeout(onPrint, 60);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface MenuItemProps {
  icon: React.ElementType;
  label: string;
  hint: string;
  highlight?: boolean;
  onClick: () => void;
}

function MenuItem({ icon: Icon, label, hint, highlight, onClick }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="marque-focus flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-100 cursor-pointer hover:bg-[var(--bg-surface)]"
      style={{
        backgroundColor: highlight ? 'var(--success-bg)' : undefined,
      }}
    >
      <Icon
        className="h-4 w-4 shrink-0"
        style={{ color: highlight ? 'var(--success)' : 'var(--text-secondary)' }}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-[13px] font-medium leading-tight"
          style={{ color: highlight ? 'var(--success)' : 'var(--text-primary)' }}
        >
          {label}
        </span>
        <span
          className="block truncate text-[11px] leading-tight mt-0.5"
          style={{ color: 'var(--text-muted)' }}
        >
          {hint}
        </span>
      </span>
    </button>
  );
}
