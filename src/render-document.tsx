import type { ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const DOCTYPE = '<!DOCTYPE html>';

/**
 * Renders a document template with its data into the final HTML page. The page must be
 * self-contained, styles and images inline: the PDF converter loads nothing else.
 */
export function renderDocument<Props extends object>(Template: ComponentType<Props>, props: Props): string {
  return DOCTYPE + renderToStaticMarkup(<Template {...props} />);
}
