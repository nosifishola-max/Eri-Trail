import { DeliveryOutcome, PaymentStatus, PurchaseAckStatus } from "../types/transaction";

export function formatNaira(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Not specified";
  }
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDate(iso: string | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function paymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "confirmed_by_seller":
      return "Confirmed by seller";
    case "pending_verification":
      return "Claimed — pending check";
    case "awaiting_transfer":
      return "Awaiting transfer";
  }
}

export function purchaseAckLabel(status: PurchaseAckStatus): string {
  switch (status) {
    case "acknowledged":
      return "Purchase acknowledged";
    case "discrepancy_flagged":
      return "Discrepancy flagged";
    case "pending":
      return "Awaiting buyer review";
  }
}

export function deliveryOutcomeLabel(outcome: DeliveryOutcome): string {
  switch (outcome) {
    case "pending":
      return "Awaiting delivery";
    case "received_correct":
      return "Received and correct";
    case "received_damaged":
      return "Received but damaged";
    case "incorrect_item":
      return "Incorrect item";
    case "partial_delivery":
      return "Partial delivery";
    case "not_received":
      return "Not received";
  }
}

export function generateReference(): string {
  const num = Math.floor(1050 + Math.random() * 8900);
  return `ERI-2026-${num}`;
}

export function generateId(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function generateShareToken(): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let token = "";
  const arr = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) {
      token += chars[arr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 32; i++) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return token;
}

export function generateMerchantId(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `MER-NG-${num}`;
}
