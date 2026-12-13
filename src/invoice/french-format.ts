import type { Cents, IsoDate } from './invoice.js';

const CENTS_PER_EURO = 100;

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: 'UTC' });

export const formatEuros = (amount: Cents): string => euros.format(amount / CENTS_PER_EURO);

export const formatPercent = (ratePercent: number): string => percent.format(ratePercent / 100);

export const formatQuantity = (value: number): string => quantity.format(value);

export const formatDate = (isoDate: IsoDate): string => date.format(new Date(isoDate));
