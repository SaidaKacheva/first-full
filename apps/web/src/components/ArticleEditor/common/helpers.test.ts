import { describe, expect, it } from 'vitest';

import { createBlock, getBlockErrors } from './helpers';

describe('createBlock', () => {
  it('creates empty blocks with distinct ids', () => {
    const heading = createBlock('heading');
    const callout = createBlock('callout');

    expect(heading).toMatchObject({ type: 'heading', level: 2, text: '' });
    expect(callout).toMatchObject({ type: 'callout', variant: 'info', text: '' });
    expect(heading.id).not.toBe(callout.id);
  });
});

describe('getBlockErrors', () => {
  it('maps each invalid block to its first message', () => {
    const valid = { ...createBlock('paragraph'), text: 'Hola' };
    const empty = createBlock('heading');

    expect(getBlockErrors({ version: 1, blocks: [valid, empty] })).toEqual({
      [empty.id]: { text: 'Heading text is required' },
    });
  });

  it('keeps the errors of each field of a block', () => {
    const image = createBlock('image');

    expect(getBlockErrors({ version: 1, blocks: [image] })).toEqual({
      [image.id]: { url: 'Image address is required', alt: 'Alt text is required' },
    });
  });

  it('returns nothing for a valid article', () => {
    expect(getBlockErrors({ version: 1, blocks: [] })).toEqual({});
  });
});
