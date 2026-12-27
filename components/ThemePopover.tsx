'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { FONT_OPTIONS, THEME_OPTIONS } from '@/lib/constants';
import type { FontStyle, ThemeId } from '@/lib/types';

export interface ThemePopoverProps {
  theme: ThemeId;
  font: FontStyle;
  showLineNumbers: boolean;
  syncScroll: boolean;
  showEditorToolbar: boolean;
  onThemeChange: (theme: ThemeId) => void;
  onFontChange: (font: FontStyle) => void;
  onToggleLineNumbers: () => void;
  onToggleSyncScroll: () => void;
  onToggleEditorToolbar: () => void;
  onLoadShowcase: () => void;
}

export function ThemePopover({
  theme,
  font,
  showLineNumbers,
  syncScroll,
  showEditorToolbar,
  onThemeChange,
  onFontChange,
  onToggleLineNumbers,
  onToggleSyncScroll,
  onToggleEditorToolbar,
  onLoadShowcase,
}: ThemePopoverProps) {
  const [open, setOpen] = useState(false);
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

  return (
    <div ref={wrapperRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Theme and typography settings"
        title="Appearance & settings"
        className="marque-focus inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)]"
        style={{
          backgroundColor: open ? 'var(--bg-surface)' : 'transparent',
          color: open ? 'var(--text-primary)' : 'var(--text-secondary)',
        }}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="theme-popover"
            role="dialog"
            aria-label="Appearance settings"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            {/* Theme */}
            <div>
              <p
                className="mb-2 text-[11px] font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                Theme
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onThemeChange(opt.id)}
                      aria-pressed={active}
                      className="marque-focus flex flex-col items-start gap-2 rounded-lg border p-2 text-left transition-colors duration-150 cursor-pointer"
                      style={{
                        borderColor: active
                          ? 'var(--accent-focus)'
                          : 'var(--border-subtle)',
                        backgroundColor: active
                          ? 'var(--bg-surface)'
                          : 'transparent',
                      }}
                    >
                      <span
                        className="flex h-6 w-full items-center justify-between rounded-md border px-1.5"
                        style={{
                          backgroundColor: opt.canvas,
                          borderColor: opt.border,
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: opt.ink }}
                        />
                        {active && (
                          <Check
                            className="h-3 w-3"
                            style={{ color: opt.ink }}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span
                        className="text-[11px] font-medium leading-tight whitespace-nowrap"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {opt.label.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview Typography */}
            <div className="mt-4">
              <p
                className="mb-2 text-[11px] font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                Preview Typography
              </p>
              <div className="space-y-1">
                {FONT_OPTIONS.map((opt) => {
                  const active = font === opt.id;
                  const sampleClass =
                    opt.id === 'serif'
                      ? 'font-serif'
                      : opt.id === 'github'
                        ? 'font-[system-ui]'
                        : 'font-sans';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onFontChange(opt.id)}
                      aria-pressed={active}
                      className="marque-focus flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors duration-100 cursor-pointer hover:bg-[var(--bg-surface)]"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : undefined,
                      }}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`w-6 text-center text-sm font-semibold ${sampleClass}`}
                          style={{ color: 'var(--text-heading)' }}
                        >
                          {opt.sample}
                        </span>
                        <span
                          className="text-[13px] font-medium"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {opt.label}
                        </span>
                      </span>
                      {active && (
                        <Check
                          className="h-3.5 w-3.5"
                          style={{ color: 'var(--text-primary)' }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toggles */}
            <div
              className="mt-3.5 space-y-1 border-t pt-3"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <ToggleRow
                label="Line numbers in code"
                checked={showLineNumbers}
                onToggle={onToggleLineNumbers}
              />
              <ToggleRow
                label="Synchronized scrolling"
                checked={syncScroll}
                onToggle={onToggleSyncScroll}
              />
              <ToggleRow
                label="Formatting bar"
                checked={showEditorToolbar}
                onToggle={onToggleEditorToolbar}
              />
            </div>

            <div
              className="mt-2.5 border-t pt-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => {
                  onLoadShowcase();
                  setOpen(false);
                }}
                className="marque-focus flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-100 cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restore showcase document</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ label, checked, onToggle }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="marque-focus flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors duration-100 cursor-pointer hover:bg-[var(--bg-surface)]"
    >
      <span
        className="text-[12.5px]"
        style={{ color: 'var(--text-primary)' }}
      >
        {label}
      </span>
      <span
        className="relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-150"
        style={{
          backgroundColor: checked ? 'var(--accent)' : 'var(--border-strong)',
        }}
        aria-hidden="true"
      >
        <span
          className="inline-block h-3 w-3 rounded-full transition-transform duration-150"
          style={{
            backgroundColor: checked ? 'var(--accent-ink)' : 'var(--bg-elevated)',
            transform: checked ? 'translateX(14px)' : 'translateX(2px)',
          }}
        />
      </span>
    </button>
  );
}
