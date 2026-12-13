import type { Article } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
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
});
