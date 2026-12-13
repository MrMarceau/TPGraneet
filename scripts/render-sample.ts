import { mkdirSync, writeFileSync } from 'node:fs';

import { InvoiceTemplate, renderDocument } from '../src/index.js';
import { sampleInvoice } from './sample-invoice.js';

const OUTPUT_DIRECTORY = 'out';
const OUTPUT_FILE = `${OUTPUT_DIRECTORY}/sample-invoice.html`;

const html = renderDocument(InvoiceTemplate, {
  invoice: sampleInvoice(),
  settings: { accentColor: 'blue', separateQuantityAndUnit: true },
});

mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
writeFileSync(OUTPUT_FILE, html);
console.log(`Sample invoice written to ${OUTPUT_FILE}`);
