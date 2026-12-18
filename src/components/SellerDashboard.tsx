import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  PackageCheck,
  Plus,
  Search,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { TransactionRecord } from "../types/transaction";
import {
  deliveryOutcomeLabel,
  formatNaira,
  formatShortDate,
  paymentStatusLabel,
  purchaseAckLabel,
} from "../utils/formatters";

interface SellerDashboardProps {
  transactions: TransactionRecord[];
  mode: "overview" | "ledger";
  onCreateNew: () => void;
  onSelectTransaction: (txId: string) => void;
  onOpenBuyerAck: (txId: string) => void;
  onOpenBuyerDelivery: (txId: string) => void;
  onOpenReceipt: (txId: string) => void;
}

type FilterTab = "all" | "pending_ack" | "pending_delivery" | "completed" | "issues";

export function SellerDashboard({
  transactions,
  mode,
  onCreateNew,
  onSelectTransaction,
  onOpenBuyerAck,
  onOpenBuyerDelivery,
  onOpenReceipt,
}: SellerDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");

  const stats = useMemo(() => {
    const totalVolume = transactions.reduce((sum, tx) => sum + tx.totalAmount, 0);
    const pendingAck = transactions.filter(
      (tx) => tx.purchaseAcknowledgement.status === "pending"
    );
    const pendingDelivery = transactions.filter(
      (tx) => tx.deliveryConfirmation.outcome === "pending"
    );
    const confirmedCompleted = transactions.filter(
      (tx) => tx.deliveryConfirmation.outcome === "received_correct"
    );
    return {
      totalCount: transactions.length,
      totalVolume,
      pendingAck,
      pendingDelivery,
      confirmedCount: confirmedCompleted.length,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterTab === "pending_ack" && tx.purchaseAcknowledgement.status !== "pending") {
        return false;
      }
      if (filterTab === "pending_delivery" && tx.deliveryConfirmation.outcome !== "pending") {
        return false;
      }
      if (filterTab === "completed" && tx.deliveryConfirmation.outcome !== "received_correct") {
        return false;
      }
      if (
        filterTab === "issues" &&
        tx.purchaseAcknowledgement.status !== "discrepancy_flagged" &&
        !["received_damaged", "incorrect_item", "partial_delivery", "not_received"].includes(
          tx.deliveryConfirmation.outcome
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.reference.toLowerCase().includes(q) ||
        tx.buyer.name.toLowerCase().includes(q) ||
        tx.buyer.deliveryDestination.toLowerCase().includes(q) ||
        tx.items.some((item) => item.description.toLowerCase().includes(q))
      );
    });
  }, [transactions, searchQuery, filterTab]);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E0D6] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9E6F1D]">
            {mode === "overview" ? "Seller Evidence Workspace · Demo" : "Transaction Ledger · Demo"}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0E3B2C] sm:text-3xl">
            {mode === "overview" ? "Transaction Overview" : "All Recorded Transactions"}
          </h1>
          <p className="mt-1 text-sm text-[#525E58]">
            Track structured social-commerce records, buyer purchase acknowledgements, and final
            delivery confirmations.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#154E3B] shrink-0"
        >
          <Plus className="h-4 w-4" />
          Create New Transaction
        </button>
      </div>

      {/* KPI Metrics (Overview Mode) */}
      {mode === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <p className="text-xs font-medium text-[#525E58]">Recorded Transactions</p>
            <p className="tabular-nums mt-2 font-display text-2xl font-bold text-[#0E3B2C]">
              {stats.totalCount}
            </p>
            <p className="tabular-nums mt-1 text-xs text-[#525E58]">
              Documented value: {formatNaira(stats.totalVolume)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <p className="text-xs font-medium text-[#525E58]">Pending Purchase Acks</p>
            <p className="tabular-nums mt-2 font-display text-2xl font-bold text-[#9E6F1D]">
              {stats.pendingAck.length}
            </p>
            <p className="mt-1 text-xs text-[#525E58]">Awaiting pre-delivery buyer review</p>
          </div>

          <div className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <p className="text-xs font-medium text-[#525E58]">Pending Delivery Proofs</p>
            <p className="tabular-nums mt-2 font-display text-2xl font-bold text-[#0E3B2C]">
              {stats.pendingDelivery.length}
            </p>
            <p className="mt-1 text-xs text-[#525E58]">Awaiting arrival outcome from buyer</p>
          </div>

          <div className="rounded-xl border border-[#E3E0D6] bg-white p-5">
            <p className="text-xs font-medium text-[#525E58]">Verified Delivered</p>
            <p className="tabular-nums mt-2 font-display text-2xl font-bold text-[#0E3B2C]">
              {stats.confirmedCount}
            </p>
            <p className="mt-1 text-xs text-[#525E58]">Closed with full buyer proof</p>
          </div>
        </div>
      )}

      {/* Action Queues (Overview Mode) */}
      {mode === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pending Purchase Acknowledgements */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#F0EDE4] pb-4">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="h-4 w-4 text-[#9E6F1D]" />
                <h2 className="font-display text-base font-bold text-[#0E3B2C]">
                  Pending Purchase Acknowledgements
                </h2>
              </div>
              <span className="tabular-nums font-mono text-xs font-semibold text-[#9E6F1D]">
                {stats.pendingAck.length} open
              </span>
            </div>

            {stats.pendingAck.length === 0 ? (
              <p className="py-6 text-sm text-[#525E58]">
                Every recorded order has been reviewed by the buyer prior to delivery.
              </p>
            ) : (
              <ul className="divide-y divide-[#F0EDE4]">
                {stats.pendingAck.map((tx) => (
                  <li key={tx.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#0E3B2C]">
                          {tx.reference}
                        </span>
                        <span className="text-xs text-[#525E58]">· {tx.channel}</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[#121815]">
                        {tx.buyer.name} — {formatNaira(tx.totalAmount)}
                      </p>
                      <p className="truncate text-xs text-[#525E58]">
                        {tx.items.map((i) => `${i.quantity ?? "?"}x ${i.description}`).join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenBuyerAck(tx.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4D0C5] bg-[#FAF9F5] px-3 py-1.5 text-xs font-semibold text-[#0E3B2C] transition-colors hover:bg-[#E7F0EC]"
                      >
                        Open Buyer Ack
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTransaction(tx.id)}
                        className="cursor-pointer px-2 py-1.5 text-xs font-medium text-[#525E58] hover:text-[#0E3B2C]"
                      >
                        Details
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Pending Delivery Confirmations */}
          <section className="rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#F0EDE4] pb-4">
              <div className="flex items-center gap-2.5">
                <PackageCheck className="h-4 w-4 text-[#0E3B2C]" />
                <h2 className="font-display text-base font-bold text-[#0E3B2C]">
                  Pending Delivery Confirmations
                </h2>
              </div>
              <span className="tabular-nums font-mono text-xs font-semibold text-[#0E3B2C]">
                {stats.pendingDelivery.length} open
              </span>
            </div>

            {stats.pendingDelivery.length === 0 ? (
              <p className="py-6 text-sm text-[#525E58]">
                All recorded transactions have logged delivery outcomes.
              </p>
            ) : (
              <ul className="divide-y divide-[#F0EDE4]">
                {stats.pendingDelivery.map((tx) => (
                  <li key={tx.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#0E3B2C]">
                          {tx.reference}
                        </span>
                        <span className="text-xs text-[#525E58]">
                          ·{" "}
                          {tx.purchaseAcknowledgement.status === "acknowledged"
                            ? "Purchase acked"
                            : "Pre-ack pending"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[#121815]">
                        {tx.buyer.name} — {tx.buyer.deliveryDestination}
                      </p>
                      <p className="truncate text-xs text-[#525E58]">
                        {paymentStatusLabel(tx.payment.status)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenBuyerDelivery(tx.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4D0C5] bg-[#FAF9F5] px-3 py-1.5 text-xs font-semibold text-[#0E3B2C] transition-colors hover:bg-[#E7F0EC]"
                      >
                        Confirm Delivery
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTransaction(tx.id)}
                        className="cursor-pointer px-2 py-1.5 text-xs font-medium text-[#525E58] hover:text-[#0E3B2C]"
                      >
                        Details
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Searchable Transaction Table */}
      <section className="rounded-xl border border-[#E3E0D6] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E3E0D6] p-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All Records" },
                { id: "pending_ack", label: "Pending Ack" },
                { id: "pending_delivery", label: "Pending Delivery" },
                { id: "completed", label: "Completed" },
                { id: "issues", label: "Flagged / Issues" },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterTab === tab.id
                    ? "bg-[#0E3B2C] font-semibold text-white"
                    : "text-[#525E58] hover:bg-[#F3F1EA] hover:text-[#121815]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525E58]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ref, buyer, item..."
              className="w-full rounded-lg border border-[#D4D0C5] bg-[#FAF9F5] py-1.5 pl-9 pr-3 text-sm text-[#121815] placeholder:text-[#525E58]/70 focus:border-[#0E3B2C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E3E0D6] bg-[#FAF9F5] text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Buyer &amp; Destination</th>
                <th className="px-5 py-3">Order Summary</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Purchase Ack</th>
                <th className="px-5 py-3">Delivery</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE4]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-[#525E58]">
                    No transactions match this filter. Try clearing your search or{" "}
                    <button
                      type="button"
                      onClick={onCreateNew}
                      className="cursor-pointer font-semibold text-[#0E3B2C] underline"
                    >
                      process a new order with AI
                    </button>
                    .
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const hasDeliveryIssue = [
                    "received_damaged",
                    "incorrect_item",
                    "partial_delivery",
                    "not_received",
                  ].includes(tx.deliveryConfirmation.outcome);

                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[#FAF9F5]"
                    >
                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectTransaction(tx.id)}
                          className="cursor-pointer font-mono text-xs font-semibold text-[#0E3B2C] hover:underline"
                        >
                          {tx.reference}
                        </button>
                        <p className="mt-0.5 text-xs text-[#525E58]">
                          {tx.channel} · {formatShortDate(tx.createdAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <p className="font-semibold text-[#121815]">{tx.buyer.name}</p>
                        <p className="text-xs text-[#525E58]">{tx.buyer.deliveryDestination}</p>
                      </td>

                      <td className="px-5 py-4 align-top max-w-xs">
                        <p className="truncate text-sm text-[#121815]">
                          {tx.items[0]?.description || "Unspecified item"}
                        </p>
                        {tx.items.length > 1 && (
                          <p className="text-xs text-[#525E58]">
                            +{tx.items.length - 1} more item{tx.items.length > 2 ? "s" : ""}
                          </p>
                        )}
                      </td>

                      <td className="tabular-nums px-5 py-4 align-top font-semibold text-[#121815] whitespace-nowrap">
                        {formatNaira(tx.totalAmount)}
                      </td>

                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            tx.payment.status === "confirmed_by_seller"
                              ? "text-[#0E3B2C]"
                              : "text-[#9E6F1D]"
                          }`}
                        >
                          {tx.payment.status === "confirmed_by_seller" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {paymentStatusLabel(tx.payment.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            tx.purchaseAcknowledgement.status === "acknowledged"
                              ? "text-[#0E3B2C]"
                              : tx.purchaseAcknowledgement.status === "discrepancy_flagged"
                              ? "text-[#991B1B]"
                              : "text-[#525E58]"
                          }`}
                        >
                          {tx.purchaseAcknowledgement.status === "acknowledged" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : tx.purchaseAcknowledgement.status === "discrepancy_flagged" ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {purchaseAckLabel(tx.purchaseAcknowledgement.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            tx.deliveryConfirmation.outcome === "received_correct"
                              ? "text-[#0E3B2C]"
                              : hasDeliveryIssue
                              ? "text-[#991B1B]"
                              : "text-[#525E58]"
                          }`}
                        >
                          {tx.deliveryConfirmation.outcome === "received_correct" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : hasDeliveryIssue ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {deliveryOutcomeLabel(tx.deliveryConfirmation.outcome)}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => onSelectTransaction(tx.id)}
                            className="cursor-pointer rounded-md border border-[#D4D0C5] bg-white px-2.5 py-1 text-[#0E3B2C] hover:bg-[#E7F0EC]"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(tx.id)}
                            className="cursor-pointer px-1.5 py-1 text-[#525E58] hover:text-[#0E3B2C]"
                          >
                            Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom AI Callout */}
      {mode === "overview" && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E0D6] bg-[#F3F7F5] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0E3B2C] text-white">
              <Sparkles className="h-4 w-4 text-[#CCA049]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#0E3B2C]">
                Have a new WhatsApp or Instagram DM order?
              </p>
              <p className="text-xs text-[#525E58]">
                Paste the conversation into the AI Order Assistant to extract structured fields and
                surface missing details before approving.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="cursor-pointer rounded-lg bg-[#0E3B2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154E3B] shrink-0"
          >
            Launch AI Order Assistant
          </button>
        </div>
      )}
    </div>
  );
}
