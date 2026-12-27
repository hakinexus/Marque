import type { FontStyle, MarquePreferences, ThemeId } from './types';

export const STORAGE_KEYS = {
  content: 'marque:content',
  theme: 'marque:theme',
  font: 'marque:font',
  viewMode: 'marque:view-mode',
  mobileMode: 'marque:mobile-mode',
  splitRatio: 'marque:split-ratio',
  showLineNumbers: 'marque:line-numbers',
  syncScroll: 'marque:sync-scroll',
  showEditorToolbar: 'marque:editor-toolbar',
} as const;

export const DEFAULT_PREFERENCES: MarquePreferences = {
  theme: 'obsidian',
  font: 'sans',
  viewMode: 'split',
  splitRatio: 0.48,
  showLineNumbers: false,
  syncScroll: true,
  showEditorToolbar: true,
};

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  canvas: string;
  card: string;
  ink: string;
  border: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Dark',
    canvas: '#0A0A0C',
    card: '#1A1A20',
    ink: '#EDEDEF',
    border: 'rgba(255,255,255,0.14)',
  },
  {
    id: 'paper',
    label: 'Paper Light',
    canvas: '#FAFAFA',
    card: '#FFFFFF',
    ink: '#18181B',
    border: '#D4D4D8',
  },
  {
    id: 'sepia',
    label: 'Warm Sepia',
    canvas: '#F6F1E7',
    card: '#FBF8F1',
    ink: '#2C261F',
    border: 'rgba(68,56,40,0.22)',
  },
];

export interface FontMeta {
  id: FontStyle;
  label: string;
  sample: string;
}

export const FONT_OPTIONS: FontMeta[] = [
  { id: 'sans', label: 'Modern Sans', sample: 'Aa' },
  { id: 'github', label: 'GitHub Classic', sample: 'Aa' },
  { id: 'serif', label: 'Editorial Serif', sample: 'Aa' },
];

export const SHOWCASE_MARKDOWN = `# Marque

Markdown Studio · Local-first · Zero clutter

Write structured notes, technical specs, and documentation with instant live preview. Everything stays private inside your browser—no accounts, no latency, no noise.

> [!TIP]
> Try toggling **Wrap** and **Copy** on any code block below. On desktop, press \`Cmd/Ctrl + 1\`, \`2\`, or \`3\` to switch between **Write**, **Split**, and **Preview**.

## Crisp Code Cards

Every fenced block pins its controls above the scroll region, enforces left-to-right alignment, and adapts syntax colors to your active theme.

\`\`\`python
from dataclasses import dataclass
from typing import Iterable

@dataclass(frozen=True)
class ReadingMetrics:
    words: int
    minutes: int

def analyze_markdown(source: str, wpm: int = 220) -> ReadingMetrics:
    tokens: Iterable[str] = (w for w in source.split() if w.strip())
    word_count = sum(1 for _ in tokens)
    return ReadingMetrics(
        words=word_count,
        minutes=max(1, round(word_count / wpm)) if word_count else 0,
    )
\`\`\`

\`\`\`typescript
export async function copySnippet(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea selection
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(area);
  return ok;
}
\`\`\`

## Quick Reference

| Feature | Desktop | Mobile |
| :--- | :---: | :---: |
| Resizable Split Pane | Smooth drag handle | Focused full-screen |
| Code Block Header | Pinned copy & wrap | Never scrolls away |
| Export Options | MD, HTML, PDF, Rich Copy | Instant share & print |
| Multilingual RTL | Automatic \`dir="auto"\` | Strict LTR code blocks |

## Pipeline Overview

\`\`\`mermaid
flowchart LR
  A[Markdown Input] --> B[Sanitized AST]
  B --> C[Syntax & Math]
  B --> D[Mermaid Diagrams]
  C --> E[Live Preview]
  D --> E
\`\`\`

## Math & Typography

Inline formulas like $E = mc^2$ blend directly into prose, while display equations scroll cleanly on narrow screens:

$$
\\mathcal{H}(\\omega) = \\int_{-\\infty}^{\\infty} f(t)\\, e^{-i\\omega t}\\, dt
$$

## Launch Checklist

- [x] Private \`localStorage\` auto-save with undo on clear
- [x] Syntax highlighting across Obsidian, Paper, and Sepia themes
- [x] Auto-generated Table of Contents drawer (H1–H3)
- [ ] Drop any \`.md\` or \`.txt\` file onto the canvas to edit

> مرحباً بك في Marque — محاذاة تلقائية للنصوص العربية مع بقاء الشيفرة البرمجية من اليسار إلى اليمين.
`;
