'use client';

import {
  ARTICLE_BLOCK_TEXT_MAX_LENGTH,
  ARTICLE_BLOCK_TYPE,
  CALLOUT_VARIANT,
  type CalloutBlock,
  type ParagraphBlock,
} from '@strainer/shared';
import { useLayoutEffect, useRef, useState } from 'react';

import { SelectField } from '@/components/SelectField/SelectField';
import { TextArea } from '@/components/TextArea/TextArea';

import { FormatToolbar } from '../FormatToolbar/FormatToolbar';
import { LinkDialog } from '../LinkDialog/LinkDialog';

import { insertLink, wrapSelection, type TextEdit } from './common/helpers';
import styles from './TextBlockEditor.module.scss';

type TextBlock = ParagraphBlock | CalloutBlock;

interface TextBlockEditorProps<B extends TextBlock> {
  block: B;
  error?: string | undefined;
  onChange: (block: B) => void;
}

const CALLOUT_OPTIONS = [
  { value: CALLOUT_VARIANT.Info, label: 'Info' },
  { value: CALLOUT_VARIANT.Tip, label: 'Tip' },
  { value: CALLOUT_VARIANT.Warning, label: 'Warning' },
] as const;

interface Range {
  start: number;
  end: number;
}

/** A paragraph or callout: text with formatting buttons; a callout also has a kind. */
export function TextBlockEditor<B extends TextBlock>({
  block,
  error,
  onChange,
}: TextBlockEditorProps<B>) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Where the selection goes once the formatted text is rendered.
  const pendingSelection = useRef<Range | null>(null);
  // The selection the link is for, saved when the dialog opens and takes the focus.
  const [linkRange, setLinkRange] = useState<Range | null>(null);
  const label = block.type === ARTICLE_BLOCK_TYPE.Callout ? 'Callout text' : 'Paragraph';

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    const selection = pendingSelection.current;
    if (!textarea || !selection) return;
    pendingSelection.current = null;
    textarea.focus();
    textarea.setSelectionRange(selection.start, selection.end);
  }, [block.text]);

  function applyEdit(edit: TextEdit) {
    pendingSelection.current = { start: edit.selectionStart, end: edit.selectionEnd };
    onChange({ ...block, text: edit.value });
  }

  // A textarea keeps its selection after losing focus, so it can be read when a button is pressed.
  function currentRange(): Range {
    const textarea = textareaRef.current;
    return textarea
      ? { start: textarea.selectionStart, end: textarea.selectionEnd }
      : { start: block.text.length, end: block.text.length };
  }

  function wrap(marker: string) {
    const { start, end } = currentRange();
    applyEdit(wrapSelection(block.text, start, end, marker));
  }

  function closeLinkDialog() {
    setLinkRange(null);
    textareaRef.current?.focus();
  }

  return (
    <div className={styles.editor}>
      {block.type === ARTICLE_BLOCK_TYPE.Callout && (
        <SelectField
          label="Kind"
          name={`variant-${block.id}`}
          value={block.variant}
          options={CALLOUT_OPTIONS}
          onChange={(variant) => onChange({ ...block, variant })}
        />
      )}
      <TextArea
        ref={textareaRef}
        label={label}
        name={`text-${block.id}`}
        value={block.text}
        onChange={(event) => onChange({ ...block, text: event.target.value })}
        // Free text: nothing for the browser to fill in.
        autoComplete="off"
        maxLength={ARTICLE_BLOCK_TEXT_MAX_LENGTH}
        rows={3}
        error={error}
        toolbar={
          <FormatToolbar
            label={label}
            onBold={() => wrap('**')}
            onItalic={() => wrap('*')}
            onLink={() => setLinkRange(currentRange())}
          />
        }
      />
      {linkRange && (
        <LinkDialog
          onCancel={closeLinkDialog}
          onSubmit={(url) => {
            setLinkRange(null);
            applyEdit(insertLink(block.text, linkRange.start, linkRange.end, url));
          }}
        />
      )}
    </div>
  );
}
