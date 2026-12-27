'use client';

import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Lightbulb,
  OctagonAlert,
} from 'lucide-react';
import type { CalloutType, ThemeId } from '@/lib/types';

interface CalloutStyle {
  icon: React.ElementType;
  label: string;
  accentDark: string;
  bgDark: string;
  borderDark: string;
  accentLight: string;
  bgLight: string;
  borderLight: string;
}

const CALLOUT_STYLES: Record<CalloutType, CalloutStyle> = {
  NOTE: {
    icon: Info,
    label: 'Note',
    accentDark: '#93C5FD',
    bgDark: 'rgba(59, 130, 246, 0.08)',
    borderDark: 'rgba(147, 197, 253, 0.22)',
    accentLight: '#1D4ED8',
    bgLight: 'rgba(59, 130, 246, 0.06)',
    borderLight: 'rgba(29, 78, 216, 0.18)',
  },
  TIP: {
    icon: Lightbulb,
    label: 'Tip',
    accentDark: '#6EE7B7',
    bgDark: 'rgba(16, 185, 129, 0.08)',
    borderDark: 'rgba(110, 231, 183, 0.22)',
    accentLight: '#047857',
    bgLight: 'rgba(16, 185, 129, 0.06)',
    borderLight: 'rgba(4, 120, 87, 0.18)',
  },
  IMPORTANT: {
    icon: AlertCircle,
    label: 'Important',
    accentDark: '#C4B5FD',
    bgDark: 'rgba(139, 92, 246, 0.09)',
    borderDark: 'rgba(196, 181, 253, 0.24)',
    accentLight: '#6D28D9',
    bgLight: 'rgba(139, 92, 246, 0.06)',
    borderLight: 'rgba(109, 40, 217, 0.18)',
  },
  WARNING: {
    icon: AlertTriangle,
    label: 'Warning',
    accentDark: '#FCD34D',
    bgDark: 'rgba(245, 158, 11, 0.08)',
    borderDark: 'rgba(252, 211, 77, 0.22)',
    accentLight: '#B45309',
    bgLight: 'rgba(245, 158, 11, 0.07)',
    borderLight: 'rgba(180, 83, 9, 0.20)',
  },
  CAUTION: {
    icon: OctagonAlert,
    label: 'Caution',
    accentDark: '#FDA4AF',
    bgDark: 'rgba(244, 63, 94, 0.09)',
    borderDark: 'rgba(253, 164, 175, 0.24)',
    accentLight: '#BE123C',
    bgLight: 'rgba(244, 63, 94, 0.06)',
    borderLight: 'rgba(190, 18, 60, 0.20)',
  },
};

export interface CalloutBlockProps {
  type: CalloutType;
  theme: ThemeId;
  children: React.ReactNode;
}

export function CalloutBlock({ type, theme, children }: CalloutBlockProps) {
  const style = CALLOUT_STYLES[type];
  const Icon = style.icon;
  const isDark = theme === 'obsidian';

  return (
    <aside
      role="note"
      aria-label={style.label}
      className="marque-callout my-5 rounded-xl border px-4 py-3.5"
      style={{
        backgroundColor: isDark ? style.bgDark : style.bgLight,
        borderColor: isDark ? style.borderDark : style.borderLight,
      }}
    >
      <div
        className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide"
        style={{ color: isDark ? style.accentDark : style.accentLight }}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{style.label}</span>
      </div>
      <div
        dir="auto"
        className="text-[0.94rem] leading-relaxed [&>p:last-child]:mb-0 [&>ul:last-child]:mb-0 [&>ol:last-child]:mb-0"
        style={{ color: 'var(--text-primary)' }}
      >
        {children}
      </div>
    </aside>
  );
}
