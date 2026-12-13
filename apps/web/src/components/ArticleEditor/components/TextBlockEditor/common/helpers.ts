/** A textarea's new text with the selection to restore after it. */
export interface TextEdit {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export const LINK_TEXT_PLACEHOLDER = 'link text';

// Spaces at the ends of a selection (a double-click often takes the trailing one) stay outside the
// markup: `*word *` would not be italic.
function trimRange(value: string, start: number, end: number): [number, number] {
  let from = start;
  let to = end;
  while (from < to && /\s/.test(value.charAt(from))) from += 1;
  while (to > from && /\s/.test(value.charAt(to - 1))) to -= 1;
  return [from, to];
}

/** Puts `marker` (`**` or `*`) around the selection, or the cursor between two markers. */
export function wrapSelection(value: string, start: number, end: number, marker: string): TextEdit {
  const [from, to] = trimRange(value, start, end);
  return {
    value: value.slice(0, from) + marker + value.slice(from, to) + marker + value.slice(to),
    selectionStart: from + marker.length,
    selectionEnd: to + marker.length,
  };
}

// Characters a backslash makes plain text, as in parseInline.
const ESCAPABLE = new Set(['*', '[', ']', '(', ')', '\\']);

/**
 * Makes text safe as a link label: unescaped brackets would end the label early, and a backslash at
 * the end would escape the closing `]`. Escapes the text already has stay as they are.
 */
function escapeLinkText(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    const next = text.charAt(i + 1);
    if (char === '\\' && ESCAPABLE.has(next)) {
      result += char + next;
      i += 1;
    } else if (char === '[' || char === ']' || (char === '\\' && next === '')) {
      result += `\\${char}`;
    } else {
      result += char;
    }
  }
  return result;
}

/**
 * Turns the selection into `[selection](url)`, or inserts `[link text](url)`, and selects the link
 * text so it can be typed over. Parentheses in the URL are encoded, so they do not end the link early.
 */
export function insertLink(value: string, start: number, end: number, url: string): TextEdit {
  const [from, to] = trimRange(value, start, end);
  const text = escapeLinkText(value.slice(from, to) || LINK_TEXT_PLACEHOLDER);
  const href = url.replace(/\(/g, '%28').replace(/\)/g, '%29');
  return {
    value: `${value.slice(0, from)}[${text}](${href})${value.slice(to)}`,
    selectionStart: from + 1,
    selectionEnd: from + 1 + text.length,
  };
}
