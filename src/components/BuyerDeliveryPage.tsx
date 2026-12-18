import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  Printer,
  ShieldAlert,
} from "lucide-react";
import { DeliveryOutcome, TransactionRecord } from "../types/transaction";
import {
  deliveryOutcomeLabel,
  formatDateTime,
  formatNaira,
  purchaseAckLabel,
} from "../utils/formatters";
import { EriTrailWordmark } from "./BrandMark";

interface BuyerDeliveryPageProps {
  transaction: TransactionRecord;
  onSubmitDelivery: (
    txId: string,
    outcome: Exclude<DeliveryOutcome, "pending">,
    buyerName: string,
    buyerNote: string
  ) => void;
  onBackToSeller: () => void;
  onOpenReceipt: () => void;
}

const DELIVERY_OPTIONS: {
  id: Exclude<DeliveryOutcome, "pending">;
  label: string;
  description: string;
  tone: "positive" | "warning" | "danger";
}[] = [
  {
    id: "received_correct",
    label: "Received and correct",
    description: "All ordered items arrived in good condition and match the transaction record.",
    tone: "positive",
  },
  {
    id: "received_damaged",
    label: "Received but damaged",
    description: "Package arrived, but one or more items are physically damaged or defective.",
    tone: "warning",
  },
  {
    id: "incorrect_item",
    label: "Incorrect item",
    description: "Received a wrong model, size, color, or completely different product.",
    tone: "danger",
  },
  {
    id: "partial_delivery",
    label: "Partial delivery",
    description: "Only part of the ordered quantity or items arrived.",
    tone: "warning",
  },
  {
    id: "not_received",
    label: "Not received",
    description: "Order has not arrived at the agreed delivery destination.",
    tone: "danger",
  },
];

export function BuyerDeliveryPage({
  transaction,
  onSubmitDelivery,
  onBackToSeller,
  onOpenReceipt,
}: BuyerDeliveryPageProps) {
  const [selectedOutcome, setSelectedOutcome] =
    useState<Exclude<DeliveryOutcome, "pending">>("received_correct");
  const [buyerName, setBuyerName] = useState(transaction.buyer.name);
  const [buyerNote, setBuyerNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const alreadyConfirmed = transaction.deliveryConfirmation.outcome !== "pending";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim()) {
      setError("Please enter your name to sign this delivery confirmation.");
      return;
    }
    if (selectedOutcome !== "received_correct" && !buyerNote.trim()) {
      setError("Please add a brief description of the issue for the transaction record.");
      return;
    }
    setError(null);
    onSubmitDelivery(
      transaction.id,
      selectedOutcome,
      buyerName.trim(),
      buyerNote.trim()
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] pb-14 text-[#121815]">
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
        <div className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9E6F1D]">
                Step 2 of 2 · Post-Arrival Verification
              </p>
              <h1 className="mt-1 font-display text-xl font-bold text-[#0E3B2C] sm:text-2xl">
                Delivery Confirmation
              </h1>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0E3B2C]">
              {transaction.reference}
            </span>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#525E58]">
            This page is strictly for confirming whether the physical goods arrived as expected.
            Prior purchase acknowledgement ({purchaseAckLabel(transaction.purchaseAcknowledgement.status)})
            does not serve as proof of delivery.
          </p>
        </div>

        {/* Order Context */}
        <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EDE4] pb-3">
            <div>
              <p className="text-xs text-[#525E58]">From Seller</p>
              <p className="text-sm font-bold text-[#0E3B2C]">
                {transaction.seller.businessName}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#525E58]">Total Value</p>
              <p className="tabular-nums text-sm font-bold text-[#0E3B2C]">
                {formatNaira(transaction.totalAmount)}
              </p>
            </div>
          </div>

          <ul className="mt-3 space-y-1.5 text-sm">
            {transaction.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="text-[#121815]">
                  {item.quantity ?? 1}× {item.description}
                </span>
                <span className="tabular-nums font-medium text-[#525E58]">
                  {formatNaira(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-3 border-t border-[#F0EDE4] pt-3 text-xs text-[#525E58]">
            Destination:{" "}
            <span className="font-medium text-[#121815]">
              {transaction.buyer.deliveryDestination}
            </span>
          </p>
        </section>

        {alreadyConfirmed ? (
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              {transaction.deliveryConfirmation.outcome === "received_correct" ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0E3B2C]" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" />
              )}
              <div>
                <h2 className="font-display text-lg font-bold text-[#0E3B2C]">
                  {deliveryOutcomeLabel(transaction.deliveryConfirmation.outcome)}
                </h2>
                <p className="tabular-nums mt-1 text-xs text-[#525E58]">
                  Confirmed by {transaction.deliveryConfirmation.confirmedByName} on{" "}
                  {formatDateTime(transaction.deliveryConfirmation.confirmedAt)}
                </p>
                {transaction.deliveryConfirmation.buyerNote && (
                  <p className="mt-2 rounded-lg bg-[#FAF9F5] p-3 text-sm text-[#121815]">
                    &ldquo;{transaction.deliveryConfirmation.buyerNote}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3 border-t border-[#F0EDE4] pt-4">
              <button
                type="button"
                onClick={onOpenReceipt}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#154E3B]"
              >
                <Printer className="h-4 w-4 text-[#CCA049]" />
                View Complete Digital Receipt
              </button>
              <button
                type="button"
                onClick={onBackToSeller}
                className="cursor-pointer rounded-lg border border-[#D4D0C5] bg-white px-4 py-2.5 text-xs font-semibold text-[#0E3B2C] hover:bg-[#FAF9F5]"
              >
                Back to Transaction Record
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-[#0E3B2C]" />
              <h2 className="font-display text-base font-bold text-[#0E3B2C]">
                Select Delivery Outcome
              </h2>
            </div>

            <div className="space-y-2.5">
              {DELIVERY_OPTIONS.map((opt) => {
                const selected = selectedOutcome === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                      selected
                        ? opt.tone === "positive"
                          ? "border-[#0E3B2C] bg-[#F3F7F5]"
                          : "border-[#9E6F1D] bg-[#FCF8F0]"
                        : "border-[#E3E0D6] bg-white hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery-outcome"
                      checked={selected}
                      onChange={() => setSelectedOutcome(opt.id)}
                      className="mt-1 accent-[#0E3B2C]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#121815]">{opt.label}</p>
                      <p className="mt-0.5 text-xs text-[#525E58]">{opt.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121815]">
                Recipient / Buyer Name *
              </label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Enter name of person confirming delivery"
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121815]">
                Delivery Condition / Inspection Note{" "}
                {selectedOutcome !== "received_correct" ? "*" : "(optional)"}
              </label>
              <textarea
                rows={3}
                value={buyerNote}
                onChange={(e) => setBuyerNote(e.target.value)}
                placeholder={
                  selectedOutcome === "received_correct"
                    ? "e.g. Package intact, items tested and working."
                    : "Describe missing items, damage, or non-delivery details."
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white p-3 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#991B1B]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full cursor-pointer rounded-lg bg-[#0E3B2C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154E3B]"
            >
              Record Delivery Confirmation
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
