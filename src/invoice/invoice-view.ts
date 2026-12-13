import { formatDate, formatEuros, formatPercent, formatQuantity } from './french-format.js';
import { ACCENT_COLORS } from './invoice-styles.js';
import type { Address, DocumentSettings, Invoice, InvoiceTotals, ItemLine, Lot, Party } from './invoice.js';

export interface PartyView {
  name: string;
  addressLines: string[];
}

export interface ItemView {
  kind: 'item';
  number: string;
  description: string;
  quantity: string;
  unit: string;
  quantityWithUnit: string;
  unitPrice: string;
  vatRate: string;
  total: string;
}

export interface TextView {
  kind: 'text';
  text: string;
}

export interface LotView {
  number: string;
  title: string;
  total: string;
  lines: (ItemView | TextView)[];
}

export interface TotalView {
  label: string;
  amount: string;
}

/** What the invoice template displays, already numbered and formatted: the template only lays it out. */
export interface InvoiceView {
  title: string;
  accentColor: string;
  issuer: PartyView;
  customer: PartyView;
  issueDate: string;
  dueDate: string;
  worksiteAddress: string;
  separateQuantityAndUnit: boolean;
  lots: LotView[];
  totals: { breakdown: TotalView[]; grandTotal: TotalView };
  paymentTerms: string;
  legalMentions: string[];
}

const NO_BREAK_SPACE = '\u00a0';

export function toInvoiceView(invoice: Invoice, settings: DocumentSettings): InvoiceView {
  return {
    title: `Facture ${invoice.number}`,
    accentColor: accentColorOf(settings),
    issuer: toPartyView(invoice.issuer),
    customer: toPartyView(invoice.customer),
    issueDate: formatDate(invoice.issueDate),
    dueDate: formatDate(invoice.dueDate),
    worksiteAddress: addressLines(invoice.worksiteAddress).join(', '),
    separateQuantityAndUnit: settings.separateQuantityAndUnit,
    lots: invoice.lots.map((lot, index) => toLotView(lot, String(index + 1))),
    totals: toTotalsView(invoice.totals),
    paymentTerms: invoice.paymentTerms,
    legalMentions: invoice.legalMentions,
  };
}

// The type cannot vouch for settings read back from storage, saved before a palette change.
function accentColorOf(settings: DocumentSettings): string {
  if (!Object.hasOwn(ACCENT_COLORS, settings.accentColor)) {
    throw new Error(`Unknown accent color: ${settings.accentColor}`);
  }
  return ACCENT_COLORS[settings.accentColor];
}

function toLotView(lot: Lot, lotNumber: string): LotView {
  const lines: LotView['lines'] = [];
  let itemCount = 0;
  for (const line of lot.lines) {
    if (line.kind === 'text') {
      lines.push({ kind: 'text', text: line.text });
    } else {
      itemCount += 1;
      lines.push(toItemView(line, `${lotNumber}.${itemCount}`));
    }
  }
  return { number: lotNumber, title: lot.title, total: formatEuros(lot.totalExcludingTax), lines };
}

function toItemView(line: ItemLine, number: string): ItemView {
  const quantity = formatQuantity(line.quantity);
  return {
    kind: 'item',
    number,
    description: line.description,
    quantity,
    unit: line.unit,
    quantityWithUnit: `${quantity}${NO_BREAK_SPACE}${line.unit}`,
    unitPrice: formatEuros(line.unitPriceExcludingTax),
    vatRate: formatPercent(line.vatRatePercent),
    total: formatEuros(line.totalExcludingTax),
  };
}

function toPartyView(party: Party): PartyView {
  return { name: party.name, addressLines: addressLines(party.address) };
}

function addressLines(address: Address): string[] {
  return [address.street, `${address.postalCode} ${address.city}`];
}

function toTotalsView(totals: InvoiceTotals): InvoiceView['totals'] {
  return {
    breakdown: [
      { label: 'Total HT', amount: formatEuros(totals.totalExcludingTax) },
      ...totals.vatByRate.map((vat) => ({
        label: `TVA ${formatPercent(vat.ratePercent)}`,
        amount: formatEuros(vat.amount),
      })),
    ],
    grandTotal: { label: 'Total TTC', amount: formatEuros(totals.totalIncludingTax) },
  };
}
