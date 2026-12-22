import type { FC, JSX, ReactNode } from 'react';

import Markdown, { type Components } from 'react-markdown';

import { isInternalPath } from '@/lib/links';

const Heading: FC<{ children?: ReactNode }> = ({ children }) => <p className='mb-2 font-semibold'>{children}</p>;

const components: Components = {
  // Product reviews can influence the assistant, so only links to our own pages are clickable.
  a: ({ href, children }) =>
    isInternalPath(href) ? (
      <a href={href} target='_blank' rel='noopener noreferrer' className='text-accent underline decoration-accent/30 hover:decoration-accent'>
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  // A heading here would compete with the page's own headings.
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  p: ({ children }) => <p className='mb-2 last:mb-0'>{children}</p>,
  ul: ({ children }) => <ul className='mb-2 list-disc pl-4 last:mb-0'>{children}</ul>,
  ol: ({ children }) => <ol className='mb-2 list-decimal pl-4 last:mb-0'>{children}</ol>,
};

export const ChatMarkdown: FC<{ text: string }> = ({ text }): JSX.Element => (
  <Markdown components={components} disallowedElements={['img']}>
    {text}
  </Markdown>
);
