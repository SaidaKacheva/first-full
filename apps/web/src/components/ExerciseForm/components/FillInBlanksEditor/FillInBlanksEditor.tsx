'use client';

import {
  EXERCISE_QUESTION_MAX_LENGTH,
  FILL_IN_BLANKS_TEXT_MAX_LENGTH,
  GAP_MODE,
  parseGapMarkup,
  type GapMode,
} from '@strainer/shared';
import { useLayoutEffect, useRef, type MouseEvent } from 'react';

import { TextArea } from '@/components/TextArea/TextArea';
import { TextField } from '@/components/TextField/TextField';

import type { DraftErrors, FillInBlanksDraft } from '../../common/helpers';

import { describeGap, insertGap } from './common/helpers';
import styles from './FillInBlanksEditor.module.scss';

interface FillInBlanksEditorProps {
  draft: FillInBlanksDraft;
  errors: DraftErrors;
  onChange: (draft: FillInBlanksDraft) => void;
}

interface Range {
  start: number;
  end: number;
}

// Pressing a button would move focus off the textarea; keeping it there keeps the selection visible
// and the on-screen keyboard open.
function keepFocus(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

// Room for markup around the text: the limit is on the text itself, checked on Save.
const MARKUP_MAX_LENGTH = FILL_IN_BLANKS_TEXT_MAX_LENGTH * 2;

/** Text with gaps written as markup, buttons that make gaps, and the gaps as they were read. */
export function FillInBlanksEditor({ draft, errors, onChange }: FillInBlanksEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Where the selection goes once the new text is rendered.
  const pendingSelection = useRef<Range | null>(null);
  const parsed = parseGapMarkup(draft.markup);
  const gaps =
    'segments' in parsed ? parsed.segments.filter((segment) => segment.kind === 'gap') : [];

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    const selection = pendingSelection.current;
    if (!textarea || !selection) return;
    pendingSelection.current = null;
    textarea.focus();
    textarea.setSelectionRange(selection.start, selection.end);
  }, [draft.markup]);

  function addGap(mode: GapMode) {
    // A textarea keeps its selection after losing focus, so it can be read when a button is pressed.
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? draft.markup.length;
    const end = textarea?.selectionEnd ?? draft.markup.length;
    const edit = insertGap(draft.markup, start, end, mode);
    pendingSelection.current = { start: edit.selectionStart, end: edit.selectionEnd };
    onChange({ ...draft, markup: edit.value });
  }

  return (
    <div className={styles.editor}>
      <TextField
        label="Instructions"
        name="instructions"
        value={draft.instructions}
        onChange={(event) => onChange({ ...draft, instructions: event.target.value })}
        autoComplete="off"
        maxLength={EXERCISE_QUESTION_MAX_LENGTH}
        hint="Optional, e.g. “Choose the right form of the verb”"
        error={errors.instructions}
      />
      <TextArea
        ref={textareaRef}
        label="Text"
        name="markup"
        value={draft.markup}
        onChange={(event) => onChange({ ...draft, markup: event.target.value })}
        autoComplete="off"
        maxLength={MARKUP_MAX_LENGTH}
        rows={5}
        hint="Select a word and make it a gap. [cat|kitten] is typed in, any of the answers is right; {*is|are} is chosen from a list, * marks the right option."
        error={errors.markup}
        toolbar={
          <div className={styles.toolbar} role="group" aria-label="Add gap">
            <button
              type="button"
              className={styles.toolbarButton}
              onMouseDown={keepFocus}
              onClick={() => addGap(GAP_MODE.Input)}
            >
              Input gap
            </button>
            <button
              type="button"
              className={styles.toolbarButton}
              onMouseDown={keepFocus}
              onClick={() => addGap(GAP_MODE.Select)}
            >
              Choice gap
            </button>
          </div>
        }
      />

      <section className={styles.gaps} aria-label="Gaps">
        <h3 className={styles.gapsTitle}>Gaps</h3>
        {'error' in parsed ? (
          <p className={styles.muted}>{parsed.error}</p>
        ) : (
          <ol className={styles.gapList}>
            {gaps.map((gap) => (
              <li key={gap.id}>
                <span className={styles.gapMode}>
                  {gap.mode === GAP_MODE.Input ? 'Typed:' : 'Choice:'}
                </span>{' '}
                {describeGap(gap)}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
