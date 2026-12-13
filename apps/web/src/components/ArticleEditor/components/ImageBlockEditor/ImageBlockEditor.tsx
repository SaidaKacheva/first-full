'use client';

import {
  ARTICLE_CAPTION_MAX_LENGTH,
  ARTICLE_IMAGE_ALT_MAX_LENGTH,
  ARTICLE_IMAGE_URL_MAX_LENGTH,
  isAllowedLinkUrl,
  type ImageBlock,
} from '@strainer/shared';
import { useState } from 'react';

import { TextField } from '@/components/TextField/TextField';

import type { BlockFieldErrors } from '../../common/helpers';

import styles from './ImageBlockEditor.module.scss';

interface ImageBlockEditorProps {
  block: ImageBlock;
  errors?: BlockFieldErrors | undefined;
  onChange: (block: ImageBlock) => void;
}

/** An image by its https address, with alt text and an optional caption. */
export function ImageBlockEditor({ block, errors, onChange }: ImageBlockEditorProps) {
  // The address that failed to load, so the thumbnail hides until the author changes it.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = block.url.trim();
  const showThumbnail = isAllowedLinkUrl(url) && failedUrl !== url;

  return (
    <div className={styles.editor}>
      <TextField
        label="Image address"
        name={`image-url-${block.id}`}
        type="url"
        autoComplete="url"
        hint="An https:// link to the image file"
        maxLength={ARTICLE_IMAGE_URL_MAX_LENGTH}
        value={block.url}
        onChange={(event) => onChange({ ...block, url: event.target.value })}
        error={errors?.url}
      />
      {showThumbnail && (
        // Not next/image, as in the article itself. Decorative: the alt text field describes it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.thumbnail}
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url)}
        />
      )}
      {failedUrl === url && url !== '' && (
        <p className={styles.warning}>This image could not be loaded. Check the address.</p>
      )}
      <TextField
        label="Alt text"
        name={`image-alt-${block.id}`}
        // Free text: nothing for the browser to fill in.
        autoComplete="off"
        hint="Describe the image for people who cannot see it"
        maxLength={ARTICLE_IMAGE_ALT_MAX_LENGTH}
        value={block.alt}
        onChange={(event) => onChange({ ...block, alt: event.target.value })}
        error={errors?.alt}
      />
      <TextField
        label="Caption"
        name={`image-caption-${block.id}`}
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
