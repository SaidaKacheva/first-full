import {
  ARTICLE_BLOCK_TYPE,
  articleSchema,
  CALLOUT_VARIANT,
  VIDEO_PROVIDER,
  type Article,
  type ArticleBlock,
  type ArticleBlockType,
} from '@strainer/shared';

export const BLOCK_TYPE_LABEL: Record<ArticleBlockType, string> = {
  [ARTICLE_BLOCK_TYPE.Heading]: 'Heading',
  [ARTICLE_BLOCK_TYPE.Paragraph]: 'Paragraph',
  [ARTICLE_BLOCK_TYPE.Callout]: 'Callout',
  [ARTICLE_BLOCK_TYPE.Image]: 'Image',
  [ARTICLE_BLOCK_TYPE.Video]: 'Video',
};

/** Validation messages of one block, by field name, e.g. `{ alt: 'Alt text is required' }`. */
export type BlockFieldErrors = Partial<Record<string, string>>;

/** An empty block of the given type with a new id. */
export function createBlock(type: ArticleBlockType): ArticleBlock {
  const id = crypto.randomUUID();
  switch (type) {
    case ARTICLE_BLOCK_TYPE.Heading:
      return { id, type, level: 2, text: '' };
    case ARTICLE_BLOCK_TYPE.Paragraph:
      return { id, type, text: '' };
    case ARTICLE_BLOCK_TYPE.Callout:
      return { id, type, variant: CALLOUT_VARIANT.Info, text: '' };
    case ARTICLE_BLOCK_TYPE.Image:
      return { id, type, url: '', alt: '' };
    case ARTICLE_BLOCK_TYPE.Video:
      return { id, type, provider: VIDEO_PROVIDER.YouTube, videoId: '' };
  }
}

/** The first validation message of each invalid field, by block id and field name. */
export function getBlockErrors(article: Article): Record<string, BlockFieldErrors> {
  const result = articleSchema.safeParse(article);
  const errors: Record<string, BlockFieldErrors> = {};
  if (result.success) return errors;

  for (const issue of result.error.issues) {
    const [list, index, field] = issue.path;
    if (list !== 'blocks' || typeof index !== 'number' || typeof field !== 'string') continue;
    const block = article.blocks[index];
    if (!block) continue;
    const blockErrors = (errors[block.id] ??= {});
    blockErrors[field] ??= issue.message;
  }
  return errors;
}
