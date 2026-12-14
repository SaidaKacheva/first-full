import { parseGapMarkup } from '@strainer/shared';
import { describe, expect, it } from 'vitest';

import { describeGap, insertGap } from './helpers';

describe('insertGap', () => {
  it('wraps the selected word in a typed gap and keeps it selected', () => {
    // Selection "cat " includes the trailing space a double-click often takes.
    expect(insertGap('I have a cat now', 9, 13, 'input')).toEqual({
      value: 'I have a [cat] now',
      selectionStart: 10,
      selectionEnd: 13,
    });
  });

  it('makes the selected word the correct option of a choice gap, cursor after the bar', () => {
    const edit = insertGap('She is here', 4, 6, 'select');

    expect(edit.value).toBe('She {*is|} here');
    expect(edit.value.slice(0, edit.selectionStart)).toBe('She {*is|');
    expect(edit.selectionEnd).toBe(edit.selectionStart);
  });

  it('inserts an empty gap with the cursor inside', () => {
    expect(insertGap('Go ', 3, 3, 'input')).toEqual({
      value: 'Go []',
      selectionStart: 4,
      selectionEnd: 4,
    });
    const choice = insertGap('Go ', 3, 3, 'select');
    expect(choice.value).toBe('Go {*|}');
    expect(choice.value.slice(0, choice.selectionStart)).toBe('Go {*');
  });

  it('escapes characters that mean something inside a gap', () => {
    const edit = insertGap('Use a|b here', 4, 7, 'input');

    expect(edit.value).toBe('Use [a\\|b] here');
    expect(parseGapMarkup(edit.value)).toMatchObject({
      segments: [{ kind: 'text' }, { kind: 'gap', acceptedAnswers: ['a|b'] }, { kind: 'text' }],
    });
  });
});

describe('describeGap', () => {
  it('lists the answers or the options with the correct one marked', () => {
    expect(
      describeGap({ kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat', 'kitten'] }),
    ).toBe('cat / kitten');
    expect(
      describeGap({
        kind: 'gap',
        id: 'g2',
        mode: 'select',
        options: ['is', 'are'],
        correctOption: 'is',
      }),
    ).toBe('is ✓ · are');
  });
});
