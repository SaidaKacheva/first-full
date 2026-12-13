import type { Article } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ArticleEditor } from './ArticleEditor';

vi.mock('@/lib/platform/platform', () => ({ openExternalUrl: vi.fn() }));

const EMPTY: Article = { version: 1, blocks: [] };

function paragraph(id: number, text: string) {
  return { id: `00000000-0000-4000-8000-00000000000${id}`, type: 'paragraph' as const, text };
}

interface HarnessProps {
  initial?: Article;
  validationCount?: number;
  onChange?: (article: Article) => void;
}

// Keeps the article in state like the lesson form does, so edits show up.
function Harness({ initial = EMPTY, validationCount = 0, onChange }: HarnessProps) {
  const [article, setArticle] = useState(initial);
  return (
    <ArticleEditor
      article={article}
      validationCount={validationCount}
      onChange={(next) => {
        setArticle(next);
        onChange?.(next);
      }}
    />
  );
}

function lastArticle(onChange: ReturnType<typeof vi.fn<(article: Article) => void>>): Article {
  const call = onChange.mock.calls.at(-1);
  if (!call) throw new Error('onChange was not called');
  return call[0];
}

describe('ArticleEditor', () => {
  it('starts empty and adds blocks of each type with the focus in the new block', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByText(/No blocks yet/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add heading' }));
    expect(screen.getByRole('textbox', { name: 'Heading' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Add paragraph' }));
    expect(screen.getByRole('textbox', { name: 'Paragraph' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Add callout' }));
    expect(screen.getByRole('textbox', { name: 'Callout text' })).toHaveFocus();

    const list = screen.getByRole('list', { name: 'Article blocks' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });

  it('edits a heading level and a callout kind', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(article: Article) => void>();
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Add heading' }));
    await user.type(screen.getByRole('textbox', { name: 'Heading' }), 'Basics');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'Subsection');
    await user.click(screen.getByRole('button', { name: 'Add callout' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Kind' }), 'Warning');

    expect(lastArticle(onChange).blocks).toMatchObject([
      { type: 'heading', level: 3, text: 'Basics' },
      { type: 'callout', variant: 'warning', text: '' },
    ]);
  });

  it('makes the selected text bold and italic with the buttons', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(article: Article) => void>();
    render(
      <Harness
        initial={{ version: 1, blocks: [paragraph(1, 'say hola now')] }}
        onChange={onChange}
      />,
    );
    const textarea = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Paragraph' });

    textarea.setSelectionRange(4, 8);
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(textarea).toHaveValue('say **hola** now');
    // The same word stays selected, so the next button formats it too.
    await user.click(screen.getByRole('button', { name: 'Italic' }));

    expect(textarea).toHaveValue('say ***hola*** now');
    expect(textarea).toHaveFocus();
  });

  it('adds a link through the dialog and checks the address', async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ version: 1, blocks: [paragraph(1, 'see the guide')] }} />);
    const textarea = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Paragraph' });

    textarea.setSelectionRange(4, 13);
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    const dialog = screen.getByRole('dialog', { name: 'Add link' });
    const address = within(dialog).getByRole('textbox', { name: 'Address' });
    expect(address).toHaveAttribute('autocomplete', 'url');

    await user.type(address, 'http://example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Add link' }));
    expect(
      within(dialog).getByText('Enter an address that starts with https://'),
    ).toBeInTheDocument();

    await user.clear(address);
    await user.type(address, 'https://example.com{Enter}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(textarea).toHaveValue('see [the guide](https://example.com)');
  });

  it('closes the link dialog without changes on Cancel', async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ version: 1, blocks: [paragraph(1, 'text')] }} />);

    await user.click(screen.getByRole('button', { name: 'Add link' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Paragraph' })).toHaveValue('text');
  });

  it('moves and deletes blocks', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(article: Article) => void>();
    render(
      <Harness
        initial={{ version: 1, blocks: [paragraph(1, 'First'), paragraph(2, 'Second')] }}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Move Block 1: Paragraph down' }));
    expect(
      lastArticle(onChange).blocks.map((block) => ('text' in block ? block.text : '')),
    ).toEqual(['Second', 'First']);

    await user.click(screen.getByRole('button', { name: 'Delete Block 1: Paragraph' }));
    expect(
      lastArticle(onChange).blocks.map((block) => ('text' in block ? block.text : '')),
    ).toEqual(['First']);
  });

  it('previews the article, unsaved edits included', async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ version: 1, blocks: [paragraph(1, 'Say ')] }} />);

    await user.type(screen.getByRole('textbox', { name: 'Paragraph' }), '**hola**');
    await user.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('hola').tagName).toBe('STRONG');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Edit' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Paragraph' })).toBeInTheDocument();
  });

  it('shows errors at the blocks and returns to Edit with the focus on the first one', async () => {
    const user = userEvent.setup();
    const article = { version: 1 as const, blocks: [paragraph(1, 'Fine'), paragraph(2, ' ')] };
    const { rerender } = render(<Harness initial={article} />);

    await user.click(screen.getByRole('tab', { name: 'Preview' }));
    rerender(<Harness initial={article} validationCount={1} />);

    const [, invalid] = screen.getAllByRole('textbox', { name: 'Paragraph' });
    expect(invalid).toHaveAttribute('aria-invalid', 'true');
    expect(invalid).toHaveFocus();
    expect(screen.getByText('Text is required')).toBeInTheDocument();
  });

  it('edits an image block and requires its address and alt text', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(article: Article) => void>();
    const { rerender } = render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Add image' }));
    const address = screen.getByRole('textbox', { name: 'Image address' });
    expect(address).toHaveFocus();
    expect(address).toHaveAttribute('autocomplete', 'url');

    rerender(<Harness onChange={onChange} validationCount={1} />);
    expect(screen.getByText('Image address is required')).toBeInTheDocument();
    expect(screen.getByText('Alt text is required')).toBeInTheDocument();

    await user.type(address, 'https://example.com/cat.png');
    await user.type(screen.getByRole('textbox', { name: 'Alt text' }), 'A cat');
    await user.type(screen.getByRole('textbox', { name: 'Caption' }), 'Gato');

    expect(lastArticle(onChange).blocks).toMatchObject([
      { type: 'image', url: 'https://example.com/cat.png', alt: 'A cat', caption: 'Gato' },
    ]);
    expect(screen.queryByText('Alt text is required')).not.toBeInTheDocument();
  });

  it('reads the video from a pasted link and rejects other links', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(article: Article) => void>();
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Add video' }));
    const link = screen.getByRole('textbox', { name: 'Video link' });

    await user.type(link, 'https://example.com/clip');
    expect(link).toHaveAccessibleDescription(/Paste a YouTube or Vimeo video link/);
    expect(lastArticle(onChange).blocks).toMatchObject([{ type: 'video', videoId: '' }]);

    await user.clear(link);
    await user.type(link, 'https://vimeo.com/76979871');
    expect(link).toHaveAccessibleDescription('Vimeo video');
    expect(lastArticle(onChange).blocks).toMatchObject([
      { type: 'video', provider: 'vimeo', videoId: '76979871' },
    ]);
  });

  it('shows the saved video as an ordinary link', () => {
    render(
      <Harness
        initial={{
          version: 1,
          blocks: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              type: 'video',
              provider: 'youtube',
              videoId: 'dQw4w9WgXcQ',
            },
          ],
        }}
      />,
    );

    expect(screen.getByRole('textbox', { name: 'Video link' })).toHaveValue(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
  });
});
