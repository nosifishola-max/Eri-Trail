import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DEMO_SELLER, SAMPLE_CONVERSATIONS } from "../data/demoTransactions";
import {
  AIExtractionResult,
  OrderItem,
  PaymentStatus,
  SalesChannel,
  TransactionRecord,
} from "../types/transaction";
import { formatNaira, generateId, generateReference } from "../utils/formatters";

interface AIOrderAssistantProps {
  onApproveTransaction: (record: TransactionRecord) => void;
  onCancel: () => void;
}

interface EditableItem {
  id: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

const EXTRACTION_TIMEOUT_MS = 25_000;
const ALLOWED_CLAIM_STATUSES = new Set([
  "claimed_paid",
  "promised_later",
  "not_mentioned",
  "unclear",
]);

function isValidExtractionPayload(value: unknown): value is AIExtractionResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  const strOrNull = (v: unknown) => v === null || typeof v === "string";
  const numOrNull = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0);

  if (!strOrNull(obj.customerName)) return false;
  if (!strOrNull(obj.customerContact)) return false;
  if (!strOrNull(obj.deliveryDestination)) return false;
  if (!strOrNull(obj.paymentStatement)) return false;
  if (!numOrNull(obj.totalAmount)) return false;
  if (!Array.isArray(obj.items)) return false;
  if (!Array.isArray(obj.missingFields)) return false;
  if (!Array.isArray(obj.ambiguities)) return false;
  if (typeof obj.paymentClaimStatus !== "string" || !ALLOWED_CLAIM_STATUSES.has(obj.paymentClaimStatus)) {
    return false;
  }
  return obj.items.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const it = item as Record<string, unknown>;
    return (
      typeof it.description === "string" &&
      numOrNull(it.quantity) &&
      numOrNull(it.unitPrice) &&
      numOrNull(it.lineTotal)
    );
  });
}

