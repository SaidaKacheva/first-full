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

/**
 * Turns the selection into `[selection](url)`, or inserts `[link text](url)`, and selects the link
 * text so it can be typed over. Brackets in the text are escaped and parentheses in the URL encoded,
 * so neither ends the link early.
 */
export function insertLink(value: string, start: number, end: number, url: string): TextEdit {
  const [from, to] = trimRange(value, start, end);
  const text = (value.slice(from, to) || LINK_TEXT_PLACEHOLDER).replace(/[[\]]/g, '\\$&');
  const href = url.replace(/\(/g, '%28').replace(/\)/g, '%29');
  return {
    value: `${value.slice(0, from)}[${text}](${href})${value.slice(to)}`,
    selectionStart: from + 1,
    selectionEnd: from + 1 + text.length,
  };
}
