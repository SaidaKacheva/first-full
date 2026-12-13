import { ARTICLE_HEADING_MAX_LENGTH, type HeadingBlock } from '@strainer/shared';

import { SelectField } from '@/components/SelectField/SelectField';
import { TextField } from '@/components/TextField/TextField';

import styles from './HeadingBlockEditor.module.scss';

interface HeadingBlockEditorProps {
  block: HeadingBlock;
  error?: string | undefined;
  onChange: (block: HeadingBlock) => void;
}

const LEVEL_OPTIONS = [
  { value: '2', label: 'Section' },
  { value: '3', label: 'Subsection' },
] as const;

/** A section or subsection heading. */
export function HeadingBlockEditor({ block, error, onChange }: HeadingBlockEditorProps) {
  return (
    <div className={styles.editor}>
      <SelectField
        label="Level"
        name={`level-${block.id}`}
        value={block.level === 2 ? '2' : '3'}
        options={LEVEL_OPTIONS}
        onChange={(level) => onChange({ ...block, level: level === '2' ? 2 : 3 })}
      />
      <TextField
        label="Heading"
        name={`heading-${block.id}`}
        value={block.text}
        onChange={(event) => onChange({ ...block, text: event.target.value })}
        // Free text: nothing for the browser to fill in.
        autoComplete="off"
        maxLength={ARTICLE_HEADING_MAX_LENGTH}
        error={error}
      />
    </div>
  );
}
