import test from 'node:test';
import assert from 'node:assert/strict';
import {
  balanceUnclosedFences,
  buildStandaloneHtml,
  clampSplitRatio,
  computeDocumentStats,
  extractDocumentTitle,
  extractTocHeadings,
  formatReadingTime,
  insertMarkdownSnippet,
  insertTabIndent,
  parseCalloutMarker,
  sanitizeUrl,
  slugifyHeading,
  toSafeFilename,
} from './markdown-utils';

test('computeDocumentStats handles empty, prose, and code-only documents', () => {
  assert.deepEqual(computeDocumentStats(''), {
    words: 0,
    characters: 0,
    lines: 0,
    readingTimeMinutes: 0,
  });

  const stats = computeDocumentStats('# Hello World\n\nOne two three four.');
  assert.equal(stats.words, 6);
  assert.equal(stats.lines, 3);
  assert.equal(stats.readingTimeMinutes, 1);

  const codeOnly = computeDocumentStats('```py\nprint("hello world")\n```');
  assert.ok(codeOnly.words > 0);
  assert.equal(codeOnly.lines, 3);
});

test('formatReadingTime returns clean labels', () => {
  assert.equal(formatReadingTime(0), '0 min read');
  assert.equal(formatReadingTime(1), '1 min read');
  assert.equal(formatReadingTime(5), '5 min read');
});

test('slugifyHeading handles English, punctuation, and Arabic Unicode', () => {
  assert.equal(slugifyHeading('Hello, World!'), 'hello-world');
  assert.equal(slugifyHeading('Using `code` & [links](https://a.com)'), 'using-code-links');
  assert.equal(slugifyHeading('مرحباً بالعالم'), 'مرحباً-بالعالم');
  assert.equal(slugifyHeading('!!!'), 'section');
});

test('extractTocHeadings ignores headings inside fenced code blocks and deduplicates IDs', () => {
  const md = [
    '# Title',
    '## Overview',
    '```bash',
    '# bash comment should be ignored',
    '```',
    '## Overview',
    '### Details',
    '#### H4 excluded',
    '~~~python',
    '# python comment ignored',
  ].join('\n');

  const headings = extractTocHeadings(md);
  assert.deepEqual(headings, [
    { id: 'title', text: 'Title', level: 1 },
    { id: 'overview', text: 'Overview', level: 2 },
    { id: 'overview-1', text: 'Overview', level: 2 },
    { id: 'details', text: 'Details', level: 3 },
  ]);
});

test('parseCalloutMarker detects all five GitHub alert types', () => {
  for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'] as const) {
    const parsed = parseCalloutMarker(`[!${kind}]\nHello body`);
    assert.equal(parsed?.type, kind);
    assert.equal(parsed?.remainder, 'Hello body');
  }

  const inline = parseCalloutMarker('[!tip] Quick hint here');
  assert.equal(inline?.type, 'TIP');
  assert.equal(inline?.label, 'Tip');
  assert.equal(inline?.remainder, 'Quick hint here');

  assert.equal(parseCalloutMarker('Regular blockquote text'), null);
});

test('balanceUnclosedFences closes dangling fences safely', () => {
  const closed = '# Doc\n```ts\nconst x = 1;\n```\nAfter';
  assert.equal(balanceUnclosedFences(closed), closed);

  const open = '# Doc\n```python\ndef foo():\n  return 1';
  assert.equal(balanceUnclosedFences(open), `${open}\n\`\`\``);

  const tildeOpen = '~~~js\nconsole.log(1)\n';
  assert.equal(balanceUnclosedFences(tildeOpen), `${tildeOpen}~~~`);
});

test('sanitizeUrl blocks dangerous schemes and keeps safe links', () => {
  assert.equal(sanitizeUrl('https://example.com/path'), 'https://example.com/path');
  assert.equal(sanitizeUrl('http://example.com'), 'http://example.com');
  assert.equal(sanitizeUrl('mailto:hi@example.com'), 'mailto:hi@example.com');
  assert.equal(sanitizeUrl('#section-1'), '#section-1');
  assert.equal(sanitizeUrl('/docs/intro'), '/docs/intro');
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('JAVASCRIPT:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
});

test('clampSplitRatio bounds values safely', () => {
  assert.equal(clampSplitRatio(0.1), 0.25);
  assert.equal(clampSplitRatio(0.9), 0.75);
  assert.equal(clampSplitRatio(0.5), 0.5);
  assert.equal(clampSplitRatio(Number.NaN), 0.48);
});

test('extractDocumentTitle and toSafeFilename produce clean export filenames', () => {
  assert.equal(extractDocumentTitle('# Architecture Spec\n## Intro'), 'Architecture Spec');
  assert.equal(extractDocumentTitle('No heading here'), 'marque-document');
  assert.equal(toSafeFilename('Architecture Spec: v2!', 'md'), 'architecture-spec-v2.md');
});

test('buildStandaloneHtml escapes title safely and embeds print CSS', () => {
  const html = buildStandaloneHtml('<script>x</script>', '<p>Hello</p>', 'paper', 'serif');
  assert.ok(!html.includes('<title><script>x</script></title>'));
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.ok(html.includes('break-inside: avoid'));
  assert.ok(html.includes('<p>Hello</p>'));
});

test('insertTabIndent inserts and removes 2-space indents', () => {
  const indented = insertTabIndent('abc', 0, 0, false);
  assert.equal(indented.value, '  abc');
  assert.equal(indented.selectionStart, 2);

  const multi = insertTabIndent('a\nb', 0, 3, false);
  assert.equal(multi.value, '  a\n  b');

  const out = insertTabIndent('  a\n  b', 0, 7, true);
  assert.equal(out.value, 'a\nb');
});

test('insertMarkdownSnippet wraps selections and inserts blocks cleanly', () => {
  const bold = insertMarkdownSnippet('hello world', 6, 11, 'bold');
  assert.equal(bold.value, 'hello **world**');

  const italic = insertMarkdownSnippet('hello', 0, 5, 'italic');
  assert.equal(italic.value, '*hello*');

  const heading = insertMarkdownSnippet('My Title', 2, 2, 'heading');
  assert.equal(heading.value, '## My Title');

  const toggleOff = insertMarkdownSnippet('## My Title', 5, 5, 'heading');
  assert.equal(toggleOff.value, 'My Title');

  const link = insertMarkdownSnippet('Docs', 0, 4, 'link');
  assert.equal(link.value, '[Docs](https://)');

  const table = insertMarkdownSnippet('Intro', 5, 5, 'table');
  assert.ok(table.value.includes('| Column A | Column B | Column C |'));
});
