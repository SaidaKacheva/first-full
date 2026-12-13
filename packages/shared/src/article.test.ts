import { describe, expect, it } from 'vitest';

import {
  ARTICLE_BLOCK_TEXT_MAX_LENGTH,
  ARTICLE_MAX_BLOCKS,
  articleSchema,
  createEmptyArticle,
} from './article.js';

const ID_1 = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const ID_2 = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';

function paragraph(id: string, text: string) {
  return { id, type: 'paragraph', text };
}

describe('articleSchema', () => {
  it('accepts every block type and trims texts', () => {
    const result = articleSchema.parse({
      version: 1,
      blocks: [
        { id: ID_1, type: 'heading', level: 2, text: ' Basics ' },
        { id: ID_2, type: 'callout', variant: 'tip', text: 'Say **hola**\n' },
      ],
    });

    expect(result.blocks).toEqual([
      { id: ID_1, type: 'heading', level: 2, text: 'Basics' },
      { id: ID_2, type: 'callout', variant: 'tip', text: 'Say **hola**' },
    ]);
  });

  it('accepts an empty article', () => {
    expect(articleSchema.parse(createEmptyArticle())).toEqual({ version: 1, blocks: [] });
  });

  it('reports an empty block text at the block', () => {
    const result = articleSchema.safeParse({ version: 1, blocks: [paragraph(ID_1, '   ')] });

    expect(result.error?.issues[0]).toMatchObject({
      path: ['blocks', 0, 'text'],
      message: 'Text is required',
    });
  });

  it('rejects unknown block types, heading levels and callout variants', () => {
    for (const block of [
      { id: ID_1, type: 'quote', text: 'a' },
      { id: ID_1, type: 'heading', level: 1, text: 'a' },
      { id: ID_1, type: 'callout', variant: 'danger', text: 'a' },
    ]) {
      expect(articleSchema.safeParse({ version: 1, blocks: [block] }).success).toBe(false);
    }
  });

  it('rejects duplicate block ids', () => {
    const result = articleSchema.safeParse({
      version: 1,
      blocks: [paragraph(ID_1, 'a'), paragraph(ID_1, 'b')],
    });

    expect(result.success).toBe(false);
  });

  it('enforces the length and block limits', () => {
    const long = paragraph(ID_1, 'a'.repeat(ARTICLE_BLOCK_TEXT_MAX_LENGTH + 1));
    expect(articleSchema.safeParse({ version: 1, blocks: [long] }).success).toBe(false);

    const many = Array.from({ length: ARTICLE_MAX_BLOCKS + 1 }, (_, index) =>
      paragraph(`00000000-0000-4000-8000-${String(index).padStart(12, '0')}`, 'a'),
    );
    expect(articleSchema.safeParse({ version: 1, blocks: many }).success).toBe(false);
  });

  it('rejects an unknown version', () => {
    expect(articleSchema.safeParse({ version: 2, blocks: [] }).success).toBe(false);
  });

  it('accepts image and video blocks and drops blank captions', () => {
    const result = articleSchema.parse({
      version: 1,
      blocks: [
        {
          id: ID_1,
          type: 'image',
          url: ' https://example.com/a.png ',
          alt: ' A cat ',
          caption: '  ',
        },
        { id: ID_2, type: 'video', provider: 'youtube', videoId: 'dQw4w9WgXcQ', caption: 'Intro' },
      ],
    });

    expect(result.blocks).toEqual([
      { id: ID_1, type: 'image', url: 'https://example.com/a.png', alt: 'A cat' },
      { id: ID_2, type: 'video', provider: 'youtube', videoId: 'dQw4w9WgXcQ', caption: 'Intro' },
    ]);
  });

  it('reports image problems at their fields', () => {
    const result = articleSchema.safeParse({
      version: 1,
      blocks: [{ id: ID_1, type: 'image', url: 'http://example.com/a.png', alt: '' }],
    });

    expect(result.error?.issues.map((issue) => [issue.path.join('.'), issue.message])).toEqual([
      ['blocks.0.url', 'Image address must start with https://'],
      ['blocks.0.alt', 'Alt text is required'],
    ]);
  });

  it('rejects a video id that does not match its provider', () => {
    for (const block of [
      { id: ID_1, type: 'video', provider: 'youtube', videoId: '' },
      { id: ID_1, type: 'video', provider: 'vimeo', videoId: 'dQw4w9WgXcQ' },
      { id: ID_1, type: 'video', provider: 'youtube', videoId: '../../evil1' },
    ]) {
      const result = articleSchema.safeParse({ version: 1, blocks: [block] });
      expect(result.error?.issues[0]?.path).toEqual(['blocks', 0, 'videoId']);
    }
  });
});
