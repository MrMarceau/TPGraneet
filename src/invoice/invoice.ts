import type { AccentColor } from './invoice-styles.js';

/** An amount in euro cents, as computed and rounded by the invoicing module. */
export type Cents = number;

/** A calendar date written YYYY-MM-DD. */
export type IsoDate = string;

export interface Address {
  street: string;
  postalCode: string;
  city: string;
}

export interface Party {
  name: string;
  address: Address;
}

export interface ItemLine {
  kind: 'item';
  description: string;
  quantity: number;
  unit: string;
  unitPriceExcludingTax: Cents;
  vatRatePercent: number;
  totalExcludingTax: Cents;
}

/** A free text line between priced lines, such as a note on the work. */
export interface TextLine {
  kind: 'text';
  text: string;
}

export type InvoiceLine = ItemLine | TextLine;

/** A group of lines, such as one room or one trade of the worksite. */
export interface Lot {
  title: string;
  totalExcludingTax: Cents;
  lines: InvoiceLine[];
}

export interface VatAmount {
  ratePercent: number;
  amount: Cents;
}

export interface InvoiceTotals {
  totalExcludingTax: Cents;
  vatByRate: VatAmount[];
  totalIncludingTax: Cents;
}

/**
 * The invoice as frozen when it was issued. Every amount comes from the invoicing
 * module: the document displays them and never computes them.
 */
export interface Invoice {
  number: string;
  issueDate: IsoDate;
  dueDate: IsoDate;
  issuer: Party;
  customer: Party;
  worksiteAddress: Address;
  lots: Lot[];
  totals: InvoiceTotals;
  paymentTerms: string;
  legalMentions: string[];
}

/** The layout options a customer can pick: bounded, so that every combination renders. */
export interface DocumentSettings {
  accentColor: AccentColor;
  separateQuantityAndUnit: boolean;
}
