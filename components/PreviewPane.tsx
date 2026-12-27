'use client';

import React, { useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { BookOpen, ClipboardPaste, FileText } from 'lucide-react';
import {
  balanceUnclosedFences,
  createHeadingSlugger,
  parseCalloutMarker,
  sanitizeUrl,
} from '@/lib/markdown-utils';
import type { CalloutType, FontStyle, ThemeId } from '@/lib/types';
import { CodeBlock } from './CodeBlock';
import { MermaidBlock } from './MermaidBlock';
import { CalloutBlock } from './CalloutBlock';

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function extractHastText(node: HastNode): string {
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractHastText).join('');
  }
  return '';
}

/**
 * Pure AST plugin that assigns deterministic GitHub-style slug IDs to H1-H3
 * headings across both SSR and React Strict Mode client renders.
 */
function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const nextSlug = createHeadingSlugger();
    const visit = (node: HastNode) => {
      if (
        node.type === 'element' &&
        (node.tagName === 'h1' || node.tagName === 'h2' || node.tagName === 'h3')
      ) {
        const text = extractHastText(node).trim();
        node.properties = node.properties ?? {};
        node.properties.id = nextSlug(text);
        return;
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

// Extend default XSS-safe schema to preserve GFM task lists, math code nodes,
// heading IDs, table alignments, and fenced language classes before KaTeX/Highlight run.
const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code ?? []),
      ['className', /^(language-[\w+-]+|math-inline|math-display)$/],
    ],
    span: [
      ...(defaultSchema.attributes?.span ?? []),
      ['className', /^(math-inline|math-display)$/],
    ],
    ul: [
      ...(defaultSchema.attributes?.ul ?? []),
      ['className', 'contains-task-list'],
    ],
    li: [
      ...(defaultSchema.attributes?.li ?? []),
      ['className', 'task-list-item'],
    ],
    input: [
      ['type', 'checkbox'],
      'checked',
      'disabled',
    ],
    h1: ['id'],
    h2: ['id'],
    h3: ['id'],
    h4: ['id'],
    h5: ['id'],
    h6: ['id'],
    th: ['align', 'style'],
    td: ['align', 'style'],
  },
};

function extractTextFromChildren(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromChildren).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextFromChildren(node.props.children);
  }
  return '';
}

function extractCalloutFromBlockquoteChildren(
  children: React.ReactNode
): { type: CalloutType; body: React.ReactNode } | null {
  const arr = React.Children.toArray(children).filter(
    (child) => !(typeof child === 'string' && child.trim() === '')
  );
  if (arr.length === 0) return null;

  const first = arr[0];
  if (!React.isValidElement<{ children?: React.ReactNode; node?: HastNode }>(first)) {
    return null;
  }

  // Matches both native <p> elements and react-markdown custom p components
  const isParagraph =
    first.type === 'p' || first.props.node?.tagName === 'p';
  if (!isParagraph) {
    return null;
  }

  const firstChildren = React.Children.toArray(first.props.children);
  if (firstChildren.length === 0) return null;

  const lead = firstChildren[0];
  if (typeof lead !== 'string') return null;

  const parsed = parseCalloutMarker(lead);
  if (!parsed) return null;

  const rebuiltFirstChildren: React.ReactNode[] = [];
  if (parsed.remainder) {
    // Strip single leading newline/space cleanly after [!TYPE]
    rebuiltFirstChildren.push(parsed.remainder.replace(/^\s+/, ''));
  }
  for (let i = 1; i < firstChildren.length; i++) {
    const item = firstChildren[i];
    // Drop a lone leading <br> right after [!TYPE]
    if (
      rebuiltFirstChildren.length === 0 &&
      React.isValidElement(item) &&
      item.type === 'br'
    ) {
      continue;
    }
    rebuiltFirstChildren.push(item);
  }

  const bodyNodes: React.ReactNode[] = [];
  if (rebuiltFirstChildren.length > 0) {
    bodyNodes.push(
      React.cloneElement(first, { key: 'callout-lead' }, rebuiltFirstChildren)
    );
  }
  for (let i = 1; i < arr.length; i++) {
    bodyNodes.push(arr[i]);
  }

  return {
    type: parsed.type,
    body: bodyNodes,
  };
}

interface MarkdownImageProps {
  src?: string | Blob;
  alt?: string;
}

function MarkdownImage({ src, alt }: MarkdownImageProps) {
  const [failed, setFailed] = React.useState(false);
  const safeSrc = typeof src === 'string' ? sanitizeUrl(src) : '';

  if (!safeSrc || failed) {
    return (
      <span
        className="my-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{alt || 'Image unavailable'}</span>
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeSrc}
      alt={alt ?? ''}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="max-w-full rounded-xl"
    />
  );
}

export interface PreviewPaneProps {
  markdown: string;
  theme: ThemeId;
  font: FontStyle;
  showLineNumbers: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  proseRef: React.RefObject<HTMLDivElement | null>;
  onScroll?: () => void;
  onLoadShowcase: () => void;
  onPasteClipboard: () => void;
}

const REMARK_PLUGINS = [remarkGfm, remarkMath];
const REHYPE_PLUGINS = [
  [rehypeSanitize, sanitizeSchema],
  rehypeHeadingIds,
  rehypeKatex,
  [
    rehypeHighlight,
    {
      ignoreMissing: true,
      detect: false,
      plainText: ['mermaid', 'text', 'txt', 'plain'],
    },
  ],
];

