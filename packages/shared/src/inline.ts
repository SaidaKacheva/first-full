/**
 * Inline formatting inside paragraph and callout text: `**bold**`, `*italic*` and
 * `[text](https://…)`. A backslash makes the next `*`, `[`, `]`, `(`, `)` or `\` plain text. Markup
 * that is not closed, is empty or links anywhere but `https://` stays plain text, so any string is
 * valid input. The result is a tree for the UI to render as elements, never as HTML.
 */
export type InlineNode =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineNode[] }
  | { type: 'italic'; children: InlineNode[] }
  | { type: 'link'; href: string; children: InlineNode[] };

const ESCAPABLE = new Set(['*', '[', ']', '(', ')', '\\']);

function isEscape(text: string, index: number): boolean {
  return text[index] === '\\' && ESCAPABLE.has(text[index + 1] ?? '');
}

function isWhitespace(char: string | undefined): boolean {
  return char === undefined || /\s/.test(char);
}

/** Index of the `**` that closes bold content starting at `from`, or -1. */
function findBoldEnd(text: string, from: number, end: number): number {
  for (let i = from; i < end - 1; i += 1) {
    if (isEscape(text, i)) {
      i += 1;
    } else if (text[i] === '*' && text[i + 1] === '*') {
      return i;
    }
  }
  return -1;
}

/**
 * Index of the `*` that closes italic content starting at `from`, or -1. Bold markers inside are
 * stepped over, so `*a **b** c*` is one italic run. A closing `*` must follow a non-space, so
 * `2 * 3 * 4` stays plain text.
 */
function findItalicEnd(text: string, from: number, end: number): number {
  for (let i = from; i < end; i += 1) {
    if (isEscape(text, i)) {
      i += 1;
    } else if (text[i] === '*' && text[i + 1] === '*' && i + 1 < end) {
      i += 1;
    } else if (text[i] === '*' && !isWhitespace(text[i - 1])) {
      return i;
    }
  }
  return -1;
}

/** Index of the first unescaped `char` from `from`, or -1. */
function findUnescaped(text: string, char: string, from: number, end: number): number {
  for (let i = from; i < end; i += 1) {
    if (isEscape(text, i)) {
      i += 1;
    } else if (text[i] === char) {
      return i;
    }
  }
  return -1;
}

/** Links in article text may only point to `https://` addresses. */
export function isAllowedLinkUrl(href: string): boolean {
  if (!href.startsWith('https://') || /\s/.test(href)) return false;
  try {
    new URL(href);
    return true;
  } catch {
    return false;
  }
}

function parseRange(text: string, start: number, end: number, insideLink: boolean): InlineNode[] {
  const nodes: InlineNode[] = [];
  let plain = '';

  function flush() {
    if (plain) nodes.push({ type: 'text', value: plain });
    plain = '';
  }

  let i = start;
  while (i < end) {
    const char = text[i] ?? '';

    if (isEscape(text, i)) {
      plain += text[i + 1] ?? '';
      i += 2;
      continue;
    }

    if (char === '*' && text[i + 1] === '*' && i + 1 < end) {
      const close = findBoldEnd(text, i + 2, end);
      if (close > i + 2) {
        flush();
        nodes.push({ type: 'bold', children: parseRange(text, i + 2, close, insideLink) });
        i = close + 2;
        continue;
      }
      plain += '**';
      i += 2;
      continue;
    }

    if (char === '*' && !isWhitespace(text[i + 1])) {
      const close = findItalicEnd(text, i + 1, end);
      if (close > i + 1) {
        flush();
        nodes.push({ type: 'italic', children: parseRange(text, i + 1, close, insideLink) });
        i = close + 1;
        continue;
      }
    }

    if (char === '[' && !insideLink) {
      const labelEnd = findUnescaped(text, ']', i + 1, end);
      // A `[` inside the label means this one is plain text and the inner one may be the link.
      const nestedOpen = findUnescaped(text, '[', i + 1, labelEnd);
      if (labelEnd > i + 1 && nestedOpen === -1 && text[labelEnd + 1] === '(') {
        const hrefEnd = findUnescaped(text, ')', labelEnd + 2, end);
        const href = hrefEnd === -1 ? '' : text.slice(labelEnd + 2, hrefEnd).trim();
        if (isAllowedLinkUrl(href)) {
          flush();
          nodes.push({ type: 'link', href, children: parseRange(text, i + 1, labelEnd, true) });
          i = hrefEnd + 1;
          continue;
        }
      }
    }

    plain += char;
    i += 1;
  }

  flush();
  return nodes;
}

export function parseInline(text: string): InlineNode[] {
  return parseRange(text, 0, text.length, false);
}
