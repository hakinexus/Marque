import type {
  CalloutType,
  DocumentStats,
  FontStyle,
  SnippetAction,
  ThemeId,
  TocHeading,
} from './types';

export const MIN_SPLIT_RATIO = 0.25;
export const MAX_SPLIT_RATIO = 0.75;

export function clampSplitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0.48;
  return Math.min(MAX_SPLIT_RATIO, Math.max(MIN_SPLIT_RATIO, ratio));
}

export function computeDocumentStats(markdown: string): DocumentStats {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const characters = normalized.length;
  const lines = normalized.length === 0 ? 0 : normalized.split('\n').length;

  // Strip fenced code markers/punctuation lightly when counting words, keeping real tokens
  const stripped = normalized
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[#>*_~\[\]()]/g, ' ')
    .trim();

  const words = stripped.length === 0 ? 0 : stripped.split(/\s+/).filter(Boolean).length;

  // Include code tokens if document is exclusively code blocks
  const fallbackWords =
    words === 0 && normalized.trim().length > 0
      ? normalized.trim().split(/\s+/).filter(Boolean).length
      : words;

  const readingTimeMinutes =
    fallbackWords === 0 ? 0 : Math.max(1, Math.ceil(fallbackWords / 220));

  return {
    words: fallbackWords,
    characters,
    lines,
    readingTimeMinutes,
  };
}

export function formatReadingTime(minutes: number): string {
  if (minutes <= 0) return '0 min read';
  return `${minutes} min read`;
}

export function slugifyHeading(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    // Strip inline markdown formatting
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    // Keep Unicode letters, marks, numbers, spaces, and hyphens
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  return cleaned || 'section';
}

export function createHeadingSlugger() {
  const counts = new Map<string, number>();
  return (raw: string): string => {
    const base = slugifyHeading(raw);
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen}`;
  };
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/#+\s*$/, '')
    .trim();
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const headings: TocHeading[] = [];
  const nextSlug = createHeadingSlugger();

  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLength = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLength) {
        inFence = false;
        fenceChar = '';
        fenceLength = 0;
      }
      continue;
    }

    if (inFence) continue;

    const headingMatch = line.match(/^\s{0,3}(#{1,3})\s+(.+?)\s*$/);
    if (!headingMatch) continue;

    const level = headingMatch[1].length as 1 | 2 | 3;
    const displayText = stripInlineMarkdown(headingMatch[2]);
    if (!displayText) continue;

    headings.push({
      id: nextSlug(displayText),
      text: displayText,
      level,
    });
  }

  return headings;
}

const CALLOUT_LABELS: Record<CalloutType, string> = {
  NOTE: 'Note',
  TIP: 'Tip',
  IMPORTANT: 'Important',
  WARNING: 'Warning',
  CAUTION: 'Caution',
};

export function parseCalloutMarker(text: string): {
  type: CalloutType;
  label: string;
  remainder: string;
} | null {
  const match = text.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*([^\n]*))?(?:\n([\s\S]*))?$/i);
  if (!match) return null;

  const type = match[1].toUpperCase() as CalloutType;
  const customLine = (match[2] ?? '').trim();
  const rest = match[3] ?? '';

  // In GitHub alert syntax, text on the same line after [!TIP] is treated as part of the body
  const remainder = customLine
    ? rest
      ? `${customLine}\n${rest}`
      : customLine
    : rest;

  return {
    type,
    label: CALLOUT_LABELS[type],
    remainder,
  };
}

/**
 * Safely closes any trailing unclosed fenced code block so live typing
 * never swallows subsequent content or throws parser errors.
 */
export function balanceUnclosedFences(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;

  for (const line of lines) {
    const match = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (!match) continue;
    const marker = match[1];
    if (!inFence) {
      inFence = true;
      fenceChar = marker[0];
      fenceLength = marker.length;
    } else if (marker[0] === fenceChar && marker.length >= fenceLength) {
      const rest = line.slice(match[0].length);
      if (rest.trim() === '') {
        inFence = false;
        fenceChar = '';
        fenceLength = 0;
      }
    }
  }

  if (!inFence) return markdown;
  const closing = fenceChar.repeat(fenceLength);
  const needsNewline = markdown.length > 0 && !markdown.endsWith('\n');
  return `${markdown}${needsNewline ? '\n' : ''}${closing}`;
}

export function sanitizeUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Allow fragment links and relative paths
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed, 'https://marque.local');
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'http:' || protocol === 'https:' || protocol === 'mailto:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function extractDocumentTitle(markdown: string): string {
  const headings = extractTocHeadings(markdown);
  const h1 = headings.find((h) => h.level === 1);
  if (h1 && h1.text.trim()) {
    return h1.text.trim().slice(0, 80);
  }
  return 'marque-document';
}

export function toSafeFilename(title: string, extension: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);

  return `${clean || 'marque-document'}.${extension}`;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStandaloneHtml(
  title: string,
  bodyHtml: string,
  theme: ThemeId,
  font: FontStyle
): string {
  const safeTitle = escapeHtml(title || 'Marque Document');

  const themeVars: Record<ThemeId, { bg: string; surface: string; code: string; codeHead: string; text: string; heading: string; muted: string; border: string; link: string }> = {
    obsidian: {
      bg: '#0A0A0C',
      surface: '#15151A',
      code: '#1A1A20',
      codeHead: '#141419',
      text: '#EDEDEF',
      heading: '#F7F7F8',
      muted: '#A1A1AA',
      border: 'rgba(255,255,255,0.10)',
      link: '#93C5FD',
    },
    paper: {
      bg: '#FFFFFF',
      surface: '#F4F4F5',
      code: '#F6F7F9',
      codeHead: '#EFEFF2',
      text: '#18181B',
      heading: '#09090B',
      muted: '#52525B',
      border: '#E4E4E7',
      link: '#1D4ED8',
    },
    sepia: {
      bg: '#FBF8F1',
      surface: '#EFE8D9',
      code: '#F2ECE0',
      codeHead: '#EAE2D2',
      text: '#2C261F',
      heading: '#1F1A14',
      muted: '#5C5144',
      border: 'rgba(68,56,40,0.14)',
      link: '#854D0E',
    },
  };

  const fontStack: Record<FontStyle, string> = {
    sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Geist", Helvetica, Arial, sans-serif',
    github: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
    serif: '"Newsreader", Georgia, Cambria, "Times New Roman", serif',
  };

  const t = themeVars[theme];
  const f = fontStack[font];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 48px 24px 80px;
      background: ${t.bg};
      color: ${t.text};
      font-family: ${f};
      font-size: 16px;
      line-height: 1.7;
      -webkit-font-smoothing: antialiased;
    }
    main { max-width: 780px; margin: 0 auto; }
    h1, h2, h3, h4, h5, h6 { color: ${t.heading}; font-weight: 600; line-height: 1.28; }
    h1 { font-size: 2rem; margin: 0 0 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid ${t.border}; }
    h2 { font-size: 1.45rem; margin: 2.2rem 0 0.75rem; padding-bottom: 0.35rem; border-bottom: 1px solid ${t.border}; }
    h3 { font-size: 1.15rem; margin: 1.6rem 0 0.5rem; }
    p { margin: 0 0 1rem; }
    a { color: ${t.link}; text-decoration: underline; text-underline-offset: 3px; }
    code { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.85em; background: ${t.surface}; border: 1px solid ${t.border}; padding: 0.14em 0.4em; border-radius: 5px; direction: ltr; }
    pre { margin: 0; padding: 16px; overflow-x: auto; direction: ltr; text-align: left; }
    pre code { background: transparent; border: none; padding: 0; }
    .marque-code-card, .marque-mermaid-card, .marque-table-wrap, .marque-callout {
      margin: 1.4rem 0;
      border: 1px solid ${t.border};
      border-radius: 12px;
      background: ${t.code};
      overflow: hidden;
      break-inside: avoid;
    }
    .marque-code-card button, .marque-mermaid-card button { display: none; }
    .marque-code-card > div:first-child, .marque-mermaid-card > div:first-child {
      padding: 8px 14px;
      background: ${t.codeHead};
      border-bottom: 1px solid ${t.border};
      font-family: ui-monospace, monospace;
      font-size: 11px;
      color: ${t.muted};
      letter-spacing: 0.06em;
    }
    .marque-table-wrap { background: ${t.bg}; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { padding: 10px 14px; border-bottom: 1px solid ${t.border}; text-align: left; }
    th { background: ${t.surface}; color: ${t.heading}; font-weight: 600; }
    tr:last-child td { border-bottom: none; }
    blockquote, .marque-callout { padding: 12px 16px; border-radius: 10px; background: ${t.surface}; border: 1px solid ${t.border}; color: ${t.muted}; }
    img { max-width: 100%; height: auto; border-radius: 10px; }
    ul.contains-task-list { list-style: none; padding-left: 0; }
    li.task-list-item { display: flex; gap: 8px; align-items: baseline; }
    hr { border: 0; border-top: 1px solid ${t.border}; margin: 2rem 0; }
    @media print {
      body { background: #FFFFFF; color: #18181B; padding: 0; }
      .marque-code-card, .marque-mermaid-card, .marque-table-wrap, .marque-callout { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main>
    ${bodyHtml}
  </main>
</body>
</html>`;
}

export interface SnippetResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export function insertTabIndent(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  shiftKey: boolean
): SnippetResult {
  const indent = '  ';

  if (selectionStart === selectionEnd && !shiftKey) {
    const next = value.slice(0, selectionStart) + indent + value.slice(selectionEnd);
    return {
      value: next,
      selectionStart: selectionStart + indent.length,
      selectionEnd: selectionStart + indent.length,
    };
  }

  // Multi-line or shift-tab block indentation
  const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
  const lineEndRaw = value.indexOf('\n', selectionEnd);
  const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;

  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');

  let startDelta = 0;
  let totalDelta = 0;

  const updated = lines.map((line, index) => {
    if (shiftKey) {
      if (line.startsWith(indent)) {
        if (index === 0) startDelta = -indent.length;
        totalDelta -= indent.length;
        return line.slice(indent.length);
      }
      if (line.startsWith('\t') || line.startsWith(' ')) {
        if (index === 0) startDelta = -1;
        totalDelta -= 1;
        return line.slice(1);
      }
      return line;
    }
    if (index === 0) startDelta = indent.length;
    totalDelta += indent.length;
    return indent + line;
  });

  const next = value.slice(0, lineStart) + updated.join('\n') + value.slice(lineEnd);
  return {
    value: next,
    selectionStart: Math.max(lineStart, selectionStart + startDelta),
    selectionEnd: Math.max(lineStart, selectionEnd + totalDelta),
  };
}

export function insertMarkdownSnippet(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  action: SnippetAction
): SnippetResult {
  const selected = value.slice(selectionStart, selectionEnd);
  const before = value.slice(0, selectionStart);
  const after = value.slice(selectionEnd);

  const wrap = (prefix: string, suffix: string, placeholder: string): SnippetResult => {
    const content = selected || placeholder;
    const inserted = `${prefix}${content}${suffix}`;
    return {
      value: before + inserted + after,
      selectionStart: selectionStart + prefix.length,
      selectionEnd: selectionStart + prefix.length + content.length,
    };
  };

  switch (action) {
    case 'bold':
      return wrap('**', '**', 'bold text');
    case 'italic':
      return wrap('*', '*', 'italic text');
    case 'heading': {
      const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
      const linePrefix = value.slice(lineStart, selectionStart);
      if (linePrefix.startsWith('## ')) {
        return {
          value: value.slice(0, lineStart) + value.slice(lineStart + 3),
          selectionStart: Math.max(lineStart, selectionStart - 3),
          selectionEnd: Math.max(lineStart, selectionEnd - 3),
        };
      }
      const nextValue = value.slice(0, lineStart) + '## ' + value.slice(lineStart);
      return {
        value: nextValue,
        selectionStart: selectionStart + 3,
        selectionEnd: selectionEnd + 3,
      };
    }
    case 'link': {
      const label = selected || 'link text';
      const url = 'https://';
      const inserted = `[${label}](${url})`;
      const urlStart = selectionStart + label.length + 3;
      return {
        value: before + inserted + after,
        selectionStart: urlStart,
        selectionEnd: urlStart + url.length,
      };
    }
    case 'code': {
      const needsLead = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const needsTrail = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
      const content = selected || 'console.log("Hello, Marque");';
      const prefix = `${needsLead}\`\`\`typescript\n`;
      const suffix = `\n\`\`\`${needsTrail}`;
      return {
        value: before + prefix + content + suffix + after,
        selectionStart: selectionStart + prefix.length,
        selectionEnd: selectionStart + prefix.length + content.length,
      };
    }
    case 'table': {
      const needsLead = before.length > 0 && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
      const needsTrail = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
      const table = `| Column A | Column B | Column C |\n| :--- | :---: | ---: |\n| Value 1 | Value 2 | Value 3 |\n| Value 4 | Value 5 | Value 6 |`;
      const inserted = `${needsLead}${table}${needsTrail}`;
      const cursor = selectionStart + needsLead.length + 2;
      return {
        value: before + inserted + after,
        selectionStart: cursor,
        selectionEnd: cursor + 8,
      };
    }
  }
}
