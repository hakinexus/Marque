'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ClipboardPaste,
  Columns2,
  Download,
  Eye,
  FileCode2,
  FileText,
  List,
  Moon,
  MoreHorizontal,
  PenLine,
  Printer,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  X,
  BookOpen,
} from 'lucide-react';
import { FONT_OPTIONS, THEME_OPTIONS } from '@/lib/constants';
import type { FontStyle, MobileMode, ThemeId, ViewMode } from '@/lib/types';
import { ExportMenu } from './ExportMenu';
import { ThemePopover } from './ThemePopover';

export interface ToolbarProps {
  viewMode: ViewMode;
  mobileMode: MobileMode;
  theme: ThemeId;
  font: FontStyle;
  showLineNumbers: boolean;
  syncScroll: boolean;
  showEditorToolbar: boolean;
  tocOpen: boolean;
  hasContent: boolean;
  onViewModeChange: (mode: ViewMode) => void;
  onMobileModeChange: (mode: MobileMode) => void;
  onThemeChange: (theme: ThemeId) => void;
  onCycleTheme: () => void;
  onFontChange: (font: FontStyle) => void;
  onToggleLineNumbers: () => void;
  onToggleSyncScroll: () => void;
  onToggleEditorToolbar: () => void;
  onToggleToc: () => void;
  onPaste: () => void;
  onClear: () => void;
  onUploadClick: () => void;
  onCopyMarkdown: () => Promise<boolean>;
  onCopyRichHtml: () => Promise<boolean>;
  onDownloadMd: () => void;
  onDownloadHtml: () => void;
  onPrint: () => void;
  onLoadShowcase: () => void;
}

const DESKTOP_MODES: Array<{ id: ViewMode; label: string; icon: React.ElementType; key: string }> = [
  { id: 'write', label: 'Write', icon: PenLine, key: '1' },
  { id: 'split', label: 'Split', icon: Columns2, key: '2' },
  { id: 'preview', label: 'Preview', icon: Eye, key: '3' },
];

