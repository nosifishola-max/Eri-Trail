import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Info,
  PackageCheck,
  Printer,
} from "lucide-react";
import { PurchaseAckStatus, TransactionRecord } from "../types/transaction";
import {
  formatDateTime,
  formatNaira,
  paymentStatusLabel,
  purchaseAckLabel,
} from "../utils/formatters";
import { EriTrailWordmark } from "./BrandMark";

interface BuyerAcknowledgementPageProps {
  transaction: TransactionRecord;
  onSubmitAcknowledgement: (
    txId: string,
    status: Exclude<PurchaseAckStatus, "pending">,
    buyerName: string,
    buyerNote: string
  ) => void;
  onBackToSeller: () => void;
  onOpenDeliveryPage: () => void;
  onOpenReceipt: () => void;
}

export function BuyerAcknowledgementPage({
  transaction,
  onSubmitAcknowledgement,
  onBackToSeller,
  onOpenDeliveryPage,
  onOpenReceipt,
}: BuyerAcknowledgementPageProps) {
  const [signerName, setSignerName] = useState(transaction.buyer.name);
  const [buyerNote, setBuyerNote] = useState(
    transaction.purchaseAcknowledgement.buyerNote || ""
  );
  const [mode, setMode] = useState<"acknowledge" | "flag">("acknowledge");
  const [error, setError] = useState<string | null>(null);

  const alreadySubmitted = transaction.purchaseAcknowledgement.status !== "pending";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim()) {
      setError("Please enter your full name to record your purchase acknowledgement.");
      return;
    }
    if (mode === "flag" && !buyerNote.trim()) {
      setError("Please describe what needs correction in the order details.");
      return;
    }
    setError(null);
    onSubmitAcknowledgement(
      transaction.id,
      mode === "acknowledge" ? "acknowledged" : "discrepancy_flagged",
      signerName.trim(),
      buyerNote.trim()
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] pb-14 text-[#121815]">
      {/* Mobile-First Buyer Header */}
      <header className="border-b border-[#E3E0D6] bg-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <EriTrailWordmark onClick={onBackToSeller} />
          <button
            type="button"
            onClick={onBackToSeller}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#525E58] hover:text-[#0E3B2C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Seller View
          </button>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-2xl space-y-5 px-4">
        {/* Step Purpose Banner */}
        <div className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9E6F1D]">
                Step 1 of 2 · Pre-Delivery Buyer Review
              </p>
              <h1 className="mt-1 font-display text-xl font-bold text-[#0E3B2C] sm:text-2xl">
                Purchase Acknowledgement
              </h1>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0E3B2C]">
              {transaction.reference}
            </span>
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-3 text-xs leading-relaxed text-[#525E58]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0E3B2C]" />
            <p>
              Confirming here means you agree with the listed items, Naira total, and delivery
              destination <strong>before dispatch</strong>. This is{" "}
              <strong>not</strong> a delivery confirmation—when your package arrives, you will
              confirm physical delivery separately.
            </p>
          </div>
        </div>

        {/* Transaction Summary Card */}
        <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EDE4] pb-4">
            <div>
              <p className="text-xs text-[#525E58]">Seller</p>
              <p className="text-sm font-bold text-[#0E3B2C]">
                {transaction.seller.businessName}
              </p>
              <p className="text-xs text-[#525E58]">
                {transaction.seller.handle} · {transaction.seller.location}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#525E58]">Payment Record</p>
              <p className="text-xs font-semibold text-[#0E3B2C]">
                {paymentStatusLabel(transaction.payment.status)}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525E58]">
              Order Summary
            </p>
            <ul className="divide-y divide-[#F0EDE4] rounded-lg border border-[#E3E0D6] bg-[#FAF9F5]">
              {transaction.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#121815]">{item.description}</p>
                    <p className="tabular-nums text-xs text-[#525E58]">
                      Qty: {item.quantity ?? "—"} × {formatNaira(item.unitPrice)}
                    </p>
                  </div>
                  <span className="tabular-nums font-semibold text-[#0E3B2C]">
                    {formatNaira(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between rounded-lg bg-[#F3F7F5] px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0E3B2C]">
                Total Transaction Value
              </span>
              <span className="tabular-nums font-display text-lg font-bold text-[#0E3B2C]">
                {formatNaira(transaction.totalAmount)}
              </span>
            </div>

            <div className="rounded-lg border border-[#E3E0D6] bg-white p-3.5 text-xs">
              <p className="font-semibold text-[#525E58]">Agreed Delivery Destination</p>
              <p className="mt-1 text-sm font-medium text-[#121815]">
                {transaction.buyer.deliveryDestination}
              </p>
            </div>
          </div>
        </section>

        {/* Acknowledgement Outcome or Form */}
        {alreadySubmitted ? (
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              {transaction.purchaseAcknowledgement.status === "acknowledged" ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0E3B2C]" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" />
              )}
              <div>
                <h2 className="font-display text-lg font-bold text-[#0E3B2C]">
                  {purchaseAckLabel(transaction.purchaseAcknowledgement.status)}
                </h2>
                <p className="tabular-nums mt-1 text-xs text-[#525E58]">
                  Recorded by {transaction.purchaseAcknowledgement.confirmedByName} on{" "}
                  {formatDateTime(transaction.purchaseAcknowledgement.acknowledgedAt)}
                </p>
                {transaction.purchaseAcknowledgement.buyerNote && (
                  <p className="mt-2 rounded-lg bg-[#FAF9F5] p-3 text-sm text-[#121815]">
                    &ldquo;{transaction.purchaseAcknowledgement.buyerNote}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3 border-t border-[#F0EDE4] pt-4">
              <button
                type="button"
                onClick={onOpenDeliveryPage}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#154E3B]"
              >
                <PackageCheck className="h-4 w-4 text-[#CCA049]" />
                Go to Separate Delivery Confirmation Page
              </button>
              <button
                type="button"
                onClick={onOpenReceipt}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D4D0C5] bg-white px-4 py-2.5 text-xs font-semibold text-[#0E3B2C] hover:bg-[#FAF9F5]"
              >
                <Printer className="h-4 w-4" />
                View Digital Receipt
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6"
          >
            <h2 className="font-display text-base font-bold text-[#0E3B2C]">
              Your Pre-Delivery Confirmation
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode("acknowledge")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-colors ${
                  mode === "acknowledge"
                    ? "border-[#0E3B2C] bg-[#E7F0EC] text-[#0E3B2C]"
                    : "border-[#D4D0C5] bg-white text-[#525E58]"
                }`}
              >
                <FileCheck2 className="h-4 w-4" />
                Details Are Correct
              </button>

              <button
                type="button"
                onClick={() => setMode("flag")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border p-3 text-xs font-semibold transition-colors ${
                  mode === "flag"
                    ? "border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]"
                    : "border-[#D4D0C5] bg-white text-[#525E58]"
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
                Flag Discrepancy
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121815]">
                Your Full Name *
              </label>
              <input
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Confirm your name"
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121815]">
                {mode === "acknowledge"
                  ? "Optional Note for Seller"
                  : "Describe What Needs Correction *"}
              </label>
              <textarea
                rows={3}
                value={buyerNote}
                onChange={(e) => setBuyerNote(e.target.value)}
                placeholder={
                  mode === "acknowledge"
                    ? "e.g. Confirmed. Please package securely."
                    : "e.g. Quantity should be 2 instead of 1, or delivery street changed."
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white p-3 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#991B1B]">{error}</p>
            )}

            <button
              type="submit"
              className={`w-full cursor-pointer rounded-lg px-4 py-3 text-sm font-semibold text-white transition-colors ${
                mode === "acknowledge"
                  ? "bg-[#0E3B2C] hover:bg-[#154E3B]"
                  : "bg-[#991B1B] hover:bg-[#7F1D1D]"
              }`}
            >
              {mode === "acknowledge"
                ? "Acknowledge Purchase Details (Pre-Delivery)"
                : "Submit Discrepancy Flag"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
