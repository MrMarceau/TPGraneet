import type { DocumentSettings, Invoice, ItemLine, Lot, TextLine } from './invoice.js';

export const defaultSettings: DocumentSettings = {
  accentColor: 'blue',
  separateQuantityAndUnit: false,
};

export function anItem(overrides: Partial<ItemLine> = {}): ItemLine {
  return {
    kind: 'item',
    description: 'Pose de carrelage grès cérame',
    quantity: 12.5,
    unit: 'm²',
    unitPriceExcludingTax: 4500,
    vatRatePercent: 10,
    totalExcludingTax: 56250,
    ...overrides,
  };
}

export function aTextLine(text = 'Fourniture comprise'): TextLine {
  return { kind: 'text', text };
}

export function aLot(overrides: Partial<Lot> = {}): Lot {
  return {
    title: 'Salle de bain',
    totalExcludingTax: 56250,
    lines: [anItem()],
    ...overrides,
  };
}

export function anInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    number: 'F-2026-0042',
    issueDate: '2026-12-13',
    dueDate: '2027-01-12',
    issuer: {
      name: 'Artisan Exemple SARL',
      address: { street: '8 rue des Artisans', postalCode: '69003', city: 'Lyon' },
    },
    customer: {
      name: 'SCI Exemple',
      address: { street: '21 avenue des Tilleuls', postalCode: '69006', city: 'Lyon' },
    },
    worksiteAddress: { street: '3 place du Marché', postalCode: '69002', city: 'Lyon' },
    lots: [aLot()],
    totals: {
      totalExcludingTax: 56250,
      vatByRate: [{ ratePercent: 10, amount: 5625 }],
      totalIncludingTax: 61875,
    },
    paymentTerms: 'Paiement à 30 jours par virement.',
    legalMentions: ['SARL au capital de 10 000 € · SIRET 000 000 000 00000'],
    ...overrides,
  };
}
