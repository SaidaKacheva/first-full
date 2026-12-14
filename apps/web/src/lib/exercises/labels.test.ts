import { describe, expect, it } from 'vitest';

import { exerciseSummary } from './labels';

describe('exerciseSummary', () => {
  it('shows the question on one line', () => {
    expect(
      exerciseSummary({
        type: 'text_answer',
        payload: { question: '  How do you say\n“hello”? ', acceptedAnswers: ['hola'] },
      }),
    ).toBe('How do you say “hello”?');
  });

  it('shows blanks in place of gaps', () => {
    expect(
      exerciseSummary({
        type: 'fill_in_blanks',
        payload: {
          segments: [
            { kind: 'text', value: 'She ' },
            { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
            { kind: 'text', value: ' here.' },
          ],
        },
      }),
    ).toBe('She ___ here.');
  });

  it('shortens long text', () => {
    const summary = exerciseSummary({
      type: 'text_answer',
      payload: { question: 'word '.repeat(60), acceptedAnswers: ['a'] },
    });

    expect(summary.length).toBeLessThanOrEqual(120);
    expect(summary.endsWith('…')).toBe(true);
  });
});
