import { INVOICE_STYLESHEET } from './invoice-styles.js';
import {
  toInvoiceView,
  type InvoiceView,
  type ItemView,
  type LotView,
  type PartyView,
  type TotalView,
} from './invoice-view.js';
import type { DocumentSettings, Invoice } from './invoice.js';

export interface InvoiceTemplateProps {
  invoice: Invoice;
  settings: DocumentSettings;
}

export function InvoiceTemplate({ invoice, settings }: InvoiceTemplateProps) {
  const view = toInvoiceView(invoice, settings);
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <title>{view.title}</title>
        <style>{`:root { --accent: ${view.accentColor}; }`}</style>
        <style>{INVOICE_STYLESHEET}</style>
      </head>
      <body>
        <header className="parties">
          <PartyBlock party={view.issuer} />
          <PartyBlock party={view.customer} />
        </header>
        <h1>{view.title}</h1>
        <p className="facts">
          Date d’émission : {view.issueDate}
          <br />
          Date d’échéance : {view.dueDate}
          <br />
          Adresse du chantier : {view.worksiteAddress}
        </p>
        <LinesTable lots={view.lots} separateQuantityAndUnit={view.separateQuantityAndUnit} />
        <section className="closing">
          <TotalsTable totals={view.totals} />
          <p>{view.paymentTerms}</p>
        </section>
        <footer className="legal-mentions">
          {view.legalMentions.map((mention, index) => (
            <p key={index}>{mention}</p>
          ))}
        </footer>
      </body>
    </html>
  );
}

function PartyBlock({ party }: { party: PartyView }) {
  return (
    <address className="party">
      <div className="party-name">{party.name}</div>
      {party.addressLines.map((line, index) => (
        <div key={index}>{line}</div>
      ))}
    </address>
  );
}

function LinesTable({ lots, separateQuantityAndUnit }: { lots: LotView[]; separateQuantityAndUnit: boolean }) {
  const columnCount = separateQuantityAndUnit ? 7 : 6;
  return (
    <table className="lines">
      <thead>
        <tr>
          <th>N°</th>
          <th>Désignation</th>
          {separateQuantityAndUnit ? (
            <>
              <th className="end">Qté</th>
              <th>Unité</th>
            </>
          ) : (
            <th className="end">Quantité</th>
          )}
          <th className="end">PU HT</th>
          <th className="end">TVA</th>
          <th className="end">Total HT</th>
        </tr>
      </thead>
      <tbody>
        {lots.map((lot) => (
          <LotRows
            key={lot.number}
            lot={lot}
            columnCount={columnCount}
            separateQuantityAndUnit={separateQuantityAndUnit}
          />
        ))}
      </tbody>
    </table>
  );
}

function LotRows({
  lot,
  columnCount,
  separateQuantityAndUnit,
}: {
  lot: LotView;
  columnCount: number;
  separateQuantityAndUnit: boolean;
}) {
  return (
    <>
      <tr className="lot">
        <td>{lot.number}</td>
        <td colSpan={columnCount - 2}>{lot.title}</td>
        <td className="end">{lot.total}</td>
      </tr>
      {lot.lines.map((line, index) =>
        line.kind === 'item' ? (
          <ItemRow key={index} item={line} separateQuantityAndUnit={separateQuantityAndUnit} />
        ) : (
          <tr key={index} className="text">
            <td />
            <td colSpan={columnCount - 1}>{line.text}</td>
          </tr>
        ),
      )}
    </>
  );
}

function ItemRow({ item, separateQuantityAndUnit }: { item: ItemView; separateQuantityAndUnit: boolean }) {
  return (
    <tr>
      <td>{item.number}</td>
      <td>{item.description}</td>
      {separateQuantityAndUnit ? (
        <>
          <td className="end">{item.quantity}</td>
          <td>{item.unit}</td>
        </>
      ) : (
        <td className="end">{item.quantityWithUnit}</td>
      )}
      <td className="end">{item.unitPrice}</td>
      <td className="end">{item.vatRate}</td>
      <td className="end">{item.total}</td>
    </tr>
  );
}

function TotalsTable({ totals }: { totals: InvoiceView['totals'] }) {
  return (
    <table className="totals">
      <tbody>
        {totals.breakdown.map((total, index) => (
          <TotalRow key={index} total={total} />
        ))}
        <TotalRow total={totals.grandTotal} className="grand-total" />
      </tbody>
    </table>
  );
}

function TotalRow({ total, className }: { total: TotalView; className?: string }) {
  return (
    <tr className={className}>
      <td>{total.label}</td>
      <td className="end">{total.amount}</td>
    </tr>
  );
}
