'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import DOMPurify from 'dompurify';
import {
  DEFAULT_PREFERENCES,
  SHOWCASE_MARKDOWN,
  STORAGE_KEYS,
  THEME_OPTIONS,
} from '@/lib/constants';
import {
  buildStandaloneHtml,
  clampSplitRatio,
  computeDocumentStats,
  extractDocumentTitle,
  extractTocHeadings,
  toSafeFilename,
} from '@/lib/markdown-utils';
import {
  copyPlainText,
  copyRichHtml,
  readClipboardText,
  triggerFileDownload,
} from '@/lib/clipboard';
import type { FontStyle, MobileMode, ThemeId, ViewMode } from '@/lib/types';
import { Toolbar } from './Toolbar';
import { EditorPane } from './EditorPane';
import { PreviewPane } from './PreviewPane';
import { TocDrawer } from './TocDrawer';
import { StatusBar } from './StatusBar';
import { Toast, type ToastMessage } from './Toast';
import { DropOverlay } from './DropOverlay';

function applyThemeToDocument(theme: ThemeId) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (theme === 'obsidian') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function isValidTheme(value: string | null): value is ThemeId {
  return value === 'obsidian' || value === 'paper' || value === 'sepia';
}

function isValidFont(value: string | null): value is FontStyle {
  return value === 'sans' || value === 'github' || value === 'serif';
}

function isValidViewMode(value: string | null): value is ViewMode {
  return value === 'write' || value === 'split' || value === 'preview';
}

function isValidMobileMode(value: string | null): value is MobileMode {
  return value === 'write' || value === 'preview';
}

function readCleanExportHtml(proseEl: HTMLElement | null): string {
  if (!proseEl) return '';
  const clone = proseEl.cloneNode(true) as HTMLElement;
  // Strip interactive controls (copy/wrap/diagram toggle buttons) from exported HTML
  clone.querySelectorAll('button').forEach((btn) => btn.remove());
  return DOMPurify.sanitize(clone.innerHTML, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover'],
  });
}