async function readApiResponse(response: Response): Promise<{
  isJson: boolean;
  data: Record<string, unknown> | null;
  rawText: string;
}> {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const rawText = await response.text();
  if (!rawText.trim()) {
    return { isJson: false, data: null, rawText: "" };
  }

  const looksJson = contentType.includes("application/json") || /^[\s]*[{[]/.test(rawText);
  if (!looksJson) {
    return { isJson: false, data: null, rawText };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { isJson: true, data: parsed as Record<string, unknown>, rawText };
    }
    return { isJson: false, data: null, rawText };
  } catch {
    return { isJson: false, data: null, rawText };
  }
}

export function AIOrderAssistant({
  onApproveTransaction,
  onCancel,
}: AIOrderAssistantProps) {
  const inFlightRef = useRef(false);
  const [channel, setChannel] = useState<SalesChannel>("WhatsApp");
  const [conversation, setConversation] = useState<string>(SAMPLE_CONVERSATIONS[0].text);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<AIExtractionResult | null>(null);

  // Editable structured form
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [destination, setDestination] = useState("");
  const [items, setItems] = useState<EditableItem[]>([
    { id: generateId("item"), description: "", quantity: "", unitPrice: "" },
  ]);
  const [manualTotal, setManualTotal] = useState("");
  const [paymentStatement, setPaymentStatement] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("pending_verification");
  const [paymentRefNote, setPaymentRefNote] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const loadSample = (sampleId: string) => {
    if (inFlightRef.current) return;
    const sample = SAMPLE_CONVERSATIONS.find((s) => s.id === sampleId);
    if (!sample) return;
    setChannel(sample.channel);
    setConversation(sample.text);
    setExtractError(null);
  };

  const handleExtract = async () => {
    if (inFlightRef.current) return;
    if (!conversation.trim()) {
      setExtractError("Paste a customer conversation first.");
      return;
    }

    inFlightRef.current = true;
    setIsExtracting(true);
    setExtractError(null);
    setValidationError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), EXTRACTION_TIMEOUT_MS);

    try {
      const response = await fetch("/api/extract-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ conversation, channel }),
        signal: controller.signal,
      });

      const { isJson, data } = await readApiResponse(response);

      if (!isJson || !data) {
        if (response.status === 404) {
          throw new Error(
            "The AI extraction endpoint (/api/extract-order) was not found. Make sure EriTrail is running via the Node server, or fill in the order fields manually."
          );
        }
        if (response.status === 502 || response.status === 503 || response.status === 504) {
          throw new Error(
            `The server returned an unexpected response (HTTP ${response.status}) instead of JSON. Please retry in a moment; your form entries have been kept.`
          );
        }
        throw new Error(
          `Received an unexpected non-JSON response from the server (HTTP ${response.status}). Please retry or continue entering the transaction details manually.`
        );
      }

      if (!response.ok) {
        let apiMessage = "";
        if (typeof data.error === "string" && data.error.trim()) {
          apiMessage = data.error.trim();
        } else if (
          data.error &&
          typeof data.error === "object" &&
          "message" in data.error &&
          typeof (data.error as Record<string, unknown>).message === "string"
        ) {
          apiMessage = String((data.error as Record<string, unknown>).message).trim();
        }
        if (response.status === 404 && !apiMessage) {
          apiMessage =
            "The AI extraction endpoint (/api/extract-order) was not found on this deployment. Make sure the latest changes (including api/extract-order.ts) are deployed, or fill in the fields manually.";
        }
        throw new Error(
          apiMessage ||
            `AI extraction failed (HTTP ${response.status}). Please try again or complete the form manually.`
        );
      }

      if (!isValidExtractionPayload(data.extraction)) {
        throw new Error(
          "The AI response did not match the expected transaction format. Please retry or fill in the fields manually."
        );
      }

      const result = data.extraction;
      setExtraction(result);
      setBuyerName(result.customerName ?? "");
      setBuyerContact(result.customerContact ?? "");
      setDestination(result.deliveryDestination ?? "");
      setPaymentStatement(result.paymentStatement ?? "");

      if (result.items.length > 0) {
        setItems(
          result.items.map((it) => ({
            id: generateId("item"),
            description: it.description || "",
            quantity: it.quantity !== null && it.quantity > 0 ? String(it.quantity) : "",
            unitPrice: it.unitPrice !== null && it.unitPrice > 0 ? String(it.unitPrice) : "",
          }))
        );
      } else {
        setItems([{ id: generateId("item"), description: "", quantity: "", unitPrice: "" }]);
      }

      setManualTotal(
        result.totalAmount !== null && result.totalAmount > 0 ? String(result.totalAmount) : ""
      );

      if (result.paymentClaimStatus === "claimed_paid") {
        setPaymentStatus("pending_verification");
      } else if (
        result.paymentClaimStatus === "promised_later" ||
        result.paymentClaimStatus === "not_mentioned"
      ) {
        setPaymentStatus("awaiting_transfer");
      } else {
        setPaymentStatus("pending_verification");
      }
    } catch (err) {
      // Preserve all manually entered form values on failure.
      if (err instanceof DOMException && err.name === "AbortError") {
        setExtractError(
          "AI extraction timed out after 25 seconds. Your existing form entries were preserved—please try again or finish entering them manually."
        );
      } else if (err instanceof TypeError) {
        setExtractError(
          "Network error while contacting the AI extraction endpoint. Check your connection and try again; your form entries were preserved."
        );
      } else {
        setExtractError(
          err instanceof Error
            ? err.message
            : "Extraction failed. Your form entries were preserved—you can complete the fields manually."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      inFlightRef.current = false;
      setIsExtracting(false);
    }
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      { id: generateId("item"), description: "", quantity: "1", unitPrice: "" },
    ]);
  };

  const removeItemRow = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const updateItemField = (
    id: string,
    field: keyof Omit<EditableItem, "id">,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const computedLineTotals = items.map((item) => {
    const qty = Number(item.quantity);
    const unit = Number(item.unitPrice);
    if (Number.isFinite(qty) && qty > 0 && Number.isFinite(unit) && unit > 0) {
      return qty * unit;
    }
    return null;
  });

  const computedSum = computedLineTotals.reduce<number>(
    (acc, val) => (val !== null ? acc + val : acc),
    0
  );
  const allLinesPriced =
    items.length > 0 && computedLineTotals.every((val) => val !== null);
  const effectiveTotal = allLinesPriced
    ? computedSum
    : Number(manualTotal) > 0
    ? Number(manualTotal)
    : 0;

  const missingCheck = {
    buyerName: !buyerName.trim(),
    destination: !destination.trim(),
    itemsIncomplete: items.some(
      (i) =>
        !i.description.trim() ||
        !(Number(i.quantity) > 0) ||
        !(Number(i.unitPrice) > 0)
    ),
    totalMissing: effectiveTotal <= 0,
    paymentMissing: !paymentStatement.trim(),
  };

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim()) {
      setValidationError("Customer name is required before approving the transaction record.");
      return;
    }
    if (!destination.trim()) {
      setValidationError("Delivery destination is required before approving.");
      return;
    }
    if (items.some((i) => !i.description.trim() || !(Number(i.quantity) > 0))) {
      setValidationError("Every order item needs a product description and valid quantity.");
      return;
    }
    if (effectiveTotal <= 0) {
      setValidationError(
        "Enter unit prices for every item (or confirm total Naira amount) before approving."
      );
      return;
    }

    const now = new Date().toISOString();
    const reference = generateReference();

    const structuredItems: OrderItem[] = items.map((i) => {
      const qty = Number(i.quantity) > 0 ? Number(i.quantity) : null;
      const unit = Number(i.unitPrice) > 0 ? Number(i.unitPrice) : null;
      return {
        id: i.id,
        description: i.description.trim(),
        quantity: qty,
        unitPrice: unit,
        lineTotal: qty && unit ? qty * unit : null,
      };
    });

    const events: TransactionRecord["events"] = [
      {
        id: generateId("ev"),
        timestamp: now,
        title: `Order documented from ${channel}`,
        detail: extraction
          ? `AI extracted ${structuredItems.length} item(s) for ${buyerName.trim()}; reviewed and edited by seller.`
          : `Seller documented ${structuredItems.length} item(s) for ${buyerName.trim()}.`,
        actor: extraction ? "AI Assistant" : "Seller",
        category: "documentation",
      },
    ];

    if (paymentStatus === "confirmed_by_seller") {
      events.push({
        id: generateId("ev"),
        timestamp: now,
        title: "Payment confirmed by seller",
        detail:
          paymentRefNote.trim() ||
          `${formatNaira(effectiveTotal)} confirmed by ${DEMO_SELLER.ownerName}.`,
        actor: "Seller",
        category: "payment",
      });
    }

    events.push({
      id: generateId("ev"),
      timestamp: now,
      title: "Transaction record approved",
      detail: `Record ${reference} approved by ${DEMO_SELLER.ownerName}. Ready for buyer purchase acknowledgement.`,
      actor: "Seller",
      category: "documentation",
    });

    const newRecord: TransactionRecord = {
      id: generateId("tx"),
      reference,
      createdAt: now,
      channel,
      sourceExcerpt: conversation.trim(),
      seller: DEMO_SELLER,
      buyer: {
        name: buyerName.trim(),
        contact: buyerContact.trim() || "Not provided",
        deliveryDestination: destination.trim(),
      },
      items: structuredItems,
      totalAmount: effectiveTotal,
      payment: {
        buyerStatement: paymentStatement.trim() || "No payment statement provided.",
        status: paymentStatus,
        confirmedAt: paymentStatus === "confirmed_by_seller" ? now : undefined,
        confirmedBy:
          paymentStatus === "confirmed_by_seller" ? DEMO_SELLER.ownerName : undefined,
        referenceNote: paymentRefNote.trim() || undefined,
      },
      sellerApproval: {
        approved: true,
        approvedBy: DEMO_SELLER.ownerName,
        approvedAt: now,
      },
      purchaseAcknowledgement: {
        status: "pending",
      },
      deliveryConfirmation: {
        outcome: "pending",
      },
      events,
    };

    onApproveTransaction(newRecord);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E0D6] pb-5 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#525E58] hover:text-[#0E3B2C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0E3B2C] sm:text-3xl">
            AI Order Assistant
          </h1>
          <p className="mt-1 text-sm text-[#525E58]">
            Paste a customer message from WhatsApp, Instagram, or Facebook. EriTrail extracts
            structured fields and highlights anything missing without guessing.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Raw Conversation Input */}
        <section className="space-y-5 rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525E58]">
              1. Quick-Load Sample Conversations
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              {SAMPLE_CONVERSATIONS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isExtracting}
                  onClick={() => loadSample(sample.id)}
                  className="cursor-pointer rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-3 text-left transition-colors hover:border-[#0E3B2C] hover:bg-[#F3F7F5] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0E3B2C]">{sample.label}</span>
                    <span className="font-mono text-[11px] text-[#525E58]">{sample.channel}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#525E58]">{sample.note}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#525E58]">
              Source Channel
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {(["WhatsApp", "Instagram DM", "Facebook", "Direct"] as SalesChannel[]).map(
                (ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={isExtracting}
                    onClick={() => setChannel(ch)}
                    className={`cursor-pointer rounded-lg border px-2 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      channel === ch
                        ? "border-[#0E3B2C] bg-[#0E3B2C] text-white"
                        : "border-[#D4D0C5] bg-white text-[#525E58] hover:bg-[#FAF9F5]"
                    }`}
                  >
                    {ch}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="conversation-input"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525E58]"
            >
              Customer Conversation
            </label>
            <textarea
              id="conversation-input"
              rows={6}
              value={conversation}
              onChange={(e) => setConversation(e.target.value)}
              placeholder='Paste chat message, e.g. "Hello, I want to buy one Samsung Galaxy Tab for ₦185,000..."'
              className="mt-2 w-full rounded-lg border border-[#D4D0C5] bg-[#FAF9F5] p-3 text-sm leading-relaxed text-[#121815] placeholder:text-[#525E58]/60 focus:border-[#0E3B2C] focus:bg-white focus:outline-none"
            />
          </div>

          {extractError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{extractError}</p>
            </div>
          )}

          <button
            type="button"
            disabled={isExtracting}
            onClick={handleExtract}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0E3B2C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154E3B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Conversation with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#CCA049]" />
                Extract Transaction Details
              </>
            )}
          </button>

          {/* AI Extraction Audit Callout */}
          {extraction && (
            <div className="space-y-3 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0E3B2C]">
                <CheckCircle2 className="h-4 w-4 text-[#0E3B2C]" />
                AI Extraction Summary
              </div>
              <p className="text-xs leading-relaxed text-[#121815]">
                {extraction.confidenceSummary}
              </p>

              {extraction.missingFields.length > 0 && (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FCF8F0] p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#9E6F1D]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Missing fields (not invented by AI):
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-[#785212]">
                    {extraction.missingFields.map((field) => (
                      <li key={field}>{field}</li>
                    ))}
                  </ul>
                </div>
              )}

              {extraction.ambiguities.length > 0 && (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FCF8F0] p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#9E6F1D]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Ambiguities requiring seller review:
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-[#785212]">
                    {extraction.ambiguities.map((amb, idx) => (
                      <li key={idx}>{amb}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Editable Structured Transaction Form */}
        <form
          onSubmit={handleApprove}
          className="space-y-6 rounded-xl border border-[#E3E0D6] bg-white p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EDE4] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0E3B2C]">
                2. Review &amp; Approve Structured Record
              </h2>
              <p className="text-xs text-[#525E58]">
                Highlighted fields require confirmation or manual entry before saving.
              </p>
            </div>
            <span className="font-mono text-xs text-[#525E58]">
              Seller: {DEMO_SELLER.businessName}
            </span>
          </div>

          {/* Buyer Information */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#121815]">
                <span>Customer Name *</span>
                {missingCheck.buyerName && (
                  <span className="text-[11px] font-medium text-[#9E6F1D]">Missing</span>
                )}
              </label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Enter buyer's full name"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                  missingCheck.buyerName
                    ? "border-[#D9A94E] bg-[#FCF8F0] focus:border-[#0E3B2C]"
                    : "border-[#D4D0C5] bg-white focus:border-[#0E3B2C]"
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121815]">
                Phone / Social Handle (optional)
              </label>
              <input
                type="text"
                value={buyerContact}
                onChange={(e) => setBuyerContact(e.target.value)}
                placeholder="+234... or @handle"
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center justify-between text-xs font-semibold text-[#121815]">
                <span>Delivery Destination *</span>
                {missingCheck.destination && (
                  <span className="text-[11px] font-medium text-[#9E6F1D]">Missing</span>
                )}
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="City, state, or street address"
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                  missingCheck.destination
                    ? "border-[#D9A94E] bg-[#FCF8F0] focus:border-[#0E3B2C]"
                    : "border-[#D4D0C5] bg-white focus:border-[#0E3B2C]"
                }`}
              />
            </div>
          </div>

          {/* Order Items */}
          <div className="space-y-3 border-t border-[#F0EDE4] pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#525E58]">
                Order Items
              </span>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0E3B2C] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => {
                const missingPrice = !(Number(item.unitPrice) > 0);
                const missingQty = !(Number(item.quantity) > 0);
                const lineVal = computedLineTotals[idx];

                return (
                  <div
                    key={item.id}
                    className="grid gap-3 rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-[#525E58]">
                        Product Description
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateItemField(item.id, "description", e.target.value)
                        }
                        placeholder="Item name & variant"
                        className="mt-1 w-full rounded-md border border-[#D4D0C5] bg-white px-2.5 py-1.5 text-sm focus:border-[#0E3B2C] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#525E58]">
                        Qty {missingQty ? "(?)" : ""}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItemField(item.id, "quantity", e.target.value)
                        }
                        placeholder="?"
                        className={`tabular-nums mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm focus:outline-none ${
                          missingQty
                            ? "border-[#D9A94E] bg-[#FCF8F0]"
                            : "border-[#D4D0C5] bg-white"
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-[#525E58]">
                        Unit Price (₦) {missingPrice ? "(Missing)" : ""}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItemField(item.id, "unitPrice", e.target.value)
                        }
                        placeholder="Unstated"
                        className={`tabular-nums mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm focus:outline-none ${
                          missingPrice
                            ? "border-[#D9A94E] bg-[#FCF8F0]"
                            : "border-[#D4D0C5] bg-white"
                        }`}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                      <span className="tabular-nums text-xs font-semibold text-[#0E3B2C]">
                        {lineVal !== null ? formatNaira(lineVal) : "—"}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(item.id)}
                          aria-label="Remove item"
                          className="cursor-pointer p-1 text-[#525E58] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#E3E0D6] bg-[#F3F7F5] p-3.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#0E3B2C]">Transaction Total (₦)</p>
                <p className="text-[11px] text-[#525E58]">
                  {allLinesPriced
                    ? "Automatically calculated from line items"
                    : "Some item prices are unstated — confirm total Naira amount"}
                </p>
              </div>
              {allLinesPriced ? (
                <span className="tabular-nums font-display text-lg font-bold text-[#0E3B2C]">
                  {formatNaira(effectiveTotal)}
                </span>
              ) : (
                <input
                  type="number"
                  min="0"
                  value={manualTotal}
                  onChange={(e) => setManualTotal(e.target.value)}
                  placeholder="Total ₦"
                  className="tabular-nums w-40 rounded-md border border-[#D9A94E] bg-white px-3 py-1.5 text-right font-display text-base font-bold text-[#0E3B2C] focus:border-[#0E3B2C] focus:outline-none"
                />
              )}
            </div>
          </div>

          {/* Payment Statement & Verification */}
          <div className="space-y-4 border-t border-[#F0EDE4] pt-5">
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#121815]">
                <span>Buyer Payment Statement</span>
                {missingCheck.paymentMissing && (
                  <span className="text-[11px] font-medium text-[#9E6F1D]">Not mentioned</span>
                )}
              </label>
              <input
                type="text"
                value={paymentStatement}
                onChange={(e) => setPaymentStatement(e.target.value)}
                placeholder="What the buyer said about payment"
                className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#121815]">
                  Seller Payment Verification Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
                >
                  <option value="pending_verification">
                    Claimed — pending seller bank check
                  </option>
                  <option value="awaiting_transfer">Awaiting transfer</option>
                  <option value="confirmed_by_seller">
                    Confirmed received in seller account
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121815]">
                  Bank / Transfer Note (optional)
                </label>
                <input
                  type="text"
                  value={paymentRefNote}
                  onChange={(e) => setPaymentRefNote(e.target.value)}
                  placeholder="e.g. GTBank transfer verified"
                  className="mt-1.5 w-full rounded-lg border border-[#D4D0C5] bg-white px-3 py-2 text-sm focus:border-[#0E3B2C] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {validationError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{validationError}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#F0EDE4] pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-lg border border-[#D4D0C5] bg-white px-4 py-2.5 text-sm font-semibold text-[#525E58] hover:bg-[#FAF9F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#154E3B]"
            >
              <ShieldCheck className="h-4 w-4 text-[#CCA049]" />
              Approve &amp; Create Transaction Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
