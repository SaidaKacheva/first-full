export const VIDEO_PROVIDER = { YouTube: 'youtube', Vimeo: 'vimeo' } as const;

export type VideoProvider = (typeof VIDEO_PROVIDER)[keyof typeof VIDEO_PROVIDER];

export const VIDEO_ID_PATTERN: Record<VideoProvider, RegExp> = {
  [VIDEO_PROVIDER.YouTube]: /^[A-Za-z0-9_-]{11}$/,
  [VIDEO_PROVIDER.Vimeo]: /^\d{1,15}$/,
};

/** A video on a hosting service; the article stores only this, never a URL to embed. */
export interface VideoRef {
  provider: VideoProvider;
  videoId: string;
}

const YOUTUBE_HOSTS = new Set(['youtube.com', 'm.youtube.com', 'youtube-nocookie.com']);
// Paths that carry the id as their second segment: /shorts/<id>, /embed/<id>, /live/<id>.
const YOUTUBE_ID_PATHS = new Set(['shorts', 'embed', 'live']);

function toRef(provider: VideoProvider, videoId: string | null | undefined): VideoRef | null {
  return videoId && VIDEO_ID_PATTERN[provider].test(videoId) ? { provider, videoId } : null;
}

function parseYouTube(host: string, url: URL, segments: string[]): VideoRef | null {
  if (host === 'youtu.be') return toRef(VIDEO_PROVIDER.YouTube, segments[0]);
  if (!YOUTUBE_HOSTS.has(host)) return null;
  if (segments[0] === 'watch') return toRef(VIDEO_PROVIDER.YouTube, url.searchParams.get('v'));
  if (segments[0] && YOUTUBE_ID_PATHS.has(segments[0])) {
    return toRef(VIDEO_PROVIDER.YouTube, segments[1]);
  }
  return null;
}

function parseVimeo(host: string, segments: string[]): VideoRef | null {
  // Only public videos: a private link adds a hash segment that the player needs too.
  if (host === 'vimeo.com' && segments.length === 1)
    return toRef(VIDEO_PROVIDER.Vimeo, segments[0]);
  if (host === 'player.vimeo.com' && segments[0] === 'video' && segments.length === 2) {
    return toRef(VIDEO_PROVIDER.Vimeo, segments[1]);
  }
  return null;
}

/** The video a pasted YouTube or Vimeo link points to, or null for anything else. */
export function parseVideoUrl(text: string): VideoRef | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const segments = url.pathname.split('/').filter(Boolean);
  return parseYouTube(host, url, segments) ?? parseVimeo(host, segments);
}

/** The player to embed; built only from a checked id, so it can never point elsewhere. */
export function videoEmbedUrl({ provider, videoId }: VideoRef): string {
  const id = encodeURIComponent(videoId);
  return provider === VIDEO_PROVIDER.YouTube
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`
    : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`;
}

/** The video's ordinary page, e.g. to show in the editor's link field. */
export function videoPageUrl({ provider, videoId }: VideoRef): string {
  const id = encodeURIComponent(videoId);
  return provider === VIDEO_PROVIDER.YouTube
    ? `https://www.youtube.com/watch?v=${id}`
    : `https://vimeo.com/${id}`;
}
