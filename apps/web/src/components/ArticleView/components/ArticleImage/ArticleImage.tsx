'use client';

import { isAllowedLinkUrl, type ImageBlock } from '@strainer/shared';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';

import styles from './ArticleImage.module.scss';

interface ArticleImageProps {
  image: ImageBlock;
}

/** An image linked from another site, with a placeholder when that site does not serve it. */
export function ArticleImage({ image }: ArticleImageProps) {
  // An unfinished block in the editor's preview has no usable address yet.
  const [hasFailed, setHasFailed] = useState(() => !isAllowedLinkUrl(image.url));

  return (
    <figure className={styles.figure}>
      {hasFailed ? (
        <div className={styles.placeholder} role="img" aria-label={image.alt || 'Image'}>
          <ImageOff size={24} aria-hidden="true" />
          <span aria-hidden="true">Image could not be loaded</span>
        </div>
      ) : (
        // Not next/image: optimizing would make our server fetch any address an author pastes.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.image}
          src={image.url}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          // The image host need not learn which lesson the learner is reading.
          referrerPolicy="no-referrer"
          onError={() => setHasFailed(true)}
        />
      )}
      {image.caption && <figcaption className={styles.caption}>{image.caption}</figcaption>}
    </figure>
  );
}
