import type { Cents, Invoice, InvoiceLine, ItemLine, Lot, VatAmount } from '../src/index.js';

interface Work {
  description: string;
  unit: string;
  unitPrice: Cents;
  vatRatePercent: number;
}

const LOT_TITLES = [
  'Séjour',
  'Cuisine',
  'Salle de bain',
  'Chambre 1',
  'Chambre 2',
  'Entrée',
  'Couloir',
  'WC',
  'Buanderie',
  'Terrasse',
];

const WORKS: [Work, ...Work[]] = [
  {
    description: 'Dépose et évacuation de l’ancien revêtement de sol',
    unit: 'm²',
    unitPrice: 1800,
    vatRatePercent: 10,
  },
  {
    description: 'Ragréage autolissant\n- primaire d’accrochage\n- épaisseur de 3 à 5 mm',
    unit: 'm²',
    unitPrice: 2400,
    vatRatePercent: 10,
  },
  {
    description: 'Fourniture et pose de carrelage grès cérame 60 x 60',
    unit: 'm²',
    unitPrice: 6850,
    vatRatePercent: 10,
  },
  {
    description: 'Plinthes assorties',
    unit: 'ml',
    unitPrice: 1250,
    vatRatePercent: 10,
  },
  {
    description: 'Isolation des murs par l’intérieur, laine minérale 120 mm',
    unit: 'm²',
    unitPrice: 4200,
    vatRatePercent: 5.5,
  },
  {
    description: 'Peinture acrylique mate, deux couches',
    unit: 'm²',
    unitPrice: 2200,
    vatRatePercent: 10,
  },
  {
    description: 'Remplacement d’une prise de courant',
    unit: 'u',
    unitPrice: 6500,
    vatRatePercent: 10,
  },
  {
    description: 'Fourniture d’un radiateur électrique à inertie',
    unit: 'u',
    unitPrice: 48900,
    vatRatePercent: 20,
  },
];

const LINES_PER_LOT = 30;
const TEXT_LINE_EVERY = 7;

/** A 300-line invoice to check pagination by eye. */
export function sampleInvoice(): Invoice {
  const lots = LOT_TITLES.map(sampleLot);
  const items = lots.flatMap((lot) => lot.lines).filter((line) => line.kind === 'item');
  const totalExcludingTax = sum(items.map((item) => item.totalExcludingTax));
  const vatByRate = vatAmountsByRate(items);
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
    lots,
    totals: {
      totalExcludingTax,
      vatByRate,
      totalIncludingTax: totalExcludingTax + sum(vatByRate.map((vat) => vat.amount)),
    },
    paymentTerms: 'Paiement à 30 jours par virement. Pénalités de retard : trois fois le taux d’intérêt légal.',
    legalMentions: [
      'Artisan Exemple SARL au capital de 10 000 € · SIRET 000 000 000 00000 · TVA FR00 000000000',
      'Assurance décennale : Assureur Exemple, contrat n° 0000000, couverture France métropolitaine',
    ],
  };
}

function sampleLot(title: string, lotIndex: number): Lot {
  const lines = Array.from({ length: LINES_PER_LOT }, (_, lineIndex) =>
    sampleLine(lotIndex * LINES_PER_LOT + lineIndex),
  );
  const items = lines.filter((line) => line.kind === 'item');
  return { title, totalExcludingTax: sum(items.map((item) => item.totalExcludingTax)), lines };
}

function sampleLine(index: number): InvoiceLine {
  if (index % TEXT_LINE_EVERY === TEXT_LINE_EVERY - 1) {
    return { kind: 'text', text: 'Protection des sols et nettoyage du chantier compris' };
  }
  const work = WORKS[index % WORKS.length] ?? WORKS[0];
  const quantity = sampleQuantity(work, index);
  return {
    kind: 'item',
    description: work.description,
    quantity,
    unit: work.unit,
    unitPriceExcludingTax: work.unitPrice,
    vatRatePercent: work.vatRatePercent,
    totalExcludingTax: Math.round(quantity * work.unitPrice),
  };
}

function sampleQuantity(work: Work, index: number): number {
  return work.unit === 'u' ? 1 + (index % 4) : 2 + ((index * 7) % 23) / 2;
}

// Stands in for the invoicing module, which owns amounts and their rounding.
function vatAmountsByRate(items: ItemLine[]): VatAmount[] {
  const baseByRate = new Map<number, Cents>();
  for (const item of items) {
    baseByRate.set(item.vatRatePercent, (baseByRate.get(item.vatRatePercent) ?? 0) + item.totalExcludingTax);
  }
  return [...baseByRate.entries()]
    .sort(([rateA], [rateB]) => rateA - rateB)
    .map(([ratePercent, base]) => ({ ratePercent, amount: Math.round((base * ratePercent) / 100) }));
}

function sum(amounts: Cents[]): Cents {
  return amounts.reduce((total, amount) => total + amount, 0);
}
