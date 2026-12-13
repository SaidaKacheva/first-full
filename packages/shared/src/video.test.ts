import { describe, expect, it } from 'vitest';

import { parseVideoUrl, videoEmbedUrl, videoPageUrl } from './video.js';

const YT = { provider: 'youtube', videoId: 'dQw4w9WgXcQ' };
const VIMEO = { provider: 'vimeo', videoId: '76979871' };

describe('parseVideoUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=42',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    'http://www.youtube.com/live/dQw4w9WgXcQ',
    '  https://youtu.be/dQw4w9WgXcQ  ',
  ])('reads a YouTube link: %s', (link) => {
    expect(parseVideoUrl(link)).toEqual(YT);
  });

  it.each(['https://vimeo.com/76979871', 'https://player.vimeo.com/video/76979871?h=x'])(
    'reads a Vimeo link: %s',
    (link) => {
      expect(parseVideoUrl(link)).toEqual(VIMEO);
    },
  );

  it.each([
    '',
    'not a link',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/channel/UC123',
    'https://youtu.be/dQw4w9WgXcQ/extra/../../evil',
    'https://vimeo.com/76979871/abcdef1234',
    'https://vimeo.com/channels/staffpicks',
    'javascript:alert(1)//youtu.be/dQw4w9WgXcQ',
    'ftp://youtu.be/dQw4w9WgXcQ',
  ])('rejects %s', (link) => {
    expect(parseVideoUrl(link)).toBeNull();
  });
});

describe('video URLs', () => {
  it('builds the embed and page addresses', () => {
    expect(videoEmbedUrl({ provider: 'youtube', videoId: 'dQw4w9WgXcQ' })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0',
    );
    expect(videoEmbedUrl({ provider: 'vimeo', videoId: '76979871' })).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1',
    );
    expect(videoPageUrl({ provider: 'youtube', videoId: 'dQw4w9WgXcQ' })).toBe(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
    expect(videoPageUrl({ provider: 'vimeo', videoId: '76979871' })).toBe(
      'https://vimeo.com/76979871',
    );
  });
});
