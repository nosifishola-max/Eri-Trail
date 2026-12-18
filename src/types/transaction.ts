export type SalesChannel = "WhatsApp" | "Instagram DM" | "Facebook" | "Direct";

export type PaymentStatus =
  | "confirmed_by_seller"
  | "pending_verification"
  | "awaiting_transfer";

export type PurchaseAckStatus =
  | "pending"
  | "acknowledged"
  | "discrepancy_flagged";

export type DeliveryOutcome =
  | "pending"
  | "received_correct"
  | "received_damaged"
  | "incorrect_item"
  | "partial_delivery"
  | "not_received";

export interface OrderItem {
  id: string;
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface TransactionEvent {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  actor: "AI Assistant" | "Seller" | "Buyer" | "System";
  category: "documentation" | "payment" | "acknowledgement" | "delivery";
}

export interface SellerProfile {
  businessName: string;
  handle: string;
  location: string;
  merchantId: string;
  ownerName: string;
}

export interface TransactionRecord {
  id: string;
  reference: string;
  createdAt: string;
  channel: SalesChannel;
  sourceExcerpt: string;
  seller: SellerProfile;
  buyer: {
    name: string;
    contact: string;
    deliveryDestination: string;
  };
  items: OrderItem[];
  totalAmount: number;
  payment: {
    buyerStatement: string;
    status: PaymentStatus;
    confirmedAt?: string;
    confirmedBy?: string;
    referenceNote?: string;
  };
  sellerApproval: {
    approved: boolean;
    approvedBy: string;
    approvedAt: string;
  };
  purchaseAcknowledgement: {
    status: PurchaseAckStatus;
    acknowledgedAt?: string;
    buyerNote?: string;
    confirmedByName?: string;
  };
  deliveryConfirmation: {
    outcome: DeliveryOutcome;
    confirmedAt?: string;
    buyerNote?: string;
    confirmedByName?: string;
  };
  events: TransactionEvent[];
}

export interface AIExtractionItem {
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface AIExtractionResult {
  customerName: string | null;
  customerContact: string | null;
  items: AIExtractionItem[];
  totalAmount: number | null;
  deliveryDestination: string | null;
  paymentStatement: string | null;
  paymentClaimStatus: "claimed_paid" | "promised_later" | "not_mentioned" | "unclear";
  missingFields: string[];
  ambiguities: string[];
  confidenceSummary: string;
}

export type AppView =
  | "landing"
  | "dashboard"
  | "assistant"
  | "transactions"
  | "transaction"
  | "buyer-ack"
  | "buyer-delivery"
  | "receipt";
