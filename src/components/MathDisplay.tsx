import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { DisplayContent } from '../core/types';

interface MathDisplayProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathDisplay({ latex, block = false, className = '' }: MathDisplayProps) {
  const html = katex.renderToString(latex, {
    displayMode: block,
    throwOnError: false,
    strict: false,
  });

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function ContentDisplay({
  content,
  block = false,
  className = '',
}: {
  content: DisplayContent;
  block?: boolean;
  className?: string;
}) {
  if (content.kind === 'latex') {
    return <MathDisplay latex={content.value} block={block} className={className} />;
  }
  return <span className={`whitespace-pre-line ${className}`}>{content.value}</span>;
}
