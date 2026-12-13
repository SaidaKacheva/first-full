import type { Article } from '@strainer/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openExternalUrl } from '@/lib/platform/platform';

import { ArticleView } from './ArticleView';

vi.mock('@/lib/platform/platform', () => ({ openExternalUrl: vi.fn() }));

const article: Article = {
  version: 1,
  blocks: [
    { id: '00000000-0000-4000-8000-000000000001', type: 'heading', level: 2, text: 'Greetings' },
    { id: '00000000-0000-4000-8000-000000000002', type: 'heading', level: 3, text: 'Formal' },
    {
      id: '00000000-0000-4000-8000-000000000003',
      type: 'paragraph',
      text: 'Say **hola** and *adiós*. See [the guide](https://example.com/guide).',
    },
    {
      id: '00000000-0000-4000-8000-000000000004',
      type: 'callout',
      variant: 'warning',
      text: 'Do not say **tú** to strangers.',
    },
  ],
};

describe('ArticleView', () => {
  beforeEach(() => {
    vi.mocked(openExternalUrl).mockClear();
  });

  it('renders headings at their levels', () => {
    render(<ArticleView article={article} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Greetings' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Formal' })).toBeInTheDocument();
  });

  it('renders inline formatting as elements', () => {
    render(<ArticleView article={article} />);

    expect(screen.getByText('hola').tagName).toBe('STRONG');
    expect(screen.getByText('adiós').tagName).toBe('EM');
    expect(screen.getByRole('link', { name: 'the guide' })).toHaveAttribute(
      'href',
      'https://example.com/guide',
    );
  });

  it('never renders markup in the text as HTML', () => {
    render(
      <ArticleView
        article={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'paragraph',
              text: '<img src=x onerror=alert(1)> [x](javascript:alert(1))',
            },
          ],
        }}
      />,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument();
  });

  it('opens links through the platform layer', async () => {
    const user = userEvent.setup();
    render(<ArticleView article={article} />);

    await user.click(screen.getByRole('link', { name: 'the guide' }));

    expect(openExternalUrl).toHaveBeenCalledWith('https://example.com/guide');
  });

  it('names the kind of a callout for screen readers', () => {
    render(<ArticleView article={article} />);

    const callout = screen.getByRole('note');
    expect(callout).toHaveTextContent('Warning: Do not say tú to strangers.');
    expect(within(callout).getByText('tú').tagName).toBe('STRONG');
  });

  it('says when there is no article', () => {
    render(<ArticleView article={{ version: 1, blocks: [] }} />);

    expect(screen.getByText('This lesson has no article yet.')).toBeInTheDocument();
  });

  it('shows an image with its alt text and caption, without sending a referrer', () => {
    render(
      <ArticleView
        article={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'image',
              url: 'https://example.com/cat.png',
              alt: 'A sleeping cat',
              caption: 'Gato',
            },
          ],
        }}
      />,
    );

    const image = screen.getByRole('img', { name: 'A sleeping cat' });
    expect(image).toHaveAttribute('src', 'https://example.com/cat.png');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.getByText('Gato').tagName).toBe('FIGCAPTION');
  });

  it('shows a placeholder when the image cannot be loaded', () => {
    render(
      <ArticleView
        article={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'image',
              url: 'https://example.com/gone.png',
              alt: 'A sleeping cat',
            },
          ],
        }}
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: 'A sleeping cat' }));

    expect(screen.getByRole('img', { name: 'A sleeping cat' }).tagName).toBe('DIV');
    expect(screen.getByText('Image could not be loaded')).toBeInTheDocument();
  });

  it('loads the video player only after Play is pressed', async () => {
    const user = userEvent.setup();
    render(
      <ArticleView
        article={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'video',
              provider: 'youtube',
              videoId: 'dQw4w9WgXcQ',
              caption: 'Greetings in Madrid',
            },
          ],
        }}
      />,
    );
    expect(screen.queryByTitle('Greetings in Madrid')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Play video: Greetings in Madrid' }));

    expect(screen.getByTitle('Greetings in Madrid')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0',
    );
  });

  it('names a video without a caption by its provider', () => {
    render(
      <ArticleView
        article={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'video',
              provider: 'vimeo',
              videoId: '76979871',
            },
          ],
        }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Play video: Vimeo video' })).toBeInTheDocument();
  });
});
