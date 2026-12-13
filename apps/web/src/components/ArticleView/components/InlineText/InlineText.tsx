'use client';

import { parseInline, type InlineNode } from '@strainer/shared';
import type { MouseEvent, ReactNode } from 'react';

import { openExternalUrl } from '@/lib/platform/platform';

import styles from './InlineText.module.scss';

interface InlineTextProps {
  /** Text with inline markup: `**bold**`, `*italic*`, `[label](https://…)`. */
  text: string;
}

function openLink(event: MouseEvent<HTMLAnchorElement>, href: string) {
  // External pages leave the app: in a WebView shell they go to the system browser.
  event.preventDefault();
  openExternalUrl(href);
}

function renderNodes(nodes: InlineNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    switch (node.type) {
      case 'text':
        return node.value;
      case 'bold':
        return <strong key={index}>{renderNodes(node.children)}</strong>;
      case 'italic':
        return <em key={index}>{renderNodes(node.children)}</em>;
      case 'link':
        return (
          <a
            key={index}
            className={styles.link}
            href={node.href}
            rel="noopener noreferrer"
            onClick={(event) => openLink(event, node.href)}
          >
            {renderNodes(node.children)}
          </a>
        );
    }
  });
}

/** Renders inline markup as elements; the text never reaches the page as HTML. */
export function InlineText({ text }: InlineTextProps) {
  return <>{renderNodes(parseInline(text))}</>;
}
