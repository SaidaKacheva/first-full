import {
  ARTICLE_BLOCK_TYPE,
  CALLOUT_VARIANT,
  type Article,
  type ArticleBlock,
  type CalloutVariant,
} from '@strainer/shared';
import { clsx } from 'clsx';
import { Info, Lightbulb, TriangleAlert, type LucideIcon } from 'lucide-react';

import styles from './ArticleView.module.scss';
import { InlineText } from './components/InlineText/InlineText';

interface ArticleViewProps {
  article: Article;
}

// Class names match the variant values (.info, .tip, .warning).
const CALLOUTS: Record<CalloutVariant, { icon: LucideIcon; label: string }> = {
  [CALLOUT_VARIANT.Info]: { icon: Info, label: 'Info' },
  [CALLOUT_VARIANT.Tip]: { icon: Lightbulb, label: 'Tip' },
  [CALLOUT_VARIANT.Warning]: { icon: TriangleAlert, label: 'Warning' },
};

function renderBlock(block: ArticleBlock) {
  switch (block.type) {
    case ARTICLE_BLOCK_TYPE.Heading: {
      const Heading = block.level === 2 ? 'h2' : 'h3';
      return (
        <Heading key={block.id} className={clsx(styles.heading, styles[`heading${block.level}`])}>
          {block.text}
        </Heading>
      );
    }
    case ARTICLE_BLOCK_TYPE.Paragraph:
      return (
        <p key={block.id} className={styles.paragraph}>
          <InlineText text={block.text} />
        </p>
      );
    case ARTICLE_BLOCK_TYPE.Callout: {
      const { icon: Icon, label } = CALLOUTS[block.variant];
      return (
        <div key={block.id} role="note" className={clsx(styles.callout, styles[block.variant])}>
          <Icon className={styles.calloutIcon} size={20} aria-hidden="true" />
          <p className={styles.calloutText}>
            {/* The icon is decorative, so screen readers get the kind of callout as text. */}
            <span className={styles.visuallyHidden}>{label}: </span>
            <InlineText text={block.text} />
          </p>
        </div>
      );
    }
  }
}

/** A lesson article as learners see it. */
export function ArticleView({ article }: ArticleViewProps) {
  if (article.blocks.length === 0) {
    return <p className={styles.empty}>This lesson has no article yet.</p>;
  }

  return <div className={styles.article}>{article.blocks.map(renderBlock)}</div>;
}
