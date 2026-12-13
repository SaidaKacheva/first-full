import { z } from 'zod';

import { isAllowedLinkUrl } from './inline.js';
import { VIDEO_ID_PATTERN, VIDEO_PROVIDER } from './video.js';

export const ARTICLE_MAX_BLOCKS = 200;
export const ARTICLE_HEADING_MAX_LENGTH = 200;
export const ARTICLE_BLOCK_TEXT_MAX_LENGTH = 10_000;
export const ARTICLE_IMAGE_URL_MAX_LENGTH = 2000;
export const ARTICLE_IMAGE_ALT_MAX_LENGTH = 300;
export const ARTICLE_CAPTION_MAX_LENGTH = 300;

export const ARTICLE_BLOCK_TYPE = {
  Heading: 'heading',
  Paragraph: 'paragraph',
  Callout: 'callout',
  Image: 'image',
  Video: 'video',
} as const;

export type ArticleBlockType = (typeof ARTICLE_BLOCK_TYPE)[keyof typeof ARTICLE_BLOCK_TYPE];

/** Highlighted fragments: a side note, a tip or a warning. */
export const CALLOUT_VARIANT = { Info: 'info', Tip: 'tip', Warning: 'warning' } as const;

export type CalloutVariant = (typeof CALLOUT_VARIANT)[keyof typeof CALLOUT_VARIANT];

/** Section (2) and subsection (3); level 1 is the lesson title. */
export const HEADING_LEVELS = [2, 3] as const;

export type HeadingLevel = (typeof HEADING_LEVELS)[number];

const blockIdSchema = z.uuid();

// Paragraph and callout text keeps its line breaks; only the ends are trimmed. Inline formatting
// (see parseInline) is stored as written.
const blockTextSchema = z
  .string()
  .trim()
  .min(1, 'Text is required')
  .max(
    ARTICLE_BLOCK_TEXT_MAX_LENGTH,
    `Text must be at most ${ARTICLE_BLOCK_TEXT_MAX_LENGTH} characters`,
  );

export const headingBlockSchema = z.object({
  id: blockIdSchema,
  type: z.literal(ARTICLE_BLOCK_TYPE.Heading),
  level: z.union([z.literal(2), z.literal(3)]),
  text: z
    .string()
    .trim()
    .min(1, 'Heading text is required')
    .max(
      ARTICLE_HEADING_MAX_LENGTH,
      `Heading must be at most ${ARTICLE_HEADING_MAX_LENGTH} characters`,
    ),
});

export const paragraphBlockSchema = z.object({
  id: blockIdSchema,
  type: z.literal(ARTICLE_BLOCK_TYPE.Paragraph),
  text: blockTextSchema,
});

export const calloutBlockSchema = z.object({
  id: blockIdSchema,
  type: z.literal(ARTICLE_BLOCK_TYPE.Callout),
  variant: z.enum(CALLOUT_VARIANT),
  text: blockTextSchema,
});

// Blank captions are dropped, so an optional caption is either text or absent.
const captionSchema = z
  .string()
  .trim()
  .max(
    ARTICLE_CAPTION_MAX_LENGTH,
    `Caption must be at most ${ARTICLE_CAPTION_MAX_LENGTH} characters`,
  )
  .transform((value) => (value === '' ? undefined : value))
  // Outside the transform, so the key stays optional in the inferred type.
  .optional();

export const imageBlockSchema = z.object({
  id: blockIdSchema,
  type: z.literal(ARTICLE_BLOCK_TYPE.Image),
  url: z
    .string()
    .trim()
    .min(1, 'Image address is required')
    .max(
      ARTICLE_IMAGE_URL_MAX_LENGTH,
      `Image address must be at most ${ARTICLE_IMAGE_URL_MAX_LENGTH} characters`,
    )
    .refine(isAllowedLinkUrl, 'Image address must start with https://'),
  // Required: without it the image means nothing to people using a screen reader.
  alt: z
    .string()
    .trim()
    .min(1, 'Alt text is required')
    .max(
      ARTICLE_IMAGE_ALT_MAX_LENGTH,
      `Alt text must be at most ${ARTICLE_IMAGE_ALT_MAX_LENGTH} characters`,
    ),
  caption: captionSchema,
});

export const videoBlockSchema = z
  .object({
    id: blockIdSchema,
    type: z.literal(ARTICLE_BLOCK_TYPE.Video),
    provider: z.enum(VIDEO_PROVIDER),
    videoId: z.string(),
    caption: captionSchema,
  })
  // The id is all the embed URL is built from, so it must be exactly what the provider uses.
  .refine((block) => VIDEO_ID_PATTERN[block.provider].test(block.videoId), {
    path: ['videoId'],
    error: 'Paste a YouTube or Vimeo video link',
  });

export const articleBlockSchema = z.discriminatedUnion('type', [
  headingBlockSchema,
  paragraphBlockSchema,
  calloutBlockSchema,
  imageBlockSchema,
  videoBlockSchema,
]);

/** A lesson's article: an ordered list of blocks. `version` lets the format change later. */
export const articleSchema = z.object({
  version: z.literal(1),
  blocks: z
    .array(articleBlockSchema)
    .max(ARTICLE_MAX_BLOCKS, `An article can have at most ${ARTICLE_MAX_BLOCKS} blocks`)
    .refine((blocks) => new Set(blocks.map((block) => block.id)).size === blocks.length, {
      error: 'Block ids must be unique',
    }),
});

export type HeadingBlock = z.infer<typeof headingBlockSchema>;
export type ParagraphBlock = z.infer<typeof paragraphBlockSchema>;
export type CalloutBlock = z.infer<typeof calloutBlockSchema>;
export type ImageBlock = z.infer<typeof imageBlockSchema>;
export type VideoBlock = z.infer<typeof videoBlockSchema>;
export type ArticleBlock = z.infer<typeof articleBlockSchema>;
export type Article = z.infer<typeof articleSchema>;

/** A new article with no blocks; a fresh object each time, so callers may change it. */
export function createEmptyArticle(): Article {
  return { version: 1, blocks: [] };
}
