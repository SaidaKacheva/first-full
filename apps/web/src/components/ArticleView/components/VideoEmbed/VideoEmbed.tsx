'use client';

import { VIDEO_ID_PATTERN, VIDEO_PROVIDER, videoEmbedUrl, type VideoBlock } from '@strainer/shared';
import { Play } from 'lucide-react';
import { useState } from 'react';

import styles from './VideoEmbed.module.scss';

interface VideoEmbedProps {
  video: VideoBlock;
}

const PROVIDER_LABEL = {
  [VIDEO_PROVIDER.YouTube]: 'YouTube',
  [VIDEO_PROVIDER.Vimeo]: 'Vimeo',
} as const;

/**
 * A YouTube or Vimeo video that loads its player only when the learner presses Play: the page stays
 * light on mobile networks, and the video service sees nothing until then.
 */
export function VideoEmbed({ video }: VideoEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const provider = PROVIDER_LABEL[video.provider];
  const name = video.caption ?? `${provider} video`;
  // An unfinished block in the editor's preview has no video yet.
  const hasVideo = VIDEO_ID_PATTERN[video.provider].test(video.videoId);

  return (
    <figure className={styles.figure}>
      <div className={styles.frame}>
        {!hasVideo ? (
          <p className={styles.missing}>No video link yet</p>
        ) : isPlaying ? (
          <iframe
            className={styles.player}
            src={videoEmbedUrl(video)}
            title={name}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // YouTube refuses to play embeds that send no referrer.
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            className={styles.poster}
            aria-label={`Play video: ${name}`}
            onClick={() => setIsPlaying(true)}
          >
            <span className={styles.playIcon}>
              <Play size={28} aria-hidden="true" />
            </span>
            <span className={styles.provider} aria-hidden="true">
              {provider}
            </span>
          </button>
        )}
      </div>
      {video.caption && <figcaption className={styles.caption}>{video.caption}</figcaption>}
    </figure>
  );
}
