'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, WrapText, MoveHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { copyPlainText } from '@/lib/clipboard';

export interface CodeBlockProps {
  language?: string;
  rawCode: string;
  highlightedContent: React.ReactNode;
  showLineNumbers: boolean;
}

/**
 * Splits a nested ReactNode tree (from rehype-highlight) into per-line arrays,
 * preserving syntax-highlight <span> wrappers across multi-line tokens.
 */
function splitHighlightedNodesIntoLines(node: React.ReactNode): React.ReactNode[][] {
  const lines: React.ReactNode[][] = [[]];
  let keyCounter = 0;

  const appendToCurrentLine = (item: React.ReactNode) => {
    lines[lines.length - 1].push(item);
  };

  const pushNewLine = () => {
    lines.push([]);
  };

  const walk = (
    current: React.ReactNode,
    ancestors: Array<{ type: string | React.ElementType; props: Record<string, unknown> }>
  ) => {
    if (current === null || current === undefined || typeof current === 'boolean') {
      return;
    }

    if (typeof current === 'string' || typeof current === 'number') {
      const text = String(current);
      const parts = text.split('\n');
      parts.forEach((part, idx) => {
        if (part.length > 0) {
          let wrapped: React.ReactNode = part;
          for (let i = ancestors.length - 1; i >= 0; i--) {
            const anc = ancestors[i];
            wrapped = React.createElement(
              anc.type,
              { ...anc.props, key: `tok-${keyCounter++}` },
              wrapped
            );
          }
          appendToCurrentLine(wrapped);
        }
        if (idx < parts.length - 1) {
          pushNewLine();
        }
      });
      return;
    }

    if (Array.isArray(current)) {
      current.forEach((child) => walk(child, ancestors));
      return;
    }

    if (React.isValidElement<{ children?: React.ReactNode }>(current)) {
      const { children, ...restProps } = current.props;
      walk(children, [
        ...ancestors,
        { type: current.type, props: restProps },
      ]);
    }
  };

  walk(node, []);

  // Drop trailing empty line caused by markdown fence newline termination
  if (lines.length > 1 && lines[lines.length - 1].length === 0) {
    lines.pop();
  }

  return lines;
}

const LANGUAGE_ALIASES: Record<string, string> = {
  js: 'JAVASCRIPT',
  jsx: 'JSX',
  ts: 'TYPESCRIPT',
  tsx: 'TSX',
  py: 'PYTHON',
  rb: 'RUBY',
  sh: 'BASH',
  shell: 'BASH',
  zsh: 'BASH',
  yml: 'YAML',
  md: 'MARKDOWN',
  rs: 'RUST',
  cs: 'CSHARP',
  cpp: 'C++',
  plaintext: 'TEXT',
  plain: 'TEXT',
  txt: 'TEXT',
};

function formatLanguageLabel(language?: string): string {
  if (!language) return 'TEXT';
  const lower = language.toLowerCase().trim();
  if (!lower) return 'TEXT';
  return LANGUAGE_ALIASES[lower] ?? lower.toUpperCase();
}

export function CodeBlock({
  language,
  rawCode,
  highlightedContent,
  showLineNumbers,
}: CodeBlockProps) {
  const [wrapped, setWrapped] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const cleanCode = useMemo(() => {
    return rawCode.replace(/\n$/, '');
  }, [rawCode]);

  const langLabel = useMemo(() => formatLanguageLabel(language), [language]);

  const lineRows = useMemo(() => {
    if (!showLineNumbers) return null;
    return splitHighlightedNodesIntoLines(highlightedContent);
  }, [showLineNumbers, highlightedContent]);

  const handleCopy = useCallback(async () => {
    const ok = await copyPlainText(cleanCode);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    }
  }, [cleanCode]);

  return (
    <div
      className="marque-code-card my-5 w-full min-w-0 max-w-full overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-code)',
        boxShadow: 'var(--shadow-card)',
      }}
      dir="ltr"
    >
      {/* Pinned Header Bar (never scrolls horizontally with code) */}
      <div
        className="flex h-10 w-full items-center justify-between gap-3 border-b px-3 sm:px-3.5"
        style={{
          backgroundColor: 'var(--bg-code-header)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span
          className="font-mono text-[11px] font-medium tracking-[0.08em] select-none truncate"
          style={{ color: 'var(--text-muted)' }}
        >
          {langLabel}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setWrapped((prev) => !prev)}
            aria-pressed={wrapped}
            aria-label={wrapped ? 'Switch to horizontal scroll' : 'Wrap long lines'}
            title={wrapped ? 'Scroll horizontally' : 'Wrap lines'}
            className="marque-focus inline-flex h-8 min-w-[32px] items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer hover:opacity-100"
            style={{
              backgroundColor: wrapped ? 'var(--bg-surface-hover)' : 'transparent',
              color: wrapped ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            {wrapped ? (
              <MoveHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <WrapText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{wrapped ? 'Scroll' : 'Wrap'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Code copied' : `Copy ${langLabel} code`}
            title="Copy code"
            className="marque-focus inline-flex h-8 min-w-[32px] items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Copied!</span>
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1.5"
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Copy</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Scrollable Code Body (strictly LTR) */}
      <pre
        dir="ltr"
        className={`marque-code-scroll m-0 w-full max-w-full overflow-x-auto px-4 py-3.5 text-left font-mono text-[13px] leading-[1.68] ${
          wrapped ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
        }`}
        style={{ backgroundColor: 'transparent' }}
      >
        <code
          dir="ltr"
          className={`hljs block min-w-0 font-mono text-left ${
            wrapped ? 'whitespace-pre-wrap break-words' : 'whitespace-pre w-max min-w-full'
          }`}
        >
          {showLineNumbers && lineRows ? (
            <span className="table w-full border-collapse">
              {lineRows.map((tokens, i) => (
                <span key={i} className="table-row">
                  <span
                    className="table-cell select-none pr-4 text-right align-top tabular-nums"
                    style={{
                      color: 'var(--text-muted)',
                      opacity: 0.55,
                      width: '1%',
                      whiteSpace: 'nowrap',
                    }}
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`table-cell align-top ${
                      wrapped ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                    }`}
                  >
                    {tokens.length > 0 ? tokens : '\u200B'}
                  </span>
                </span>
              ))}
            </span>
          ) : (
            highlightedContent
          )}
        </code>
      </pre>
    </div>
  );
}