export const PreviewPane = React.memo(function PreviewPane({
  markdown,
  theme,
  font,
  showLineNumbers,
  scrollRef,
  proseRef,
  onScroll,
  onLoadShowcase,
  onPasteClipboard,
}: PreviewPaneProps) {
  const safeMarkdown = useMemo(() => balanceUnclosedFences(markdown), [markdown]);
  const isEmpty = markdown.trim().length === 0;

  const components = useMemo<Components>(() => {
    const makeHeading = (Tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') => {
      return function HeadingComponent({
        id,
        children,
      }: React.ComponentPropsWithoutRef<typeof Tag>) {
        return (
          <Tag id={id} dir="auto">
            {children}
          </Tag>
        );
      };
    };

    return {
      h1: makeHeading('h1'),
      h2: makeHeading('h2'),
      h3: makeHeading('h3'),
      h4: makeHeading('h4'),
      h5: makeHeading('h5'),
      h6: makeHeading('h6'),

      p({ children }) {
        return <p dir="auto">{children}</p>;
      },

      li({ children, className }) {
        return (
          <li dir="auto" className={className}>
            {children}
          </li>
        );
      },

      blockquote({ children }) {
        const callout = extractCalloutFromBlockquoteChildren(children);
        if (callout) {
          return (
            <CalloutBlock type={callout.type} theme={theme}>
              {callout.body}
            </CalloutBlock>
          );
        }
        return (
          <blockquote dir="auto" className="marque-quote">
            {children}
          </blockquote>
        );
      },

      a({ href, children }) {
        const safeHref = sanitizeUrl(href ?? '');
        const isHash = safeHref.startsWith('#');
        const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (!isHash) return;
          e.preventDefault();
          const targetId = decodeURIComponent(safeHref.slice(1));
          const el = proseRef.current?.querySelector<HTMLElement>(
            `[id="${CSS.escape(targetId)}"]`
          );
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        };

        return (
          <a
            href={safeHref || '#'}
            target={isHash ? undefined : '_blank'}
            rel={isHash ? undefined : 'noopener noreferrer'}
            onClick={handleClick}
          >
            {children}
          </a>
        );
      },

      img({ src, alt }) {
        return <MarkdownImage src={src} alt={alt} />;
      },

      table({ children }) {
        return (
          <div
            className="marque-table-wrap marque-code-scroll my-5 w-full min-w-0 max-w-full overflow-x-auto rounded-xl border"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <table>{children}</table>
          </div>
        );
      },

      thead({ children }) {
        return (
          <thead
            style={{
              backgroundColor: 'var(--bg-table-head)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            {children}
          </thead>
        );
      },

      tr({ children }) {
        return (
          <tr
            className="border-b last:border-b-0 transition-colors duration-100"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {children}
          </tr>
        );
      },

      th({ children, style }) {
        return (
          <th
            className="px-4 py-2.5 text-left text-xs font-semibold tracking-wide whitespace-nowrap"
            style={{ color: 'var(--text-heading)', ...style }}
          >
            {children}
          </th>
        );
      },

      td({ children, style }) {
        return (
          <td
            className="px-4 py-2.5 text-sm align-top"
            style={{ color: 'var(--text-primary)', ...style }}
          >
            {children}
          </td>
        );
      },

      // Unwrap <pre> so CodeBlock & MermaidBlock own the outer elevated card cleanly
      pre({ children }) {
        return <>{children}</>;
      },

      code({ className, children, node }) {
        const match = /language-([^\s]+)/.exec(className ?? '');
        const lang = match?.[1]?.toLowerCase();
        const rawText = extractTextFromChildren(children);

        // Detect fenced block vs inline code cleanly
        const isBlock =
          Boolean(match) ||
          (node?.position
            ? node.position.start.line !== node.position.end.line
            : false) ||
          rawText.includes('\n');

        if (!isBlock) {
          return (
            <code dir="ltr" className="marque-inline-code">
              {children}
            </code>
          );
        }

        // KaTeX math blocks are converted by rehype-katex before reaching this component
        if (lang === 'mermaid') {
          return <MermaidBlock code={rawText} theme={theme} />;
        }

        return (
          <CodeBlock
            language={lang}
            rawCode={rawText}
            highlightedContent={children}
            showLineNumbers={showLineNumbers}
          />
        );
      },
    };
  }, [theme, showLineNumbers, proseRef]);

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="print-preview-pane marque-scroll relative h-full min-h-0 min-w-0 w-full flex-1 overflow-y-auto overflow-x-hidden"
      style={{ backgroundColor: 'var(--bg-elevated)' }}
      aria-label="Markdown preview"
      data-testid="preview-pane"
    >
      <div className="print-preview-inner mx-auto w-full max-w-[780px] min-w-0 px-5 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-11">
        {isEmpty ? (
          <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ color: 'var(--text-heading)' }}
            >
              A blank canvas
            </h2>
            <p
              className="mt-2 max-w-sm text-sm leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              Start writing Markdown, paste from your clipboard, or drop a .md file anywhere on this window.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onPasteClipboard}
                className="marque-focus inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-opacity duration-150 hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }}
              >
                <ClipboardPaste className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Paste from clipboard</span>
              </button>
              <button
                type="button"
                onClick={onLoadShowcase}
                className="marque-focus inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Load showcase</span>
              </button>
            </div>
          </div>
        ) : (
          <article
            ref={proseRef}
            className="marque-prose min-w-0 max-w-full"
            data-font={font}
          >
            <ReactMarkdown
              remarkPlugins={REMARK_PLUGINS}
              rehypePlugins={REHYPE_PLUGINS}
              urlTransform={sanitizeUrl}
              components={components}
            >
              {safeMarkdown}
            </ReactMarkdown>
          </article>
        )}
      </div>
    </div>
  );
});
