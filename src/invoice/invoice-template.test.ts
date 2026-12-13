import { describe, expect, it } from 'vitest';

import { renderDocument } from '../render-document.js';
import { aLot, aTextLine, anInvoice, anItem, defaultSettings } from './invoice.fixtures.js';
import { InvoiceTemplate } from './invoice-template.js';

function columnsCoveredByEachRow(html: string): number[] {
  const linesTable = html.match(/<table class="lines">.*?<\/table>/s)?.[0] ?? '';
  const rows = linesTable.match(/<tr.*?<\/tr>/gs) ?? [];
  return rows.map((row) =>
    (row.match(/<t[hd][ >][^>]*/g) ?? []).reduce(
      (covered, cell) => covered + Number(/colspan="(\d+)"/i.exec(cell)?.[1] ?? 1),
      0,
    ),
  );
}

describe('InvoiceTemplate', () => {
  it.each([
    { separateQuantityAndUnit: false, columnCount: 6 },
    { separateQuantityAndUnit: true, columnCount: 7 },
  ])(
    'makes every row span the $columnCount header columns when separateQuantityAndUnit is $separateQuantityAndUnit',
    ({ separateQuantityAndUnit, columnCount }) => {
      const invoice = anInvoice({ lots: [aLot({ lines: [anItem(), aTextLine()] })] });

      const html = renderDocument(InvoiceTemplate, {
        invoice,
        settings: { ...defaultSettings, separateQuantityAndUnit },
      });

      // The header row, then the lot, item and text rows.
      expect(columnsCoveredByEachRow(html)).toEqual([columnCount, columnCount, columnCount, columnCount]);
    },
  );

  it('renders HTML typed by a user as plain text in every field, so the PDF converter never loads it', () => {
    const injectedHtml = '<img src="http://169.254.169.254/latest/meta-data/">';
    const injectedAddress = { street: injectedHtml, postalCode: injectedHtml, city: injectedHtml };
    const injectedParty = { name: injectedHtml, address: injectedAddress };
    const invoice = anInvoice({
      number: injectedHtml,
      issuer: injectedParty,
      customer: injectedParty,
      worksiteAddress: injectedAddress,
      lots: [
        aLot({
          title: injectedHtml,
          lines: [anItem({ description: injectedHtml, unit: injectedHtml }), aTextLine(injectedHtml)],
        }),
      ],
      paymentTerms: injectedHtml,
      legalMentions: [injectedHtml],
    });

    const html = renderDocument(InvoiceTemplate, { invoice, settings: defaultSettings });

    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=&quot;http://169.254.169.254/latest/meta-data/&quot;&gt;');
  });
});
