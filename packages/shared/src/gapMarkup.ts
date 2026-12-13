import { GAP_MODE, type FillInBlanksSegment } from './exercise.js';

/**
 * The text an author types for a fill-in-the-blanks exercise:
 * - `[cat|kitten]` is a gap the learner types into; `|` separates the accepted answers;
 * - `{*is|are|am}` is a gap with a list to choose from; `*` marks the one correct option.
 * A backslash makes the next `[ ] { } | * \` plain text. Gaps get ids `g1`, `g2`… in order.
 */
export type GapMarkupResult = { segments: FillInBlanksSegment[] } | { error: string };

const SPECIAL = new Set(['[', ']', '{', '}', '|', '*', '\\']);
const CLOSING = { '[': ']', '{': '}' } as const;

interface RawPart {
  text: string;
  /** Whether the part started with an unescaped `*`. */
  isMarked: boolean;
}

type GapRead = { parts: RawPart[]; end: number } | { error: string };

/** Reads a gap's parts up to its closing bracket; `start` is just after the opening bracket. */
function readGap(text: string, start: number, closing: string): GapRead {
  const parts: RawPart[] = [];
  let current = '';
  let isMarked = false;
  let atPartStart = true;

  for (let i = start; i < text.length; i += 1) {
    const char = text.charAt(i);
    const next = text.charAt(i + 1);

    if (char === '\\' && SPECIAL.has(next)) {
      current += next;
      atPartStart = false;
      i += 1;
    } else if (char === closing || char === '|') {
      parts.push({ text: current, isMarked });
      if (char === closing) return { parts, end: i };
      current = '';
      isMarked = false;
      atPartStart = true;
    } else if (char === '[' || char === '{') {
      return { error: 'A gap cannot contain another gap. Write \\[ or \\{ for a plain bracket.' };
    } else if (char === '*' && atPartStart && current.trim() === '') {
      isMarked = true;
      atPartStart = false;
    } else {
      current += char;
      if (char.trim() !== '') atPartStart = false;
    }
  }
  return { error: `A gap is not closed: add “${closing}”.` };
}

function toGap(
  open: '[' | '{',
  parts: RawPart[],
  id: string,
): FillInBlanksSegment | { error: string } {
  const values = parts.map((part) => part.text.trim());
  if (values.some((value) => value === '')) {
    return { error: 'A gap has an empty answer. Remove the extra “|” or fill it in.' };
  }

  if (open === '[') {
    return { kind: 'gap', id, mode: GAP_MODE.Input, acceptedAnswers: values };
  }

  const correct = parts.filter((part) => part.isMarked);
  if (values.length < 2)
    return { error: 'A choice gap needs at least two options, e.g. {*is|are}.' };
  if (correct.length !== 1) {
    return { error: 'Mark exactly one option of each choice gap with “*”, e.g. {*is|are}.' };
  }
  return {
    kind: 'gap',
    id,
    mode: GAP_MODE.Select,
    options: values,
    correctOption: correct[0]?.text.trim() ?? '',
  };
}

export function parseGapMarkup(text: string): GapMarkupResult {
  const segments: FillInBlanksSegment[] = [];
  let plain = '';
  let gapCount = 0;

  function flush() {
    if (plain) segments.push({ kind: 'text', value: plain });
    plain = '';
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    const next = text.charAt(i + 1);

    if (char === '\\' && SPECIAL.has(next)) {
      plain += next;
      i += 1;
    } else if (char === '[' || char === '{') {
      const read = readGap(text, i + 1, CLOSING[char]);
      if ('error' in read) return read;
      gapCount += 1;
      const gap = toGap(char, read.parts, `g${gapCount}`);
      if ('error' in gap) return gap;
      flush();
      segments.push(gap);
      i = read.end;
    } else if (char === ']' || char === '}') {
      return { error: `“${char}” has no opening bracket. Write \\${char} for a plain bracket.` };
    } else {
      plain += char;
    }
  }

  flush();
  if (gapCount === 0) return { error: 'Add at least one gap, e.g. [answer] or {*right|wrong}.' };
  return { segments };
}

function escapeText(value: string): string {
  return value.replace(/[[\]{}\\]/g, '\\$&');
}

function escapeGapPart(value: string): string {
  return value.replace(/[[\]{}|*\\]/g, '\\$&');
}

/** The markup for segments, e.g. to put a saved exercise back into the editor's text field. */
export function formatGapMarkup(segments: readonly FillInBlanksSegment[]): string {
  return segments
    .map((segment) => {
      if (segment.kind === 'text') return escapeText(segment.value);
      if (segment.mode === GAP_MODE.Input) {
        return `[${segment.acceptedAnswers.map(escapeGapPart).join('|')}]`;
      }
      const options = segment.options.map(
        (option) => (option === segment.correctOption ? '*' : '') + escapeGapPart(option),
      );
      return `{${options.join('|')}}`;
    })
    .join('');
}
