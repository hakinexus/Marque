'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, Code2, Copy, GitBranch, AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import DOMPurify from 'dompurify';
import { copyPlainText } from '@/lib/clipboard';
import type { ThemeId } from '@/lib/types';

export interface MermaidBlockProps {
  code: string;
  theme: ThemeId;
}

let mermaidModulePromise: Promise<typeof import('mermaid')['default']> | null = null;
let lastThemeKey: string | null = null;

function getMermaidThemeConfig(theme: ThemeId) {
  if (theme === 'obsidian') {
    return {
      theme: 'base' as const,
      themeVariables: {
        darkMode: true,
        background: '#1A1A20',
        primaryColor: '#23232E',
        primaryTextColor: '#EDEDEF',
        primaryBorderColor: '#3F3F52',
        secondaryColor: '#1B1B23',
        secondaryTextColor: '#D4D4D8',
        secondaryBorderColor: '#32323E',
        tertiaryColor: '#141419',
        tertiaryTextColor: '#EDEDEF',
        lineColor: '#71717A',
        textColor: '#EDEDEF',
        mainBkg: '#23232E',
        nodeBorder: '#3F3F52',
        clusterBkg: '#141419',
        clusterBorder: '#2C2C38',
        titleColor: '#F7F7F8',
        edgeLabelBackground: '#1A1A20',
        fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '13px',
      },
    };
  }

  if (theme === 'sepia') {
    return {
      theme: 'base' as const,
      themeVariables: {
        darkMode: false,
        background: '#F2ECE0',
        primaryColor: '#FBF8F1',
        primaryTextColor: '#2C261F',
        primaryBorderColor: '#C5B69F',
        secondaryColor: '#EAE2D2',
        secondaryTextColor: '#2C261F',
        secondaryBorderColor: '#BFAEA0',
        tertiaryColor: '#EFE8D9',
        tertiaryTextColor: '#2C261F',
        lineColor: '#786A59',
        textColor: '#2C261F',
        mainBkg: '#FBF8F1',
        nodeBorder: '#C5B69F',
        clusterBkg: '#EFE8D9',
        clusterBorder: '#D4C7B2',
        titleColor: '#1F1A14',
        edgeLabelBackground: '#F2ECE0',
        fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '13px',
      },
    };
  }

  return {
    theme: 'base' as const,
    themeVariables: {
      darkMode: false,
      background: '#F6F7F9',
      primaryColor: '#FFFFFF',
      primaryTextColor: '#18181B',
      primaryBorderColor: '#D4D4D8',
      secondaryColor: '#F4F4F5',
      secondaryTextColor: '#27272A',
      secondaryBorderColor: '#D4D4D8',
      tertiaryColor: '#FAFAFA',
      tertiaryTextColor: '#18181B',
      lineColor: '#71717A',
      textColor: '#18181B',
      mainBkg: '#FFFFFF',
      nodeBorder: '#D4D4D8',
      clusterBkg: '#F4F4F5',
      clusterBorder: '#E4E4E7',
      titleColor: '#09090B',
      edgeLabelBackground: '#F6F7F9',
      fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: '13px',
    },
  };
}

async function loadMermaid(theme: ThemeId) {
  if (!mermaidModulePromise) {
    mermaidModulePromise = import('mermaid').then((mod) => mod.default);
  }
  const mermaid = await mermaidModulePromise;
  if (lastThemeKey !== theme) {
    const config = getMermaidThemeConfig(theme);
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      flowchart: {
        useMaxWidth: true,
        htmlLabels: false,
        curve: 'basis',
      },
      ...config,
    });
    lastThemeKey = theme;
  }
  return mermaid;
}

