import { ArrowLeft, CheckCircle2, Clock, AlertTriangle, Printer } from "lucide-react";
import { TransactionRecord } from "../types/transaction";
import {
  deliveryOutcomeLabel,
  formatDateTime,
  formatNaira,
  paymentStatusLabel,
  purchaseAckLabel,
} from "../utils/formatters";
import { ShieldReceiptMark } from "./BrandMark";

interface DigitalReceiptViewProps {
  transaction: TransactionRecord;
  onBack: () => void;
}

/**
 * Deterministic visual QR matrix derived from transaction reference for prototype display.
 */
function PrototypeQRMatrix({ seed }: { seed: string }) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const finderFilled = (r: number, c: number) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: { r: number; c: number }[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) {
        if (finderFilled(r, c)) cells.push({ r, c });
      } else {
        const bitHash = Math.imul(hash ^ (r * 31 + c * 17), 2654435761);
        if ((bitHash >>> 28) % 2 === 0) {
          cells.push({ r, c });
        }
      }
    }
  }

  return (
    <svg
      width="88"
      height="88"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Prototype verification QR pattern for ${seed}`}
      className="rounded border border-[#E3E0D6] bg-white p-1"
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c}
          y={cell.r}
          width={1}
          height={1}
          fill="#0E3B2C"
        />
      ))}
    </svg>
  );
}

export function DigitalReceiptView({ transaction, onBack }: DigitalReceiptViewProps) {
  return (
    <div className="min-h-screen bg-[#FAF9F5] pb-14 text-[#121815]">
      {/* Non-Printable Toolbar */}
      <div className="no-print border-b border-[#E3E0D6] bg-white">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#525E58] hover:text-[#0E3B2C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Transaction Record
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154E3B]"
          >
            <Printer className="h-3.5 w-3.5 text-[#CCA049]" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable Document Sheet */}
      <div className="mx-auto mt-6 max-w-4xl px-4 sm:px-6">
        <article className="print-only-full overflow-hidden rounded-2xl border border-[#D4D0C5] bg-white shadow-sm">
          {/* Document Header */}
          <div className="border-b border-[#E3E0D6] bg-[#0E3B2C] px-6 py-6 text-white sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white p-1.5">
                  <ShieldReceiptMark size={30} />
                </div>
                <div>
                  <p className="font-display text-xl font-bold tracking-tight text-white">
                    EriTrail
                  </p>
                  <p className="text-xs text-white/75">
                    Every transaction. Every acknowledgement. Every proof.
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#CCA049]">
                  Digital Transaction Record
                </p>
                <p className="font-mono text-lg font-bold text-white">
                  {transaction.reference}
                </p>
                <p className="tabular-nums text-xs text-white/75">
                  Issued {formatDateTime(transaction.createdAt)} · {transaction.channel}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-7 p-6 sm:p-8">
            {/* Parties */}
            <div className="grid gap-6 border-b border-[#F0EDE4] pb-6 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#9E6F1D]">
                  Seller
                </p>
                <p className="mt-1 font-display text-base font-bold text-[#0E3B2C]">
                  {transaction.seller.businessName}
                </p>
                <p className="text-xs text-[#525E58]">
                  {transaction.seller.ownerName} ({transaction.seller.handle})
                </p>
                <p className="text-xs text-[#525E58]">{transaction.seller.location}</p>
                <p className="mt-1 font-mono text-[11px] text-[#525E58]">
                  ID: {transaction.seller.merchantId}
                </p>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#9E6F1D]">
                  Buyer &amp; Destination
                </p>
                <p className="mt-1 font-display text-base font-bold text-[#121815]">
                  {transaction.buyer.name}
                </p>
                <p className="text-xs text-[#525E58]">Contact: {transaction.buyer.contact}</p>
                <p className="mt-1 text-xs text-[#121815]">
                  {transaction.buyer.deliveryDestination}
                </p>
              </div>
            </div>

            {/* Order Summary */}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
                Order Summary
              </p>
              <table className="mt-2.5 w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3E0D6] text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                    <th className="py-2.5 pr-4">Item Description</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                    <th className="py-2.5 pl-4 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {transaction.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 font-medium text-[#121815]">
                        {item.description}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-[#525E58]">
                        {item.quantity ?? "—"}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-[#525E58]">
                        {formatNaira(item.unitPrice)}
                      </td>
                      <td className="tabular-nums py-3 pl-4 text-right font-semibold text-[#121815]">
                        {formatNaira(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#0E3B2C]">
                    <td
                      colSpan={3}
                      className="py-3 pr-4 text-right text-xs font-semibold uppercase tracking-wider text-[#525E58]"
                    >
                      Total Transaction Amount
                    </td>
                    <td className="tabular-nums py-3 pl-4 text-right font-display text-lg font-bold text-[#0E3B2C]">
                      {formatNaira(transaction.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 3-Layer Evidence Grid */}
            <div className="grid gap-4 md:grid-cols-3">
              {/* Payment Record */}
              <div className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
                  Payment Record
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0E3B2C]">
                  {transaction.payment.status === "confirmed_by_seller" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#9E6F1D]" />
                  )}
                  {paymentStatusLabel(transaction.payment.status)}
                </p>
                <p className="mt-1.5 text-xs text-[#525E58]">
                  Buyer statement: &ldquo;{transaction.payment.buyerStatement}&rdquo;
                </p>
                {transaction.payment.confirmedAt && (
                  <p className="tabular-nums mt-2 text-[11px] text-[#525E58]">
                    Confirmed {formatDateTime(transaction.payment.confirmedAt)} by{" "}
                    {transaction.payment.confirmedBy}
                  </p>
                )}
              </div>

              {/* Purchase Acknowledgement */}
              <div className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
                  Purchase Acknowledgement
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0E3B2C]">
                  {transaction.purchaseAcknowledgement.status === "acknowledged" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : transaction.purchaseAcknowledgement.status === "discrepancy_flagged" ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#991B1B]" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#9E6F1D]" />
                  )}
                  {purchaseAckLabel(transaction.purchaseAcknowledgement.status)}
                </p>
                {transaction.purchaseAcknowledgement.acknowledgedAt ? (
                  <p className="tabular-nums mt-2 text-[11px] text-[#525E58]">
                    Recorded {formatDateTime(transaction.purchaseAcknowledgement.acknowledgedAt)}{" "}
                    by {transaction.purchaseAcknowledgement.confirmedByName}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-[#525E58]">
                    Buyer has not yet confirmed pre-delivery details.
                  </p>
                )}
              </div>

              {/* Delivery Confirmation */}
              <div className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
                  Delivery Confirmation
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0E3B2C]">
                  {transaction.deliveryConfirmation.outcome === "received_correct" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : transaction.deliveryConfirmation.outcome === "pending" ? (
                    <Clock className="h-3.5 w-3.5 text-[#9E6F1D]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#991B1B]" />
                  )}
                  {deliveryOutcomeLabel(transaction.deliveryConfirmation.outcome)}
                </p>
                {transaction.deliveryConfirmation.confirmedAt ? (
                  <p className="tabular-nums mt-2 text-[11px] text-[#525E58]">
                    Logged {formatDateTime(transaction.deliveryConfirmation.confirmedAt)} by{" "}
                    {transaction.deliveryConfirmation.confirmedByName}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-[#525E58]">
                    Post-arrival delivery outcome still pending.
                  </p>
                )}
              </div>
            </div>

            {/* Timestamped Event Log */}
            <div className="border-t border-[#F0EDE4] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
                Recorded Timestamps
              </p>
              <ul className="mt-2.5 space-y-2 text-xs">
                {transaction.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-col justify-between gap-1 border-b border-[#F0EDE4] pb-2 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-semibold text-[#121815]">{ev.title}</span>
                      <span className="text-[#525E58]"> — {ev.detail}</span>
                    </div>
                    <span className="tabular-nums font-mono text-[11px] text-[#525E58] shrink-0">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Verification QR + Honest Prototype Disclaimer */}
            <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <PrototypeQRMatrix seed={transaction.reference} />
                <div>
                  <p className="font-mono text-xs font-semibold text-[#0E3B2C]">
                    Prototype Reference QR · {transaction.reference}
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-[#525E58]">
                    Notice: This document reflects locally recorded prototype entries in the
                    EriTrail hackathon demo. Simulated acknowledgements, seller payment
                    confirmations, and reference QR codes are not independently authenticated by a
                    bank, payment switch, or external verification authority.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
