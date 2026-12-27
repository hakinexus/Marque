import type { Metadata, Viewport } from 'next';
import { Geist, JetBrains_Mono, Newsreader } from 'next/font/google';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-geist',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Marque — Markdown Editor & Live Preview',
  description:
    'A minimalist, privacy-first Markdown editor and live preview crafted for desktop and mobile. Syntax-highlighted code cards, Mermaid diagrams, KaTeX math, and instant exports.',
  openGraph: {
    title: 'Marque — Markdown Editor & Live Preview',
    description:
      'A minimalist, privacy-first Markdown editor and live preview crafted for desktop and mobile.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Marque — Markdown Editor & Live Preview',
    description:
      'A minimalist, privacy-first Markdown editor and live preview crafted for desktop and mobile.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0A0A0C' },
    { media: '(prefers-color-scheme: light)', color: '#FAFAFA' },
  ],
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('marque:theme');
    var theme = saved;
    if (theme !== 'obsidian' && theme !== 'paper' && theme !== 'sepia') {
      theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'paper' : 'obsidian';
    }
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'obsidian') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'obsidian');
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="obsidian"
      className={`dark ${geist.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="font-sans antialiased overflow-x-hidden"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
