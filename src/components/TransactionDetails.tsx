import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  PackageCheck,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { TransactionRecord } from "../types/transaction";
import {
  deliveryOutcomeLabel,
  formatDateTime,
  formatNaira,
  paymentStatusLabel,
  purchaseAckLabel,
} from "../utils/formatters";

interface TransactionDetailsProps {
  transaction: TransactionRecord;
  onConfirmPayment: (txId: string, referenceNote: string) => void;
  onOpenBuyerAck: (txId: string) => void;
  onOpenBuyerDelivery: (txId: string) => void;
  onOpenReceipt: (txId: string) => void;
  onBack: () => void;
}

export function TransactionDetails({
  transaction,
  onConfirmPayment,
  onOpenBuyerAck,
  onOpenBuyerDelivery,
  onOpenReceipt,
  onBack,
}: TransactionDetailsProps) {
  const [paymentNote, setPaymentNote] = useState(
    transaction.payment.referenceNote || ""
  );
  const [copiedLink, setCopiedLink] = useState<"ack" | "delivery" | null>(null);

  const ackUrl = `${window.location.origin}/#/ack/${transaction.id}`;
  const deliveryUrl = `${window.location.origin}/#/delivery/${transaction.id}`;

  const handleCopy = async (kind: "ack" | "delivery", url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(kind);
      window.setTimeout(() => setCopiedLink(null), 1800);
    } catch {
      setCopiedLink(kind);
      window.setTimeout(() => setCopiedLink(null), 1800);
    }
  };

  const handleConfirmPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmPayment(
      transaction.id,
      paymentNote.trim() || `Confirmed received in ${transaction.seller.businessName} bank account`
    );
  };

  const hasDeliveryIssue = [
    "received_damaged",
    "incorrect_item",
    "partial_delivery",
    "not_received",
  ].includes(transaction.deliveryConfirmation.outcome);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E0D6] pb-5 sm:flex-row sm:items-end">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#525E58] hover:text-[#0E3B2C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Transactions
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-[#0E3B2C] sm:text-3xl">
              {transaction.reference}
            </h1>
            <span className="text-xs font-medium text-[#525E58]">
              {transaction.channel} · Created {formatDateTime(transaction.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenReceipt(transaction.id)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#154E3B]"
          >
            <Printer className="h-4 w-4 text-[#CCA049]" />
            View Digital Receipt
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Columns: Core Structured Record */}
        <div className="space-y-6 lg:col-span-8">
          {/* Seller & Buyer Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9E6F1D]">
                Seller Information
              </p>
              <h2 className="mt-1.5 font-display text-base font-bold text-[#0E3B2C]">
                {transaction.seller.businessName}
              </h2>
              <p className="text-xs text-[#525E58]">
                {transaction.seller.ownerName} · {transaction.seller.handle}
              </p>
              <p className="mt-2 text-xs text-[#525E58]">{transaction.seller.location}</p>
              <p className="mt-1 font-mono text-[11px] text-[#525E58]">
                Merchant ID: {transaction.seller.merchantId}
              </p>
            </section>

            <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9E6F1D]">
                Buyer Details
              </p>
              <h2 className="mt-1.5 font-display text-base font-bold text-[#121815]">
                {transaction.buyer.name}
              </h2>
              <p className="text-xs text-[#525E58]">Contact: {transaction.buyer.contact}</p>
              <p className="mt-2 text-xs font-medium text-[#121815]">
                Destination: {transaction.buyer.deliveryDestination}
              </p>
            </section>
          </div>

          {/* Order Items & Amounts */}
          <section className="overflow-hidden rounded-xl border border-[#E3E0D6] bg-white">
            <div className="border-b border-[#F0EDE4] px-5 py-4">
              <h2 className="font-display text-base font-bold text-[#0E3B2C]">
                Order Items &amp; Agreed Amounts
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3E0D6] bg-[#FAF9F5] text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                    <th className="px-5 py-3">Item Description</th>
                    <th className="px-5 py-3 text-right">Qty</th>
                    <th className="px-5 py-3 text-right">Unit Price</th>
                    <th className="px-5 py-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {transaction.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3.5 font-medium text-[#121815]">
                        {item.description}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right text-[#525E58]">
                        {item.quantity ?? "—"}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right text-[#525E58]">
                        {formatNaira(item.unitPrice)}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-[#121815]">
                        {formatNaira(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#E3E0D6] bg-[#FAF9F5]">
                    <td colSpan={3} className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                      Total Agreed Amount
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right font-display text-lg font-bold text-[#0E3B2C]">
                      {formatNaira(transaction.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Source Conversation Excerpt */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#525E58]">
              Original {transaction.channel} Conversation Excerpt
            </p>
            <blockquote className="mt-2.5 rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-3.5 text-sm italic leading-relaxed text-[#121815]">
              &ldquo;{transaction.sourceExcerpt}&rdquo;
            </blockquote>
          </section>

          {/* Chronological Transaction Events */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-[#0E3B2C]">
              Chronological Transaction Events
            </h2>
            <p className="mt-0.5 text-xs text-[#525E58]">
              Ordered audit trail of documentation, payment checks, purchase acknowledgement, and
              delivery outcome.
            </p>

            <ol className="mt-5 space-y-5 border-l border-[#E3E0D6] pl-5">
              {transaction.events.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white ${
                      event.category === "delivery"
                        ? "bg-[#0E3B2C]"
                        : event.category === "acknowledgement"
                        ? "bg-[#B8862D]"
                        : event.category === "payment"
                        ? "bg-[#1D644D]"
                        : "bg-[#525E58]"
                    }`}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[#121815]">{event.title}</p>
                    <span className="tabular-nums font-mono text-[11px] text-[#525E58]">
                      {formatDateTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#525E58]">
                    {event.detail}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#9E6F1D]">
                    Actor: {event.actor}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right 4 Columns: Payment Confirmation, Seller Approval & Buyer Evidence Links */}
        <div className="space-y-5 lg:col-span-4">
          {/* Seller Approval */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0E3B2C]">
              <ShieldCheck className="h-4 w-4 text-[#0E3B2C]" />
              Seller Approval
            </div>
            <p className="mt-2 text-sm font-semibold text-[#121815]">
              Approved by {transaction.sellerApproval.approvedBy}
            </p>
            <p className="tabular-nums mt-0.5 text-xs text-[#525E58]">
              {formatDateTime(transaction.sellerApproval.approvedAt)}
            </p>
          </section>

          {/* Payment Status & Seller Confirmation */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                Payment Record
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  transaction.payment.status === "confirmed_by_seller"
                    ? "text-[#0E3B2C]"
                    : "text-[#9E6F1D]"
                }`}
              >
                {transaction.payment.status === "confirmed_by_seller" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {paymentStatusLabel(transaction.payment.status)}
              </span>
            </div>

            <div className="mt-3 rounded-lg bg-[#FAF9F5] p-3 text-xs text-[#525E58]">
              <span className="font-semibold text-[#121815]">Buyer statement: </span>
              {transaction.payment.buyerStatement}
            </div>

            {transaction.payment.status === "confirmed_by_seller" ? (
              <div className="mt-3 space-y-1 text-xs text-[#525E58]">
                <p className="font-medium text-[#0E3B2C]">
                  Confirmed by {transaction.payment.confirmedBy}
                </p>
                <p className="tabular-nums">{formatDateTime(transaction.payment.confirmedAt)}</p>
                {transaction.payment.referenceNote && (
                  <p className="text-[#121815]">Note: {transaction.payment.referenceNote}</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleConfirmPaymentSubmit} className="mt-4 space-y-2.5">
                <label className="block text-xs font-semibold text-[#121815]">
                  Bank Match / Transfer Reference Note
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="e.g. GTBank inflow ₦54,000 verified"
                  className="w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-1.5 text-xs focus:border-[#0E3B2C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-lg bg-[#0E3B2C] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#154E3B]"
                >
                  Confirm Payment Received
                </button>
              </form>
            )}
          </section>

          {/* 1. Buyer Purchase Acknowledgement (Pre-Delivery) */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                <FileCheck2 className="h-4 w-4 text-[#B8862D]" />
                Purchase Ack
              </div>
              <span
                className={`text-xs font-semibold ${
                  transaction.purchaseAcknowledgement.status === "acknowledged"
                    ? "text-[#0E3B2C]"
                    : transaction.purchaseAcknowledgement.status === "discrepancy_flagged"
                    ? "text-[#991B1B]"
                    : "text-[#9E6F1D]"
                }`}
              >
                {purchaseAckLabel(transaction.purchaseAcknowledgement.status)}
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#525E58]">
              Pre-delivery buyer confirmation of items, total, and destination. Separate from delivery
              proof.
            </p>

            {transaction.purchaseAcknowledgement.status !== "pending" && (
              <div className="mt-3 rounded-lg bg-[#FAF9F5] p-3 text-xs">
                <p className="font-semibold text-[#121815]">
                  By {transaction.purchaseAcknowledgement.confirmedByName}
                </p>
                <p className="tabular-nums text-[#525E58]">
                  {formatDateTime(transaction.purchaseAcknowledgement.acknowledgedAt)}
                </p>
                {transaction.purchaseAcknowledgement.buyerNote && (
                  <p className="mt-1 text-[#121815]">
                    &ldquo;{transaction.purchaseAcknowledgement.buyerNote}&rdquo;
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onOpenBuyerAck(transaction.id)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#0E3B2C] bg-[#F3F7F5] px-3 py-2 text-xs font-semibold text-[#0E3B2C] transition-colors hover:bg-[#E7F0EC]"
              >
                Open Buyer Acknowledgement Page
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleCopy("ack", ackUrl)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E3E0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#525E58] hover:bg-[#FAF9F5]"
              >
                {copiedLink === "ack" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0E3B2C]" />
                    Share Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Shareable Ack Link
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 2. Buyer Delivery Confirmation (Post-Arrival) */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                <PackageCheck className="h-4 w-4 text-[#0E3B2C]" />
                Delivery Confirmation
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  transaction.deliveryConfirmation.outcome === "received_correct"
                    ? "text-[#0E3B2C]"
                    : hasDeliveryIssue
                    ? "text-[#991B1B]"
                    : "text-[#525E58]"
                }`}
              >
                {hasDeliveryIssue && <AlertTriangle className="h-3.5 w-3.5" />}
                {deliveryOutcomeLabel(transaction.deliveryConfirmation.outcome)}
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#525E58]">
              Independent post-arrival confirmation by the buyer recording the actual condition of
              received goods.
            </p>

            {transaction.deliveryConfirmation.outcome !== "pending" && (
              <div className="mt-3 rounded-lg bg-[#FAF9F5] p-3 text-xs">
                <p className="font-semibold text-[#121815]">
                  By {transaction.deliveryConfirmation.confirmedByName}
                </p>
                <p className="tabular-nums text-[#525E58]">
                  {formatDateTime(transaction.deliveryConfirmation.confirmedAt)}
                </p>
                {transaction.deliveryConfirmation.buyerNote && (
                  <p className="mt-1 text-[#121815]">
                    &ldquo;{transaction.deliveryConfirmation.buyerNote}&rdquo;
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onOpenBuyerDelivery(transaction.id)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#0E3B2C] bg-[#F3F7F5] px-3 py-2 text-xs font-semibold text-[#0E3B2C] transition-colors hover:bg-[#E7F0EC]"
              >
                Open Delivery Confirmation Page
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleCopy("delivery", deliveryUrl)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E3E0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#525E58] hover:bg-[#FAF9F5]"
              >
                {copiedLink === "delivery" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0E3B2C]" />
                    Delivery Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Shareable Delivery Link
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
