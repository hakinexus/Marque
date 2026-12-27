export type ThemeId = 'obsidian' | 'paper' | 'sepia';

export type FontStyle = 'sans' | 'github' | 'serif';

export type ViewMode = 'write' | 'split' | 'preview';

export type MobileMode = 'write' | 'preview';

export type CalloutType = 'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION';

export type SnippetAction =
  | 'bold'
  | 'italic'
  | 'heading'
  | 'link'
  | 'code'
  | 'table';

export interface TocHeading {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

export interface DocumentStats {
  words: number;
  characters: number;
  lines: number;
  readingTimeMinutes: number;
}

export interface MarquePreferences {
  theme: ThemeId;
  font: FontStyle;
  viewMode: ViewMode;
  splitRatio: number;
  showLineNumbers: boolean;
  syncScroll: boolean;
  showEditorToolbar: boolean;
}
