import { describe, expect, it } from 'vitest';

import { isAllowedLinkUrl, parseInline } from './inline.js';

const text = (value: string) => ({ type: 'text', value });

describe('parseInline', () => {
  it('returns plain text as one node', () => {
    expect(parseInline('Hello, world')).toEqual([text('Hello, world')]);
  });

  it('returns nothing for an empty string', () => {
    expect(parseInline('')).toEqual([]);
  });

  it('parses bold and italic', () => {
    expect(parseInline('a **b** *c* d')).toEqual([
      text('a '),
      { type: 'bold', children: [text('b')] },
      text(' '),
      { type: 'italic', children: [text('c')] },
      text(' d'),
    ]);
  });

  it('nests italic in bold and bold in italic', () => {
    expect(parseInline('**a *b* c**')).toEqual([
      {
        type: 'bold',
        children: [text('a '), { type: 'italic', children: [text('b')] }, text(' c')],
      },
    ]);
    expect(parseInline('*a **b** c*')).toEqual([
      {
        type: 'italic',
        children: [text('a '), { type: 'bold', children: [text('b')] }, text(' c')],
      },
    ]);
  });

  it('parses https links with formatted text', () => {
    expect(parseInline('See [the **docs**](https://example.com/a?b=1).')).toEqual([
      text('See '),
      {
        type: 'link',
        href: 'https://example.com/a?b=1',
        children: [text('the '), { type: 'bold', children: [text('docs')] }],
      },
      text('.'),
    ]);
  });

  it('keeps links to anything but https as plain text', () => {
    for (const source of [
      '[a](http://example.com)',
      '[a](javascript:alert(1))',
      '[a](https://exa mple.com)',
      '[a](/relative)',
    ]) {
      expect(parseInline(source)).toEqual([text(source)]);
    }
  });

  it('does not put a link inside a link', () => {
    expect(parseInline('[a [b](https://b.example)](https://a.example)')).toEqual([
      text('[a '),
      { type: 'link', href: 'https://b.example', children: [text('b')] },
      text('](https://a.example)'),
    ]);
  });

  it('keeps unclosed and empty markers as plain text', () => {
    expect(parseInline('**open')).toEqual([text('**open')]);
    expect(parseInline('*open')).toEqual([text('*open')]);
    expect(parseInline('****')).toEqual([text('****')]);
    expect(parseInline('[label]')).toEqual([text('[label]')]);
    expect(parseInline('[label](https://example.com')).toEqual([
      text('[label](https://example.com'),
    ]);
  });

  it('does not treat spaced asterisks as italic', () => {
    expect(parseInline('2 * 3 * 4')).toEqual([text('2 * 3 * 4')]);
  });

  it('turns escaped characters into plain text', () => {
    expect(parseInline('\\*not italic\\* and \\[not a link\\](https://example.com)')).toEqual([
      text('*not italic* and [not a link](https://example.com)'),
    ]);
    expect(parseInline('a \\\\ b')).toEqual([text('a \\ b')]);
  });

  it('keeps a backslash before other characters', () => {
    expect(parseInline('C:\\temp')).toEqual([text('C:\\temp')]);
  });

  it('keeps line breaks', () => {
    expect(parseInline('one\n**two**')).toEqual([
      text('one\n'),
      { type: 'bold', children: [text('two')] },
    ]);
  });
});

describe('isAllowedLinkUrl', () => {
  it('allows only valid https addresses', () => {
    expect(isAllowedLinkUrl('https://example.com/a?b=1')).toBe(true);
    expect(isAllowedLinkUrl('http://example.com')).toBe(false);
    expect(isAllowedLinkUrl('https://')).toBe(false);
    expect(isAllowedLinkUrl('https://exa mple.com')).toBe(false);
  });
});
