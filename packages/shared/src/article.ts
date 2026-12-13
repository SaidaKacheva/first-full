import { z } from 'zod';

export const ARTICLE_MAX_BLOCKS = 200;
export const ARTICLE_HEADING_MAX_LENGTH = 200;
export const ARTICLE_BLOCK_TEXT_MAX_LENGTH = 10_000;

export const ARTICLE_BLOCK_TYPE = {
  Heading: 'heading',
  Paragraph: 'paragraph',
  Callout: 'callout',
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

export const articleBlockSchema = z.discriminatedUnion('type', [
  headingBlockSchema,
  paragraphBlockSchema,
  calloutBlockSchema,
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
export type ArticleBlock = z.infer<typeof articleBlockSchema>;
export type Article = z.infer<typeof articleSchema>;

/** A new article with no blocks; a fresh object each time, so callers may change it. */
export function createEmptyArticle(): Article {
  return { version: 1, blocks: [] };
}
