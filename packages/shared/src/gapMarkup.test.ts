import { describe, expect, it } from 'vitest';

import { formatGapMarkup, parseGapMarkup } from './gapMarkup.js';

function error(text: string): string | undefined {
  const result = parseGapMarkup(text);
  return 'error' in result ? result.error : undefined;
}

describe('parseGapMarkup', () => {
  it('reads input and choice gaps with numbered ids', () => {
    expect(parseGapMarkup('I have a [cat|kitten]. She {*is| are |am} here.')).toEqual({
      segments: [
        { kind: 'text', value: 'I have a ' },
        { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat', 'kitten'] },
        { kind: 'text', value: '. She ' },
        {
          kind: 'gap',
          id: 'g2',
          mode: 'select',
          options: ['is', 'are', 'am'],
          correctOption: 'is',
        },
        { kind: 'text', value: ' here.' },
      ],
    });
  });

  it('marks the correct option anywhere in the list', () => {
    expect(parseGapMarkup('{is| *are}')).toEqual({
      segments: [
        { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'are' },
      ],
    });
  });

  it('turns escaped characters into plain text', () => {
    expect(parseGapMarkup('a \\[b\\] [x\\|y|z\\*] c\\\\d \\{')).toEqual({
      segments: [
        { kind: 'text', value: 'a [b] ' },
        { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['x|y', 'z*'] },
        { kind: 'text', value: ' c\\d {' },
      ],
    });
  });

  it('keeps a backslash before other characters and stars outside gaps', () => {
    expect(parseGapMarkup('C:\\temp 2*3 [a]')).toEqual({
      segments: [
        { kind: 'text', value: 'C:\\temp 2*3 ' },
        { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['a'] },
      ],
    });
  });

  it('explains what is wrong', () => {
    expect(error('No gaps here.')).toBe('Add at least one gap, e.g. [answer] or {*right|wrong}.');
    expect(error('Open [gap')).toBe('A gap is not closed: add “]”.');
    expect(error('Stray ] bracket')).toBe(
      '“]” has no opening bracket. Write \\] for a plain bracket.',
    );
    expect(error('[a||b]')).toBe('A gap has an empty answer. Remove the extra “|” or fill it in.');
    expect(error('[]')).toBe('A gap has an empty answer. Remove the extra “|” or fill it in.');
    expect(error('{*only}')).toBe('A choice gap needs at least two options, e.g. {*is|are}.');
    expect(error('{is|are}')).toBe(
      'Mark exactly one option of each choice gap with “*”, e.g. {*is|are}.',
    );
    expect(error('{*is|*are}')).toBe(
      'Mark exactly one option of each choice gap with “*”, e.g. {*is|are}.',
    );
    expect(error('[a {b}]')).toBe(
      'A gap cannot contain another gap. Write \\[ or \\{ for a plain bracket.',
    );
  });
});

describe('formatGapMarkup', () => {
  it.each([
    'I have a [cat|kitten]. She {*is|are|am} here.',
    'a \\[b\\] [x\\|y|z\\*] c\\\\d \\{',
    '{is|*are} and [\\{brace\\}]',
  ])('gives back markup that reads the same: %s', (markup) => {
    const parsed = parseGapMarkup(markup);
    if (!('segments' in parsed)) throw new Error(parsed.error);

    expect(parseGapMarkup(formatGapMarkup(parsed.segments))).toEqual(parsed);
  });

  it('writes the correct option with a star', () => {
    expect(
      formatGapMarkup([
        { kind: 'text', value: 'She ' },
        { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'are' },
      ]),
    ).toBe('She {is|*are}');
  });
});