export function Toolbar(props: ToolbarProps) {
  const {
    viewMode,
    mobileMode,
    theme,
    font,
    showLineNumbers,
    syncScroll,
    showEditorToolbar,
    tocOpen,
    hasContent,
    onViewModeChange,
    onMobileModeChange,
    onThemeChange,
    onCycleTheme,
    onFontChange,
    onToggleLineNumbers,
    onToggleSyncScroll,
    onToggleEditorToolbar,
    onToggleToc,
    onPaste,
    onClear,
    onUploadClick,
    onCopyMarkdown,
    onCopyRichHtml,
    onDownloadMd,
    onDownloadHtml,
    onPrint,
    onLoadShowcase,
  } = props;

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  useEffect(() => {
    if (!mobileSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSheetOpen]);

  const ThemeIcon = theme === 'obsidian' ? Moon : theme === 'sepia' ? BookOpen : Sun;

  return (
    <>
      <header
        className="print-hide shrink-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Primary Top Bar */}
        <div className="flex h-[52px] w-full items-center justify-between gap-2 px-3 sm:px-4 md:gap-6">
          {/* Brand Wordmark */}
          <div className="flex items-center shrink-0">
            <span
              className="text-[17px] font-semibold tracking-[-0.03em] whitespace-nowrap shrink-0 select-none"
              style={{ color: 'var(--text-heading)' }}
            >
              Marque
            </span>
          </div>

          {/* Desktop Center View Switcher */}
          <div
            className="hidden md:flex items-center gap-0.5 rounded-lg border p-0.5 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            role="tablist"
            aria-label="Editor view mode"
          >
            {DESKTOP_MODES.map(({ id, label, icon: Icon, key }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onViewModeChange(id)}
                  title={`${label} (Cmd/Ctrl+${key})`}
                  className="marque-focus relative inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                  style={{
                    color: active ? 'var(--text-heading)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-view-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-md"
                      style={{
                        backgroundColor: 'var(--bg-active-segment)',
                        boxShadow: 'var(--shadow-segment)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Right Controls */}
          <div className="hidden md:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPaste}
              aria-label="Paste from clipboard"
              title="Paste from clipboard"
              className="marque-focus inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ClipboardPaste className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Paste</span>
            </button>

            <button
              type="button"
              onClick={onUploadClick}
              aria-label="Upload markdown file"
              title="Open .md or .txt file"
              className="marque-focus inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Open</span>
            </button>

            <div
              className="mx-1 h-4 w-px shrink-0"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={onToggleToc}
              aria-expanded={tocOpen}
              aria-label="Toggle table of contents"
              title="Table of contents"
              className="marque-focus inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{
                backgroundColor: tocOpen ? 'var(--bg-surface)' : 'transparent',
                color: tocOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>

            <ThemePopover
              theme={theme}
              font={font}
              showLineNumbers={showLineNumbers}
              syncScroll={syncScroll}
              showEditorToolbar={showEditorToolbar}
              onThemeChange={onThemeChange}
              onFontChange={onFontChange}
              onToggleLineNumbers={onToggleLineNumbers}
              onToggleSyncScroll={onToggleSyncScroll}
              onToggleEditorToolbar={onToggleEditorToolbar}
              onLoadShowcase={onLoadShowcase}
            />

            <div className="ml-1">
              <ExportMenu
                onCopyMarkdown={onCopyMarkdown}
                onCopyRichHtml={onCopyRichHtml}
                onDownloadMd={onDownloadMd}
                onDownloadHtml={onDownloadHtml}
                onPrint={onPrint}
                disabled={!hasContent}
              />
            </div>
          </div>

          {/* Mobile Right Quick Actions (>= 44px tap targets, fits down to 320px) */}
          <div className="flex md:hidden items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onPaste}
              aria-label="Paste from clipboard"
              className="marque-focus inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer active:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-primary)' }}
            >
              <ClipboardPaste className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="hidden min-[380px]:inline">Paste</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={!hasContent}
              aria-label="Clear editor"
              className="marque-focus inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer active:bg-[var(--bg-surface)] disabled:opacity-35"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Switch theme (current: ${theme})`}
              className="marque-focus inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer active:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ThemeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-label="More actions"
              aria-expanded={mobileSheetOpen}
              className="marque-focus inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer active:bg-[var(--bg-surface)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Sticky Segmented Toggle Row (Write | Preview) */}
        <div
          className="flex md:hidden h-12 items-center justify-center border-t px-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="grid w-full max-w-[360px] grid-cols-2 rounded-lg border p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            role="tablist"
            aria-label="Mobile view switcher"
          >
            {(
              [
                { id: 'write' as const, label: 'Write', icon: PenLine },
                { id: 'preview' as const, label: 'Preview', icon: Eye },
              ]
            ).map(({ id, label, icon: Icon }) => {
              const active = mobileMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onMobileModeChange(id)}
                  className="marque-focus relative inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer"
                  style={{
                    color: active ? 'var(--text-heading)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-view-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-md"
                      style={{
                        backgroundColor: 'var(--bg-active-segment)',
                        boxShadow: 'var(--shadow-segment)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Sheet for Secondary Actions, Theme/Font, ToC, Export */}
      <AnimatePresence>
        {mobileSheetOpen && (
          <>
            <motion.div
              key="mobile-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileSheetOpen(false)}
              className="print-hide md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <motion.div
              key="mobile-sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Document actions and settings"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="print-hide md:hidden fixed inset-x-0 bottom-0 z-50 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t px-4 pt-2 pb-safe marque-scroll"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              <div
                className="mx-auto mb-3 mt-1 h-1 w-10 rounded-full"
                style={{ backgroundColor: 'var(--border-strong)' }}
                aria-hidden="true"
              />

              <div className="mb-3 flex items-center justify-between">
                <h2
                  className="text-sm font-semibold"
                  style={{ color: 'var(--text-heading)' }}
                >
                  Options
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close options"
                  className="marque-focus inline-flex h-11 w-11 items-center justify-center rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Theme Picker */}
              <p className="mb-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Theme
              </p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onThemeChange(opt.id)}
                      aria-pressed={active}
                      className="marque-focus flex min-h-[48px] flex-col items-start justify-center gap-1 rounded-xl border px-3 py-2 text-left cursor-pointer"
                      style={{
                        borderColor: active ? 'var(--accent-focus)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                      }}
                    >
                      <span
                        className="h-3 w-8 rounded-sm border"
                        style={{ backgroundColor: opt.canvas, borderColor: opt.border }}
                      />
                      <span
                        className="text-xs font-medium whitespace-nowrap"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {opt.label.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Font Picker */}
              <p className="mb-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Preview Font
              </p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {FONT_OPTIONS.map((opt) => {
                  const active = font === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onFontChange(opt.id)}
                      aria-pressed={active}
                      className="marque-focus flex min-h-[44px] items-center justify-center rounded-xl border px-2 text-xs font-medium whitespace-nowrap cursor-pointer"
                      style={{
                        borderColor: active ? 'var(--accent-focus)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {opt.label.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              {/* Quick Actions */}
              <div
                className="space-y-1 border-t pt-3 mb-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <SheetRow
                  icon={List}
                  label="Table of contents"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onToggleToc();
                  }}
                />
                <SheetRow
                  icon={Upload}
                  label="Open .md or .txt file"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onUploadClick();
                  }}
                />
                <SheetRow
                  icon={Check}
                  label={showLineNumbers ? 'Hide line numbers in code' : 'Show line numbers in code'}
                  onClick={() => onToggleLineNumbers()}
                />
                <SheetRow
                  icon={RotateCcw}
                  label="Restore showcase document"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onLoadShowcase();
                  }}
                />
              </div>

              {/* Export Section */}
              <p className="mb-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Export
              </p>
              <div className="space-y-1 pb-4">
                <SheetRow
                  icon={FileText}
                  label="Copy raw Markdown"
                  disabled={!hasContent}
                  onClick={async () => {
                    await onCopyMarkdown();
                    setMobileSheetOpen(false);
                  }}
                />
                <SheetRow
                  icon={FileCode2}
                  label="Copy styled HTML"
                  disabled={!hasContent}
                  onClick={async () => {
                    await onCopyRichHtml();
                    setMobileSheetOpen(false);
                  }}
                />
                <SheetRow
                  icon={Download}
                  label="Download .md"
                  disabled={!hasContent}
                  onClick={() => {
                    onDownloadMd();
                    setMobileSheetOpen(false);
                  }}
                />
                <SheetRow
                  icon={Download}
                  label="Download .html"
                  disabled={!hasContent}
                  onClick={() => {
                    onDownloadHtml();
                    setMobileSheetOpen(false);
                  }}
                />
                <SheetRow
                  icon={Printer}
                  label="Print / Save as PDF"
                  disabled={!hasContent}
                  onClick={() => {
                    setMobileSheetOpen(false);
                    window.setTimeout(onPrint, 120);
                  }}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

interface SheetRowProps {
  icon: React.ElementType;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

function SheetRow({ icon: Icon, label, disabled, onClick }: SheetRowProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="marque-focus flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors duration-100 cursor-pointer active:bg-[var(--bg-surface)] disabled:opacity-40"
      style={{ color: 'var(--text-primary)' }}
    >
      <Icon
        className="h-4 w-4 shrink-0"
        style={{ color: 'var(--text-secondary)' }}
        aria-hidden="true"
      />
      <span className="truncate">{label}</span>
    </button>
  );
}
