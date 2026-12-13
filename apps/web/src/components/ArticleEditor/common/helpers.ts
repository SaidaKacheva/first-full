import {
  ARTICLE_BLOCK_TYPE,
  articleSchema,
  CALLOUT_VARIANT,
  type Article,
  type ArticleBlock,
  type ArticleBlockType,
} from '@strainer/shared';

export const BLOCK_TYPE_LABEL: Record<ArticleBlockType, string> = {
  [ARTICLE_BLOCK_TYPE.Heading]: 'Heading',
  [ARTICLE_BLOCK_TYPE.Paragraph]: 'Paragraph',
  [ARTICLE_BLOCK_TYPE.Callout]: 'Callout',
};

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
  }
}

/** The first validation message of each invalid block, by block id. */
export function getBlockErrors(article: Article): Record<string, string> {
  const result = articleSchema.safeParse(article);
  const errors: Record<string, string> = {};
  if (result.success) return errors;

  for (const issue of result.error.issues) {
    const [field, index] = issue.path;
    if (field !== 'blocks' || typeof index !== 'number') continue;
    const block = article.blocks[index];
    if (block && !(block.id in errors)) errors[block.id] = issue.message;
  }
  return errors;
}
