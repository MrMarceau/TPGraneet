import { describe, expect, it } from 'vitest';

import type { DocumentSettings } from './invoice.js';
import { aLot, aTextLine, anInvoice, anItem, defaultSettings } from './invoice.fixtures.js';
import { toInvoiceView, type LotView } from './invoice-view.js';

const lineNumbersOf = (lot: LotView) => lot.lines.map((line) => (line.kind === 'item' ? line.number : 'text'));

describe('toInvoiceView', () => {
  it('numbers items within their lot and gives a text line neither a number nor an amount', () => {
    const invoice = anInvoice({
      lots: [
        aLot({ lines: [anItem(), aTextLine('Évacuation des gravats comprise'), anItem()] }),
        aLot({ lines: [anItem()] }),
      ],
    });

    const { lots } = toInvoiceView(invoice, defaultSettings);

    expect(lots.map((lot) => lot.number)).toEqual(['1', '2']);
    expect(lots.map(lineNumbersOf)).toEqual([['1.1', 'text', '1.2'], ['2.1']]);
    expect(lots[0]?.lines[1]).toEqual({ kind: 'text', text: 'Évacuation des gravats comprise' });
  });

  it('refuses an accent color missing from the palette rather than printing an unreadable header', () => {
    const settingsStoredBeforeAPaletteChange: DocumentSettings = JSON.parse(
      '{ "accentColor": "purple", "separateQuantityAndUnit": false }',
    );

    expect(() => toInvoiceView(anInvoice(), settingsStoredBeforeAPaletteChange)).toThrow(
      'Unknown accent color: purple',
    );
  });
});
