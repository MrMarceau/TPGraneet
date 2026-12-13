export const ACCENT_COLORS = Object.freeze({
  blue: '#1f4e79',
  green: '#2e6b3f',
  red: '#a32c2c',
  slate: '#3d4a5c',
});

export type AccentColor = keyof typeof ACCENT_COLORS;

const FONT_FAMILY = 'Arial, "Liberation Sans", Helvetica, sans-serif';

// Print rules for the PDF converter (Chromium), which paginates: the table header repeats
// on every page, a row never splits, the totals stay together, and colors print even when
// the converter is set not to print backgrounds (prefixed for older Chromium versions).
// Cells keep the line breaks typed in a description; their base rule targets bare th and td
// so that .end still right-aligns amounts.
export const INVOICE_STYLESHEET = `
@page {
  size: A4;
  margin: 14mm 12mm 16mm;
  @bottom-right {
    content: "Page " counter(page) " sur " counter(pages);
    font: 8pt ${FONT_FAMILY};
    color: #666;
  }
}

body {
  margin: 0;
  font: 9pt/1.4 ${FONT_FAMILY};
  color: #222;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

h1 {
  margin: 8mm 0 2mm;
  font-size: 15pt;
  color: var(--accent);
}

.parties {
  display: flex;
  justify-content: space-between;
}

.party {
  width: 45%;
  font-style: normal;
}

.party-name {
  font-weight: bold;
}

.facts {
  margin: 0 0 6mm;
}

th,
td {
  text-align: left;
  white-space: pre-line;
}

.lines {
  width: 100%;
  border-collapse: collapse;
}

.lines thead {
  display: table-header-group;
}

.lines tr {
  break-inside: avoid;
}

.lines th {
  padding: 2mm;
  background: var(--accent);
  color: #fff;
}

.lines td {
  padding: 1.5mm 2mm;
  border-bottom: 0.2mm solid #ddd;
  vertical-align: top;
}

.lines th:first-child,
.lines td:first-child {
  width: 1%;
  white-space: nowrap;
}

.lines .lot td {
  padding-top: 3mm;
  border-bottom-color: var(--accent);
  color: var(--accent);
  font-weight: bold;
}

.lines .text td {
  color: #555;
  font-style: italic;
}

.end {
  width: 1%;
  text-align: right;
  white-space: nowrap;
}

.closing {
  margin-top: 6mm;
  break-inside: avoid;
}

.totals {
  width: 45%;
  margin-left: auto;
  border-collapse: collapse;
}

.totals td {
  padding: 1mm 2mm;
}

.totals .grand-total td {
  border-top: 0.4mm solid var(--accent);
  font-weight: bold;
}

.legal-mentions {
  margin-top: 8mm;
  color: #666;
  font-size: 7.5pt;
}
`;
