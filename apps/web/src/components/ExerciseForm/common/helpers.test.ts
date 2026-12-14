import { describe, expect, it } from 'vitest';

import { fromDraft, toDraft } from './helpers';

const A = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const B = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const C = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';

describe('toDraft', () => {
  it('turns gaps back into markup', () => {
    expect(
      toDraft({
        type: 'fill_in_blanks',
        payload: {
          instructions: 'Choose',
          segments: [
            { kind: 'text', value: 'She ' },
            { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
          ],
        },
      }),
    ).toEqual({ type: 'fill_in_blanks', instructions: 'Choose', markup: 'She {*is|are}' });
  });
});

describe('fromDraft', () => {
  it('returns content that passed the schema', () => {
    expect(
      fromDraft({ type: 'fill_in_blanks', instructions: ' ', markup: 'I have a [cat|kitten].' }),
    ).toEqual({
      content: {
        type: 'fill_in_blanks',
        payload: {
          segments: [
            { kind: 'text', value: 'I have a ' },
            { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat', 'kitten'] },
            { kind: 'text', value: '.' },
          ],
        },
      },
    });
  });

  it('puts a markup problem on the text field', () => {
    expect(fromDraft({ type: 'fill_in_blanks', instructions: '', markup: 'No gaps' })).toEqual({
      errors: { markup: 'Add at least one gap, e.g. [answer] or {*right|wrong}.' },
    });
    expect(
      fromDraft({ type: 'fill_in_blanks', instructions: '', markup: `[${'a'.repeat(201)}]` }),
    ).toEqual({ errors: { markup: 'Answer must be at most 200 characters' } });
  });

  it('gives each field its first message', () => {
    expect(
      fromDraft({
        type: 'multiple_choice',
        payload: {
          question: ' ',
          options: [
            { id: A, text: 'Hola' },
            { id: B, text: '' },
            { id: C, text: 'Adiós' },
          ],
          correctOptionIds: [],
        },
      }),
    ).toEqual({
      errors: {
        question: 'Question is required',
        'options.1.text': 'Option text is required',
        correctOptionIds: 'Mark at least one correct option',
      },
    });
  });

  it('names the accepted answer that is wrong', () => {
    expect(
      fromDraft({ type: 'text_answer', payload: { question: 'Q', acceptedAnswers: ['a', ''] } }),
    ).toEqual({ errors: { 'acceptedAnswers.1': 'Answer is required' } });
  });
});
