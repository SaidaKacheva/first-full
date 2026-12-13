'use client';

import {
  ARTICLE_BLOCK_TYPE,
  ARTICLE_MAX_BLOCKS,
  type Article,
  type ArticleBlock,
  type ArticleBlockType,
} from '@strainer/shared';
import { clsx } from 'clsx';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

import { ArticleView } from '@/components/ArticleView/ArticleView';
import { Button } from '@/components/Button/Button';
import { moveItem } from '@/components/SortableList/common/helpers';
import { SortableList } from '@/components/SortableList/SortableList';

import styles from './ArticleEditor.module.scss';
import { BLOCK_TYPE_LABEL, createBlock, getBlockErrors } from './common/helpers';
import { HeadingBlockEditor } from './components/HeadingBlockEditor/HeadingBlockEditor';
import { ImageBlockEditor } from './components/ImageBlockEditor/ImageBlockEditor';
import { TextBlockEditor } from './components/TextBlockEditor/TextBlockEditor';
import { VideoBlockEditor } from './components/VideoBlockEditor/VideoBlockEditor';

interface ArticleEditorProps {
  article: Article;
  onChange: (article: Article) => void;
  /**
   * How many times saving found invalid blocks. Above 0 the editor shows the errors; each new count
   * switches to Edit and focuses the first invalid field.
   */
  validationCount: number;
}

const TAB = { Edit: 'edit', Preview: 'preview' } as const;

type Tab = (typeof TAB)[keyof typeof TAB];

const ADD_BUTTONS: readonly ArticleBlockType[] = [
  ARTICLE_BLOCK_TYPE.Heading,
  ARTICLE_BLOCK_TYPE.Paragraph,
  ARTICLE_BLOCK_TYPE.Callout,
  ARTICLE_BLOCK_TYPE.Image,
  ARTICLE_BLOCK_TYPE.Video,
];

const FIELD_SELECTOR = 'input, textarea';

/** Edits a lesson article as a list of blocks, with a preview of how learners will see it. */
export function ArticleEditor({ article, onChange, validationCount }: ArticleEditorProps) {
  const id = useId();
  const containerRef = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<Tab>(TAB.Edit);
  const [seenValidationCount, setSeenValidationCount] = useState(validationCount);
  // The block whose first field gets the focus after the next render, e.g. one just added.
  const blockToFocus = useRef<string | null>(null);

  // Errors are only useful where they can be fixed; adjusting state while rendering avoids a
  // render of the preview that is thrown away at once.
  if (validationCount !== seenValidationCount) {
    setSeenValidationCount(validationCount);
    setTab(TAB.Edit);
  }

  const errors = validationCount > 0 ? getBlockErrors(article) : {};
  const blocks = article.blocks;
  const isFull = blocks.length >= ARTICLE_MAX_BLOCKS;

  useEffect(() => {
    if (validationCount === 0) return;
    containerRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [validationCount]);

  useEffect(() => {
    const blockId = blockToFocus.current;
    if (!blockId) return;
    blockToFocus.current = null;
    containerRef.current
      ?.querySelector<HTMLElement>(`[data-block-id="${blockId}"]`)
      ?.querySelector<HTMLElement>(FIELD_SELECTOR)
      ?.focus();
  });

  function setBlocks(nextBlocks: ArticleBlock[]) {
    onChange({ ...article, blocks: nextBlocks });
  }

  function updateBlock(updated: ArticleBlock) {
    setBlocks(blocks.map((block) => (block.id === updated.id ? updated : block)));
  }

  function addBlock(type: ArticleBlockType) {
    const block = createBlock(type);
    blockToFocus.current = block.id;
    setBlocks([...blocks, block]);
  }

  function blockLabel(block: ArticleBlock) {
    return `Block ${blocks.indexOf(block) + 1}: ${BLOCK_TYPE_LABEL[block.type]}`;
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const next = tab === TAB.Edit ? TAB.Preview : TAB.Edit;
    setTab(next);
    document.getElementById(`${id}-${next}-tab`)?.focus();
  }

  function renderFields(block: ArticleBlock) {
    const blockErrors = errors[block.id];
    switch (block.type) {
      case ARTICLE_BLOCK_TYPE.Heading:
        return (
          <HeadingBlockEditor block={block} error={blockErrors?.text} onChange={updateBlock} />
        );
      case ARTICLE_BLOCK_TYPE.Paragraph:
      case ARTICLE_BLOCK_TYPE.Callout:
        return <TextBlockEditor block={block} error={blockErrors?.text} onChange={updateBlock} />;
      case ARTICLE_BLOCK_TYPE.Image:
        return <ImageBlockEditor block={block} errors={blockErrors} onChange={updateBlock} />;
      case ARTICLE_BLOCK_TYPE.Video:
        return <VideoBlockEditor block={block} errors={blockErrors} onChange={updateBlock} />;
    }
  }

  function renderBlockEditor(block: ArticleBlock) {
    return (
      <div className={styles.block} data-block-id={block.id}>
        {renderFields(block)}
      </div>
    );
  }

  return (
    <section ref={containerRef} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>
          Article
        </h2>
        {/* Arrow keys move between the tabs, as in a native tab bar. */}
        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Article view"
          onKeyDown={handleTabKeyDown}
        >
          {[TAB.Edit, TAB.Preview].map((value) => (
            <button
              key={value}
              id={`${id}-${value}-tab`}
              type="button"
              role="tab"
              className={clsx(styles.tab, tab === value && styles.tabSelected)}
              aria-selected={tab === value}
              aria-controls={`${id}-panel`}
              tabIndex={tab === value ? 0 : -1}
              onClick={() => setTab(value)}
            >
              {value === TAB.Edit ? 'Edit' : 'Preview'}
            </button>
          ))}
        </div>
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}-tab`}>
        {tab === TAB.Preview ? (
          <ArticleView article={article} />
        ) : (
          <>
            {blocks.length === 0 ? (
              <p className={styles.muted}>
                No blocks yet. Add a heading, a paragraph, a callout, an image or a video.
              </p>
            ) : (
              <SortableList
                items={blocks}
                getId={(block) => block.id}
                getLabel={blockLabel}
                label="Article blocks"
                onMove={(from, to) => setBlocks(moveItem(blocks, from, to))}
                renderItem={renderBlockEditor}
                renderActions={(block) => (
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => setBlocks(blocks.filter((other) => other.id !== block.id))}
                    aria-label={`Delete ${blockLabel(block)}`}
                  >
                    <Trash2 size={20} aria-hidden="true" />
                  </button>
                )}
              />
            )}
            <div className={styles.addBar} role="group" aria-label="Add block">
              {ADD_BUTTONS.map((type) => (
                <Button
                  key={type}
                  variant="secondary"
                  disabled={isFull}
                  ariaLabel={`Add ${BLOCK_TYPE_LABEL[type].toLowerCase()}`}
                  onClick={() => addBlock(type)}
                >
                  <Plus size={18} aria-hidden="true" />
                  {BLOCK_TYPE_LABEL[type]}
                </Button>
              ))}
            </div>
            {isFull && (
              <p className={styles.muted}>
                An article can have at most {ARTICLE_MAX_BLOCKS} blocks.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
