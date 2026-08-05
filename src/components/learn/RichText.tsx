import { Fragment } from 'react';
import { parseRichText } from '@/lib/rich-text';
import { Term } from './Term';

/**
 * Renderiza texto do catalogo com a marcacao [[conceito|texto]] convertida em
 * termos do glossario. Quebras de paragrafo (\n\n) viram <p>.
 */
export function RichText(props: { children: string; className?: string }) {
  const paragraphs = props.children.split('\n\n');

  return (
    <>
      {paragraphs.map((paragraph, pIndex) => (
        <p key={pIndex} className={props.className}>
          {parseRichText(paragraph).map((node, index) =>
            node.kind === 'text' ? (
              <Fragment key={index}>{node.value}</Fragment>
            ) : (
              <Term key={index} concept={node.concept}>
                {node.label}
              </Term>
            ),
          )}
        </p>
      ))}
    </>
  );
}