export function MermaidBlock({ code, theme }: MermaidBlockProps) {
  const reactId = useId();
  const safeIdBase = reactId.replace(/[^a-zA-Z0-9_-]/g, '');
  const [mode, setMode] = useState<'diagram' | 'source'>('diagram');
  const [svgHtml, setSvgHtml] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);
  const renderCounterRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  const cleanCode = code.replace(/\n$/, '').trim();
  const isEmpty = cleanCode.length === 0;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isEmpty) return;

    let cancelled = false;
    const renderSeq = ++renderCounterRef.current;

    const run = async () => {
      setLoading(true);
      setError(null);

      try {
        const mermaid = await loadMermaid(theme);
        if (cancelled) return;

        // Validate before rendering so partial syntax while typing fails gracefully
        const valid = await mermaid.parse(cleanCode, { suppressErrors: true });
        if (!valid) {
          if (!cancelled) {
            setError('Waiting for valid Mermaid syntax…');
            setLoading(false);
          }
          return;
        }

        const uniqueId = `marque-mmd-${safeIdBase}-${renderSeq}`;
        const { svg } = await mermaid.render(uniqueId, cleanCode);
        const sanitized = DOMPurify.sanitize(svg, {
          USE_PROFILES: { svg: true, svgFilters: true },
          ADD_TAGS: ['foreignObject'],
          FORBID_TAGS: ['script'],
          FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover'],
        });

        if (!cancelled) {
          setSvgHtml(sanitized);
          setError(null);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to render diagram. Check syntax in Source view.');
          setLoading(false);
        }
      }
    };

    const debounceTimer = window.setTimeout(run, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceTimer);
    };
  }, [cleanCode, isEmpty, theme, safeIdBase]);

  const effectiveError = isEmpty ? 'Empty diagram definition.' : error;

  const handleCopy = useCallback(async () => {
    const ok = await copyPlainText(cleanCode);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    }
  }, [cleanCode]);

  return (
    <div
      className="marque-mermaid-card my-5 w-full min-w-0 max-w-full overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-code)',
        boxShadow: 'var(--shadow-card)',
      }}
      dir="ltr"
    >
      {/* Pinned Header */}
      <div
        className="flex h-10 w-full items-center justify-between gap-2 border-b px-3 sm:px-3.5"
        style={{
          backgroundColor: 'var(--bg-code-header)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span
          className="font-mono text-[11px] font-medium tracking-[0.08em] select-none shrink-0"
          style={{ color: 'var(--text-muted)' }}
        >
          MERMAID
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Diagram / Source segmented toggle */}
          <div
            className="inline-flex items-center rounded-md border p-0.5"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
            }}
            role="group"
            aria-label="Mermaid view mode"
          >
            <button
              type="button"
              onClick={() => setMode('diagram')}
              aria-pressed={mode === 'diagram'}
              className="marque-focus inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer"
              style={{
                backgroundColor: mode === 'diagram' ? 'var(--bg-active-segment)' : 'transparent',
                color: mode === 'diagram' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Diagram</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('source')}
              aria-pressed={mode === 'source'}
              className="marque-focus inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer"
              style={{
                backgroundColor: mode === 'source' ? 'var(--bg-active-segment)' : 'transparent',
                color: mode === 'source' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Source</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Mermaid source copied' : 'Copy Mermaid source'}
            title="Copy source"
            className="marque-focus inline-flex h-8 min-w-[32px] items-center justify-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            style={{
              backgroundColor: copied ? 'var(--success-bg)' : 'transparent',
              color: copied ? 'var(--success)' : 'var(--text-secondary)',
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="copied"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Copied!</span>
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Copy</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Content */}
      {mode === 'source' ? (
        <pre
          dir="ltr"
          className="marque-code-scroll m-0 w-full overflow-x-auto px-4 py-3.5 text-left font-mono text-[13px] leading-[1.68] whitespace-pre"
          style={{ color: 'var(--text-primary)' }}
        >
          <code>{cleanCode}</code>
        </pre>
      ) : effectiveError ? (
        <div
          className="flex items-center justify-between gap-3 px-4 py-5 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{effectiveError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMode('source')}
            className="marque-focus text-xs font-medium underline underline-offset-2 shrink-0 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            View source
          </button>
        </div>
      ) : loading && !svgHtml ? (
        <div
          className="flex h-28 items-center justify-center px-4 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          Rendering diagram…
        </div>
      ) : (
        <div
          className="marque-code-scroll flex w-full justify-center overflow-x-auto px-4 py-5 [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svgHtml }}
        />
      )}
    </div>
  );
}
