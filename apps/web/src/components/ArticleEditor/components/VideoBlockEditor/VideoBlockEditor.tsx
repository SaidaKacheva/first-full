'use client';

import {
  ARTICLE_CAPTION_MAX_LENGTH,
  parseVideoUrl,
  VIDEO_ID_PATTERN,
  VIDEO_PROVIDER,
  videoPageUrl,
  type VideoBlock,
} from '@strainer/shared';
import { useState } from 'react';

import { TextField } from '@/components/TextField/TextField';

import type { BlockFieldErrors } from '../../common/helpers';

import styles from './VideoBlockEditor.module.scss';

interface VideoBlockEditorProps {
  block: VideoBlock;
  errors?: BlockFieldErrors | undefined;
  onChange: (block: VideoBlock) => void;
}

const LINK_ERROR = 'Paste a YouTube or Vimeo video link';

function initialLink(block: VideoBlock): string {
  return VIDEO_ID_PATTERN[block.provider].test(block.videoId) ? videoPageUrl(block) : '';
}

/**
 * A YouTube or Vimeo video. The author pastes an ordinary link; the block keeps only the provider and
 * id read from it, and loses the id while the link cannot be read, so a broken link cannot be saved.
 */
export function VideoBlockEditor({ block, errors, onChange }: VideoBlockEditorProps) {
  const [link, setLink] = useState(() => initialLink(block));
  const video = parseVideoUrl(link);
  const isUnreadable = link.trim() !== '' && !video;

  function handleLinkChange(value: string) {
    setLink(value);
    const parsed = parseVideoUrl(value);
    onChange(parsed ? { ...block, ...parsed } : { ...block, videoId: '' });
  }

  let hint = 'A link to a YouTube or Vimeo video';
  if (video) hint = video.provider === VIDEO_PROVIDER.YouTube ? 'YouTube video' : 'Vimeo video';

  return (
    <div className={styles.editor}>
      <TextField
        label="Video link"
        name={`video-link-${block.id}`}
        type="url"
        autoComplete="url"
        hint={hint}
        value={link}
        onChange={(event) => handleLinkChange(event.target.value)}
        error={isUnreadable ? LINK_ERROR : errors?.videoId}
      />
      <TextField
        label="Caption"
        name={`video-caption-${block.id}`}
        // Free text: nothing for the browser to fill in.
        autoComplete="off"
        hint="Optional"
        maxLength={ARTICLE_CAPTION_MAX_LENGTH}
        value={block.caption ?? ''}
        onChange={(event) => onChange({ ...block, caption: event.target.value })}
        error={errors?.caption}
      />
    </div>
  );
}
