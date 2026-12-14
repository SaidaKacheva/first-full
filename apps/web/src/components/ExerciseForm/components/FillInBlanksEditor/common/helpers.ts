import { GAP_MODE, type FillInBlanksSegment, type GapMode } from '@strainer/shared';

/** A textarea's new text with the selection to restore after it. */
export interface TextEdit {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

// Spaces at the ends of a selection (a double-click often takes the trailing one) stay outside the gap.
function trimRange(value: string, start: number, end: number): [number, number] {
  let from = start;
  let to = end;
  while (from < to && /\s/.test(value.charAt(from))) from += 1;
  while (to > from && /\s/.test(value.charAt(to - 1))) to -= 1;
  return [from, to];
}

// The selected word becomes an answer, so characters with a meaning inside a gap are escaped.
function escapeGapPart(text: string): string {
  return text.replace(/[[\]{}|*\\]/g, '\\$&');
}

/**
 * Turns the selection into a gap. A typed gap `[word]` keeps the word selected; a choice gap
 * `{*word|}` marks it correct and puts the cursor where the next option goes. Without a selection
 * the empty gap is inserted with the cursor inside.
 */
export function insertGap(value: string, start: number, end: number, mode: GapMode): TextEdit {
  const [from, to] = trimRange(value, start, end);
  const word = escapeGapPart(value.slice(from, to));
  const before = value.slice(0, from);
  const after = value.slice(to);

  if (mode === GAP_MODE.Input) {
    return {
      value: `${before}[${word}]${after}`,
      selectionStart: from + 1,
      selectionEnd: from + 1 + word.length,
    };
  }

  const cursor = word ? from + 3 + word.length : from + 2;
  return { value: `${before}{*${word}|}${after}`, selectionStart: cursor, selectionEnd: cursor };
}

/** How a gap reads in the list under the text, e.g. "cat / kitten" or "is ✓ · are · am". */
export function describeGap(gap: Extract<FillInBlanksSegment, { kind: 'gap' }>): string {
  if (gap.mode === GAP_MODE.Input) return gap.acceptedAnswers.join(' / ');
  return gap.options
    .map((option) => (option === gap.correctOption ? `${option} ✓` : option))
    .join(' · ');
}
