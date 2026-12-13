import { parseInline } from '@strainer/shared';
import { describe, expect, it } from 'vitest';

import { insertLink, wrapSelection } from './helpers';

describe('wrapSelection', () => {
  it('wraps the selection and keeps it selected', () => {
    expect(wrapSelection('say hola now', 4, 8, '**')).toEqual({
      value: 'say **hola** now',
      selectionStart: 6,
      selectionEnd: 10,
    });
  });

  it('leaves spaces at the ends of the selection outside the markers', () => {
    const edit = wrapSelection('say hola now', 3, 9, '*');

    expect(edit.value).toBe('say *hola* now');
    expect(parseInline(edit.value)[1]).toEqual({
      type: 'italic',
      children: [{ type: 'text', value: 'hola' }],
    });
  });

  it('puts the cursor between the markers when nothing is selected', () => {
    expect(wrapSelection('ab', 1, 1, '**')).toEqual({
      value: 'a****b',
      selectionStart: 3,
      selectionEnd: 3,
    });
  });
});

describe('insertLink', () => {
  it('links the selected text and selects it', () => {
    expect(insertLink('see the guide.', 4, 13, 'https://example.com')).toEqual({
      value: 'see [the guide](https://example.com).',
      selectionStart: 5,
      selectionEnd: 14,
    });
  });

  it('inserts placeholder text when nothing is selected', () => {
    const edit = insertLink('see ', 4, 4, 'https://example.com');

    expect(edit.value).toBe('see [link text](https://example.com)');
    expect(edit.value.slice(edit.selectionStart, edit.selectionEnd)).toBe('link text');
  });

  it('keeps brackets and parentheses from breaking the link', () => {
    const edit = insertLink(
      'a [b] c',
      0,
      7,
      'https://en.wikipedia.org/wiki/Tilde_(disambiguation)',
    );

    expect(parseInline(edit.value)).toEqual([
      {
        type: 'link',
        href: 'https://en.wikipedia.org/wiki/Tilde_%28disambiguation%29',
        children: [{ type: 'text', value: 'a [b] c' }],
      },
    ]);
  });

  it('keeps a backslash at the end of the text from escaping the closing bracket', () => {
    const edit = insertLink('C:\\temp\\', 0, 8, 'https://example.com');

    expect(parseInline(edit.value)).toEqual([
      {
        type: 'link',
        href: 'https://example.com',
        children: [{ type: 'text', value: 'C:\\temp\\' }],
      },
    ]);
  });

  it('leaves existing escapes in the text as they are', () => {
    const edit = insertLink('\\*not italic\\*', 0, 15, 'https://example.com');

    expect(edit.value).toBe('[\\*not italic\\*](https://example.com)');
  });
});