export function MarqueApp() {
  const [markdown, setMarkdown] = useState<string>(SHOWCASE_MARKDOWN);
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_PREFERENCES.theme);
  const [font, setFont] = useState<FontStyle>(DEFAULT_PREFERENCES.font);
  const [viewMode, setViewMode] = useState<ViewMode>(DEFAULT_PREFERENCES.viewMode);
  const [mobileMode, setMobileMode] = useState<MobileMode>('preview');
  const [splitRatio, setSplitRatio] = useState<number>(DEFAULT_PREFERENCES.splitRatio);
  const [showLineNumbers, setShowLineNumbers] = useState<boolean>(
    DEFAULT_PREFERENCES.showLineNumbers
  );
  const [syncScroll, setSyncScroll] = useState<boolean>(DEFAULT_PREFERENCES.syncScroll);
  const [showEditorToolbar, setShowEditorToolbar] = useState<boolean>(
    DEFAULT_PREFERENCES.showEditorToolbar
  );
  const [hydrated, setHydrated] = useState(false);

  const [tocOpen, setTocOpen] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [isDraggingSplitter, setIsDraggingSplitter] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const proseRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);
  const scrollSourceRef = useRef<'editor' | 'preview' | null>(null);
  const scrollResetTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef(0);

  // Hydrate saved state from localStorage after mount (prevents SSR hydration mismatches)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const savedContent = window.localStorage.getItem(STORAGE_KEYS.content);
        if (savedContent !== null) {
          setMarkdown(savedContent);
        }

        const savedTheme = window.localStorage.getItem(STORAGE_KEYS.theme);
        if (isValidTheme(savedTheme)) {
          setTheme(savedTheme);
          applyThemeToDocument(savedTheme);
        } else {
          const prefersLight =
            window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;
          const resolved: ThemeId = prefersLight ? 'paper' : 'obsidian';
          setTheme(resolved);
          applyThemeToDocument(resolved);
        }

        const savedFont = window.localStorage.getItem(STORAGE_KEYS.font);
        if (isValidFont(savedFont)) setFont(savedFont);

        const savedView = window.localStorage.getItem(STORAGE_KEYS.viewMode);
        if (isValidViewMode(savedView)) setViewMode(savedView);

        const savedMobileView = window.localStorage.getItem(STORAGE_KEYS.mobileMode);
        if (isValidMobileMode(savedMobileView)) setMobileMode(savedMobileView);

        const savedSplit = window.localStorage.getItem(STORAGE_KEYS.splitRatio);
        if (savedSplit !== null) {
          setSplitRatio(clampSplitRatio(Number.parseFloat(savedSplit)));
        }

        const savedLineNums = window.localStorage.getItem(STORAGE_KEYS.showLineNumbers);
        if (savedLineNums !== null) setShowLineNumbers(savedLineNums === 'true');

        const savedSync = window.localStorage.getItem(STORAGE_KEYS.syncScroll);
        if (savedSync !== null) setSyncScroll(savedSync === 'true');

        const savedToolbar = window.localStorage.getItem(STORAGE_KEYS.showEditorToolbar);
        if (savedToolbar !== null) setShowEditorToolbar(savedToolbar === 'true');
      } catch {
        // Ignore storage errors (private mode, restricted iframes)
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist changes to localStorage after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.content, markdown);
    } catch {
      // Ignore quota errors
    }
  }, [markdown, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore
    }
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.font, font);
      window.localStorage.setItem(STORAGE_KEYS.viewMode, viewMode);
      window.localStorage.setItem(STORAGE_KEYS.mobileMode, mobileMode);
      window.localStorage.setItem(STORAGE_KEYS.splitRatio, splitRatio.toFixed(4));
      window.localStorage.setItem(STORAGE_KEYS.showLineNumbers, String(showLineNumbers));
      window.localStorage.setItem(STORAGE_KEYS.syncScroll, String(syncScroll));
      window.localStorage.setItem(STORAGE_KEYS.showEditorToolbar, String(showEditorToolbar));
    } catch {
      // Ignore
    }
  }, [
    hydrated,
    font,
    viewMode,
    mobileMode,
    splitRatio,
    showLineNumbers,
    syncScroll,
    showEditorToolbar,
  ]);

  const showToast = useCallback(
    (text: string, options?: { durationMs?: number; undoLabel?: string; onUndo?: () => void }) => {
      const id = ++toastSeqRef.current;
      setToast({
        id,
        text,
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
        toastTimerRef.current = null;
      }, options?.durationMs ?? 2800);
    },
    []
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (scrollResetTimerRef.current !== null) window.clearTimeout(scrollResetTimerRef.current);
    };
  }, []);

  // Derived stats & ToC
  const stats = useMemo(() => computeDocumentStats(markdown), [markdown]);
  const tocHeadings = useMemo(() => extractTocHeadings(markdown), [markdown]);

  // Keyboard shortcuts: Cmd/Ctrl + 1 (Write), 2 (Split), 3 (Preview), Escape (close ToC)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && tocOpen) {
        setTocOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        if (e.key === '1') {
          e.preventDefault();
          setViewMode('write');
        } else if (e.key === '2') {
          e.preventDefault();
          setViewMode('split');
        } else if (e.key === '3') {
          e.preventDefault();
          setViewMode('preview');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tocOpen]);

  // Drag-and-drop .md / .txt import anywhere on window
  const loadImportedFile = useCallback(
    async (file: File) => {
      const lower = file.name.toLowerCase();
      const isSupported =
        lower.endsWith('.md') ||
        lower.endsWith('.markdown') ||
        lower.endsWith('.txt') ||
        file.type === 'text/markdown' ||
        file.type === 'text/plain';

      if (!isSupported) {
        showToast('Please choose a .md, .markdown, or .txt file.');
        return;
      }

      try {
        const text = await file.text();
        const previous = markdown;
        setMarkdown(text);
        showToast(`Opened ${file.name}`, {
          durationMs: 5000,
          undoLabel: 'Undo',
          onUndo: () => setMarkdown(previous),
        });
      } catch {
        showToast('Unable to read that file.');
      }
    },
    [markdown, showToast]
  );

  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFile(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingFile(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        void loadImportedFile(file);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [loadImportedFile]);

  // Synchronized proportional scroll between editor and preview
  const updateActiveHeading = useCallback(() => {
    const container = previewScrollRef.current;
    const prose = proseRef.current;
    if (!container || !prose || tocHeadings.length === 0) return;

    const top = container.scrollTop;
    let currentId: string | null = tocHeadings[0]?.id ?? null;

    for (const heading of tocHeadings) {
      const el = prose.querySelector<HTMLElement>(`[id="${CSS.escape(heading.id)}"]`);
      if (el && el.offsetTop - 90 <= top) {
        currentId = heading.id;
      }
    }
    setActiveHeadingId(currentId);
  }, [tocHeadings]);

  const handleEditorScroll = useCallback(() => {
    if (!syncScroll || viewMode !== 'split') return;
    if (scrollSourceRef.current === 'preview') return;

    const editor = textareaRef.current;
    const preview = previewScrollRef.current;
    if (!editor || !preview) return;

    const maxEditor = editor.scrollHeight - editor.clientHeight;
    const maxPreview = preview.scrollHeight - preview.clientHeight;
    if (maxEditor <= 0 || maxPreview <= 0) return;

    scrollSourceRef.current = 'editor';
    const ratio = editor.scrollTop / maxEditor;
    preview.scrollTop = ratio * maxPreview;

    if (scrollResetTimerRef.current !== null) {
      window.clearTimeout(scrollResetTimerRef.current);
    }
    scrollResetTimerRef.current = window.setTimeout(() => {
      scrollSourceRef.current = null;
    }, 60);
  }, [syncScroll, viewMode]);

  const handlePreviewScroll = useCallback(() => {
    updateActiveHeading();

    if (!syncScroll || viewMode !== 'split') return;
    if (scrollSourceRef.current === 'editor') return;

    const editor = textareaRef.current;
    const preview = previewScrollRef.current;
    if (!editor || !preview) return;

    const maxEditor = editor.scrollHeight - editor.clientHeight;
    const maxPreview = preview.scrollHeight - preview.clientHeight;
    if (maxEditor <= 0 || maxPreview <= 0) return;

    scrollSourceRef.current = 'preview';
    const ratio = preview.scrollTop / maxPreview;
    editor.scrollTop = ratio * maxEditor;

    if (scrollResetTimerRef.current !== null) {
      window.clearTimeout(scrollResetTimerRef.current);
    }
    scrollResetTimerRef.current = window.setTimeout(() => {
      scrollSourceRef.current = null;
    }, 60);
  }, [syncScroll, viewMode, updateActiveHeading]);

  // Resizable vertical splitter (mouse, trackpad, touch)
  const handleSplitterPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDraggingSplitter(true);
      const container = mainRef.current;
      if (!container) return;

      const onMove = (moveEvent: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        if (rect.width <= 0) return;
        const nextRatio = (moveEvent.clientX - rect.left) / rect.width;
        setSplitRatio(clampSplitRatio(nextRatio));
      };

      const onUp = () => {
        setIsDraggingSplitter(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    []
  );

  const handleSplitterKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSplitRatio((prev) => clampSplitRatio(prev - 0.03));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSplitRatio((prev) => clampSplitRatio(prev + 0.03));
      }
    },
    []
  );

  // Actions
  const handleCycleTheme = useCallback(() => {
    const idx = THEME_OPTIONS.findIndex((t) => t.id === theme);
    const next = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
    setTheme(next);
  }, [theme]);

  const handleClear = useCallback(() => {
    if (markdown.length === 0) return;
    const previous = markdown;
    setMarkdown('');
    showToast('Editor cleared', {
      durationMs: 5000,
      undoLabel: 'Undo',
      onUndo: () => setMarkdown(previous),
    });
  }, [markdown, showToast]);

  const handleLoadShowcase = useCallback(() => {
    const previous = markdown;
    setMarkdown(SHOWCASE_MARKDOWN);
    showToast('Showcase document loaded', {
      durationMs: 4500,
      undoLabel: 'Undo',
      onUndo: () => setMarkdown(previous),
    });
  }, [markdown, showToast]);

  const handlePaste = useCallback(async () => {
    const text = await readClipboardText();
    if (text === null) {
      setMobileMode('write');
      if (viewMode === 'preview') setViewMode('split');
      window.requestAnimationFrame(() => textareaRef.current?.focus());
      showToast('Clipboard access blocked — press Cmd/Ctrl+V to paste.');
      return;
    }
    if (!text.trim()) {
      showToast('Your clipboard is empty.');
      return;
    }
    const previous = markdown;
    setMarkdown(text);
    // On mobile, jump straight to Preview for instant polished reading
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileMode('preview');
    }
    showToast('Pasted from clipboard', {
      durationMs: 5000,
      undoLabel: 'Undo',
      onUndo: () => setMarkdown(previous),
    });
  }, [markdown, viewMode, showToast]);

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void loadImportedFile(file);
      }
      e.target.value = '';
    },
    [loadImportedFile]
  );

  const handleSelectHeading = useCallback((id: string) => {
    setActiveHeadingId(id);
    setTocOpen(false);
    if (viewMode === 'write') {
      setViewMode('split');
    }
    setMobileMode('preview');

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = proseRef.current?.querySelector<HTMLElement>(
          `[id="${CSS.escape(id)}"]`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }, [viewMode]);

  const handleCopyMarkdown = useCallback(async () => {
    const ok = await copyPlainText(markdown);
    if (ok) showToast('Raw Markdown copied');
    return ok;
  }, [markdown, showToast]);

  const handleCopyRichHtml = useCallback(async () => {
    const cleanHtml = readCleanExportHtml(proseRef.current);
    if (!cleanHtml) {
      showToast('Switch to Preview to copy styled HTML.');
      return false;
    }
    const ok = await copyRichHtml(cleanHtml, markdown);
    if (ok) showToast('Styled HTML copied — ready to paste');
    return ok;
  }, [markdown, showToast]);

  const handleDownloadMd = useCallback(() => {
    const title = extractDocumentTitle(markdown);
    triggerFileDownload(
      markdown,
      toSafeFilename(title, 'md'),
      'text/markdown;charset=utf-8'
    );
    showToast('Downloaded Markdown file');
  }, [markdown, showToast]);

  const handleDownloadHtml = useCallback(() => {
    const cleanHtml = readCleanExportHtml(proseRef.current);
    if (!cleanHtml) {
      showToast('Open Preview first to export HTML.');
      return;
    }
    const title = extractDocumentTitle(markdown);
    const fullDoc = buildStandaloneHtml(title, cleanHtml, theme, font);
    triggerFileDownload(
      fullDoc,
      toSafeFilename(title, 'html'),
      'text/html;charset=utf-8'
    );
    showToast('Downloaded standalone HTML');
  }, [markdown, theme, font, showToast]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // Responsive pane visibility without unmounting Editor or Preview
  const editorWrapperClass = [
    'min-h-0 min-w-0 h-full overflow-hidden print-hide',
    mobileMode === 'write' ? 'flex w-full' : 'hidden',
    viewMode === 'write'
      ? 'md:flex md:w-full'
      : viewMode === 'preview'
        ? 'md:hidden'
        : 'md:flex md:shrink-0 md:grow-0',
  ].join(' ');

  const previewWrapperClass = [
    'min-h-0 min-w-0 h-full overflow-hidden flex-1',
    mobileMode === 'preview' ? 'flex w-full' : 'hidden',
    viewMode === 'preview'
      ? 'md:flex md:w-full'
      : viewMode === 'write'
        ? 'md:hidden'
        : 'md:flex md:flex-1',
  ].join(' ');

  const splitPercent = `${(splitRatio * 100).toFixed(2)}%`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`print-root flex h-[100dvh] w-full flex-col overflow-hidden ${
          isDraggingSplitter ? 'select-none cursor-col-resize' : ''
        }`}
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          onChange={handleFileInputChange}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />

        <Toolbar
          viewMode={viewMode}
          mobileMode={mobileMode}
          theme={theme}
          font={font}
          showLineNumbers={showLineNumbers}
          syncScroll={syncScroll}
          showEditorToolbar={showEditorToolbar}
          tocOpen={tocOpen}
          hasContent={markdown.trim().length > 0}
          onViewModeChange={setViewMode}
          onMobileModeChange={setMobileMode}
          onThemeChange={setTheme}
          onCycleTheme={handleCycleTheme}
          onFontChange={setFont}
          onToggleLineNumbers={() => setShowLineNumbers((prev) => !prev)}
          onToggleSyncScroll={() => setSyncScroll((prev) => !prev)}
          onToggleEditorToolbar={() => setShowEditorToolbar((prev) => !prev)}
          onToggleToc={() => setTocOpen((prev) => !prev)}
          onPaste={handlePaste}
          onClear={handleClear}
          onUploadClick={handleUploadClick}
          onCopyMarkdown={handleCopyMarkdown}
          onCopyRichHtml={handleCopyRichHtml}
          onDownloadMd={handleDownloadMd}
          onDownloadHtml={handleDownloadHtml}
          onPrint={handlePrint}
          onLoadShowcase={handleLoadShowcase}
        />

        {/* Workspace Main Split / Focused Canvas */}
        <main
          ref={mainRef}
          className="print-root relative flex min-h-0 w-full flex-1 flex-row overflow-hidden"
          style={
            {
              '--split-left': splitPercent,
            } as React.CSSProperties
          }
        >
          <section
            aria-label="Editor pane"
            className={`${editorWrapperClass} ${
              viewMode === 'split' ? 'md:w-[var(--split-left)]' : ''
            }`}
          >
            <EditorPane
              value={markdown}
              onChange={setMarkdown}
              textareaRef={textareaRef}
              onScroll={handleEditorScroll}
              showFormattingToolbar={showEditorToolbar}
              onClear={handleClear}
            />
          </section>

          {/* Draggable Vertical Splitter (Desktop Split mode only) */}
          {viewMode === 'split' && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize editor and preview panes"
              aria-valuemin={25}
              aria-valuemax={75}
              aria-valuenow={Math.round(splitRatio * 100)}
              tabIndex={0}
              onPointerDown={handleSplitterPointerDown}
              onKeyDown={handleSplitterKeyDown}
              className="print-hide group hidden md:flex relative h-full w-px shrink-0 cursor-col-resize items-center justify-center focus:outline-none z-10"
              style={{
                backgroundColor: isDraggingSplitter
                  ? 'var(--accent-focus)'
                  : 'var(--border-subtle)',
              }}
            >
              {/* Generous invisible hit area */}
              <div
                className="absolute inset-y-0 -left-1.5 -right-1.5 transition-colors duration-150 group-hover:bg-[var(--accent-focus)]/10 group-focus-visible:bg-[var(--accent-focus)]/15"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none h-8 w-0.5 rounded-full opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                style={{ backgroundColor: 'var(--accent-focus)' }}
                aria-hidden="true"
              />
            </div>
          )}

          <section aria-label="Preview pane" className={previewWrapperClass}>
            <PreviewPane
              markdown={markdown}
              theme={theme}
              font={font}
              showLineNumbers={showLineNumbers}
              scrollRef={previewScrollRef}
              proseRef={proseRef}
              onScroll={handlePreviewScroll}
              onLoadShowcase={handleLoadShowcase}
              onPasteClipboard={handlePaste}
            />
          </section>
        </main>

        <StatusBar
          stats={stats}
          syncScroll={syncScroll}
          viewMode={viewMode}
          onToggleSyncScroll={() => setSyncScroll((prev) => !prev)}
        />

        <TocDrawer
          open={tocOpen}
          headings={tocHeadings}
          activeId={activeHeadingId}
          onClose={() => setTocOpen(false)}
          onSelectHeading={handleSelectHeading}
        />

        <DropOverlay visible={isDraggingFile} />

        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
