import { SalesChannel, SellerProfile, TransactionRecord } from "../types/transaction";

export const DEMO_SELLER: SellerProfile = {
  businessName: "Zuri Essentials Lagos",
  handle: "@zuriessentials.ng",
  location: "Lekki Phase 1, Lagos",
  merchantId: "MER-NG-4092",
  ownerName: "Teniola Adeyemi",
};

export interface SampleConversation {
  id: string;
  label: string;
  channel: SalesChannel;
  text: string;
  note: string;
}

export const SAMPLE_CONVERSATIONS: SampleConversation[] = [
  {
    id: "aisha-complete",
    label: "Aisha Bello (Complete order)",
    channel: "WhatsApp",
    note: "Complete order details with payment statement",
    text: "Hello, I want to buy one Samsung Galaxy Tab for ₦185,000. My name is Aisha Bello. I am in Abeokuta, Ogun State. I have made the payment.",
  },
  {
    id: "chinedu-incomplete",
    label: "Chinedu (Missing price & name)",
    channel: "Instagram DM",
    note: "Tests AI flagging missing fields without inventing values",
    text: "Abeg I need 2 of the Ankara 6-yard bundle we talked about. Send am to Wuse II Abuja. I go transfer later tonight.",
  },
  {
    id: "tolu-multi",
    label: "Toluwase (Ambiguous line split)",
    channel: "WhatsApp",
    note: "Tests AI flagging an unpriced second item",
    text: "Hi! Toluwase Adeyemi here (+234 803 551 9042). Paid ₦94,000 for 2x Shea Glow Body Butter (₦22,000 each) and 1x Botanical Hair Elixir. Deliver to Victoria Island, Lagos.",
  },
];

export const INITIAL_DEMO_TRANSACTIONS: TransactionRecord[] = [
  {
    id: "tx_1048",
    reference: "ERI-2026-1048",
    createdAt: "2026-12-18T09:15:00.000Z",
    channel: "WhatsApp",
    sourceExcerpt:
      "Hello, I want to buy one Samsung Galaxy Tab for ₦185,000. My name is Aisha Bello. I am in Abeokuta, Ogun State. I have made the payment.",
    seller: DEMO_SELLER,
    buyer: {
      name: "Aisha Bello",
      contact: "+234 809 312 4410",
      deliveryDestination: "Abeokuta, Ogun State",
    },
    items: [
      {
        id: "item_1",
        description: "Samsung Galaxy Tab",
        quantity: 1,
        unitPrice: 185000,
        lineTotal: 185000,
      },
    ],
    totalAmount: 185000,
    payment: {
      buyerStatement: "I have made the payment.",
      status: "confirmed_by_seller",
      confirmedAt: "2026-12-18T09:22:00.000Z",
      confirmedBy: "Teniola Adeyemi",
      referenceNote: "GTBank transfer ₦185,000 matched in business account",
    },
    sellerApproval: {
      approved: true,
      approvedBy: "Teniola Adeyemi",
      approvedAt: "2026-12-18T09:23:00.000Z",
    },
    purchaseAcknowledgement: {
      status: "acknowledged",
      acknowledgedAt: "2026-12-18T09:41:00.000Z",
      confirmedByName: "Aisha Bello",
      buyerNote: "Details are correct. Please package securely for Abeokuta.",
    },
    deliveryConfirmation: {
      outcome: "pending",
    },
    events: [
      {
        id: "ev_1",
        timestamp: "2026-12-18T09:15:00.000Z",
        title: "Order extracted from WhatsApp message",
        detail: "Structured 1 item (Samsung Galaxy Tab, ₦185,000) for Aisha Bello.",
        actor: "AI Assistant",
        category: "documentation",
      },
      {
        id: "ev_2",
        timestamp: "2026-12-18T09:22:00.000Z",
        title: "Payment confirmed by seller",
        detail: "GTBank transfer of ₦185,000 verified by Teniola Adeyemi.",
        actor: "Seller",
        category: "payment",
      },
      {
        id: "ev_3",
        timestamp: "2026-12-18T09:23:00.000Z",
        title: "Transaction record approved",
        detail: "Seller approved structured record ERI-2026-1048 and generated buyer acknowledgement link.",
        actor: "Seller",
        category: "documentation",
      },
      {
        id: "ev_4",
        timestamp: "2026-12-18T09:41:00.000Z",
        title: "Purchase acknowledged by buyer",
        detail: "Aisha Bello confirmed order items, amount (₦185,000), and destination prior to delivery.",
        actor: "Buyer",
        category: "acknowledgement",
      },
    ],
  },
  {
    id: "tx_1047",
    reference: "ERI-2026-1047",
    createdAt: "2026-12-18T08:05:00.000Z",
    channel: "Instagram DM",
    sourceExcerpt:
      "Good morning, I just transferred 76,000 for 2 of the Adire Linen Two-Piece (Size L). Name is Chukwuemeka Nwosu, GRA Enugu.",
    seller: DEMO_SELLER,
    buyer: {
      name: "Chukwuemeka Nwosu",
      contact: "@emeka.nwosu",
      deliveryDestination: "Independence Layout, GRA Enugu, Enugu State",
    },
    items: [
      {
        id: "item_2",
        description: "Signature Adire Linen Two-Piece (Size L)",
        quantity: 2,
        unitPrice: 38000,
        lineTotal: 76000,
      },
    ],
    totalAmount: 76000,
    payment: {
      buyerStatement: "Just transferred ₦76,000.",
      status: "confirmed_by_seller",
      confirmedAt: "2026-12-18T08:12:00.000Z",
      confirmedBy: "Teniola Adeyemi",
      referenceNote: "Zenith Bank inflow ₦76,000 confirmed",
    },
    sellerApproval: {
      approved: true,
      approvedBy: "Teniola Adeyemi",
      approvedAt: "2026-12-18T08:14:00.000Z",
    },
    purchaseAcknowledgement: {
      status: "pending",
    },
    deliveryConfirmation: {
      outcome: "pending",
    },
    events: [
      {
        id: "ev_10",
        timestamp: "2026-12-18T08:05:00.000Z",
        title: "Order extracted from Instagram DM",
        detail: "Captured 2x Signature Adire Linen Two-Piece (₦76,000) for Chukwuemeka Nwosu.",
        actor: "AI Assistant",
        category: "documentation",
      },
      {
        id: "ev_11",
        timestamp: "2026-12-18T08:12:00.000Z",
        title: "Payment confirmed by seller",
        detail: "Zenith Bank inflow ₦76,000 confirmed by Teniola Adeyemi.",
        actor: "Seller",
        category: "payment",
      },
      {
        id: "ev_12",
        timestamp: "2026-12-18T08:14:00.000Z",
        title: "Transaction record approved",
        detail: "Awaiting buyer's pre-delivery purchase acknowledgement.",
        actor: "Seller",
        category: "documentation",
      },
    ],
  },
  {
    id: "tx_1046",
    reference: "ERI-2026-1046",
    createdAt: "2026-12-16T14:20:00.000Z",
    channel: "WhatsApp",
    sourceExcerpt:
      "Please book 1 Bose QuietComfort Headphones (₦210,000) and 1 USB-C Travel Adapter (₦8,500). Kemi Ogunleye, Bodija Ibadan. Paid via Access Bank.",
    seller: DEMO_SELLER,
    buyer: {
      name: "Kemi Ogunleye",
      contact: "+234 802 774 1190",
      deliveryDestination: "New Bodija, Ibadan, Oyo State",
    },
    items: [
      {
        id: "item_3a",
        description: "Bose QuietComfort Wireless Headphones",
        quantity: 1,
        unitPrice: 210000,
        lineTotal: 210000,
      },
      {
        id: "item_3b",
        description: "USB-C Multi-Region Travel Adapter",
        quantity: 1,
        unitPrice: 8500,
        lineTotal: 8500,
      },
    ],
    totalAmount: 218500,
    payment: {
      buyerStatement: "Paid ₦218,500 via Access Bank transfer.",
      status: "confirmed_by_seller",
      confirmedAt: "2026-12-16T14:35:00.000Z",
      confirmedBy: "Teniola Adeyemi",
      referenceNote: "Access Bank NIP transfer ₦218,500 verified",
    },
    sellerApproval: {
      approved: true,
      approvedBy: "Teniola Adeyemi",
      approvedAt: "2026-12-16T14:36:00.000Z",
    },
    purchaseAcknowledgement: {
      status: "acknowledged",
      acknowledgedAt: "2026-12-16T15:02:00.000Z",
      confirmedByName: "Kemi Ogunleye",
      buyerNote: "Both items and Ibadan address look accurate.",
    },
    deliveryConfirmation: {
      outcome: "received_correct",
      confirmedAt: "2026-12-17T16:40:00.000Z",
      confirmedByName: "Kemi Ogunleye",
      buyerNote: "Sealed box arrived in Bodija, tested headphones and adapter. Everything intact.",
    },
    events: [
      {
        id: "ev_20",
        timestamp: "2026-12-16T14:20:00.000Z",
        title: "Order extracted from WhatsApp chat",
        detail: "Structured 2 line items totaling ₦218,500 for Kemi Ogunleye.",
        actor: "AI Assistant",
        category: "documentation",
      },
      {
        id: "ev_21",
        timestamp: "2026-12-16T14:35:00.000Z",
        title: "Payment confirmed by seller",
        detail: "Access Bank NIP transfer of ₦218,500 verified.",
        actor: "Seller",
        category: "payment",
      },
      {
        id: "ev_22",
        timestamp: "2026-12-16T15:02:00.000Z",
        title: "Purchase acknowledged by buyer",
        detail: "Kemi Ogunleye reviewed and confirmed purchase details prior to handover.",
        actor: "Buyer",
        category: "acknowledgement",
      },
      {
        id: "ev_23",
        timestamp: "2026-12-17T16:40:00.000Z",
        title: "Delivery confirmed: Received and correct",
        detail: "Kemi Ogunleye confirmed both items arrived intact in Bodija, Ibadan.",
        actor: "Buyer",
        category: "delivery",
      },
    ],
  },
  {
    id: "tx_1045",
    reference: "ERI-2026-1045",
    createdAt: "2026-12-17T17:50:00.000Z",
    channel: "Facebook",
    sourceExcerpt:
      "Ibrahim Danjuma — 3 sets of Shea & Moringa Grooming Kit at ₦18,000 each. Wuse II Abuja. Sending transfer shortly.",
    seller: DEMO_SELLER,
    buyer: {
      name: "Ibrahim Danjuma",
      contact: "+234 805 901 3348",
      deliveryDestination: "Aminu Kano Crescent, Wuse II, Abuja FCT",
    },
    items: [
      {
        id: "item_4",
        description: "Shea & Moringa Grooming Kit",
        quantity: 3,
        unitPrice: 18000,
        lineTotal: 54000,
      },
    ],
    totalAmount: 54000,
    payment: {
      buyerStatement: "Sending transfer shortly.",
      status: "pending_verification",
    },
    sellerApproval: {
      approved: true,
      approvedBy: "Teniola Adeyemi",
      approvedAt: "2026-12-17T18:00:00.000Z",
    },
    purchaseAcknowledgement: {
      status: "pending",
    },
    deliveryConfirmation: {
      outcome: "pending",
    },
    events: [
      {
        id: "ev_30",
        timestamp: "2026-12-17T17:50:00.000Z",
        title: "Order extracted from Facebook message",
        detail: "3x Shea & Moringa Grooming Kit (₦54,000) documented. Payment pending verification.",
        actor: "AI Assistant",
        category: "documentation",
      },
      {
        id: "ev_31",
        timestamp: "2026-12-17T18:00:00.000Z",
        title: "Transaction record approved",
        detail: "Record created; awaiting bank confirmation and buyer purchase acknowledgement.",
        actor: "Seller",
        category: "documentation",
      },
    ],
  },
  {
    id: "tx_1044",
    reference: "ERI-2026-1044",
    createdAt: "2026-12-14T11:10:00.000Z",
    channel: "Instagram DM",
    sourceExcerpt:
      "Ngozi Eze here. 1x Ceramic Pour-Over Coffee Set ₦42,000 to GRA Phase 2 Port Harcourt. Transfer sent.",
    seller: DEMO_SELLER,
    buyer: {
      name: "Ngozi Eze",
      contact: "@ngozi.creates",
      deliveryDestination: "GRA Phase 2, Port Harcourt, Rivers State",
    },
    items: [
      {
        id: "item_5",
        description: "Hand-Glazed Ceramic Pour-Over Coffee Set",
        quantity: 1,
        unitPrice: 42000,
        lineTotal: 42000,
      },
    ],
    totalAmount: 42000,
    payment: {
      buyerStatement: "Transfer sent.",
      status: "confirmed_by_seller",
      confirmedAt: "2026-12-14T11:18:00.000Z",
      confirmedBy: "Teniola Adeyemi",
      referenceNote: "Kuda Business inflow ₦42,000 verified",
    },
    sellerApproval: {
      approved: true,
      approvedBy: "Teniola Adeyemi",
      approvedAt: "2026-12-14T11:19:00.000Z",
    },
    purchaseAcknowledgement: {
      status: "acknowledged",
      acknowledgedAt: "2026-12-14T11:45:00.000Z",
      confirmedByName: "Ngozi Eze",
      buyerNote: "Confirmed.",
    },
    deliveryConfirmation: {
      outcome: "received_damaged",
      confirmedAt: "2026-12-16T10:15:00.000Z",
      confirmedByName: "Ngozi Eze",
      buyerNote: "Carafe handle cracked inside carton on arrival. Dripper cone is intact.",
    },
    events: [
      {
        id: "ev_40",
        timestamp: "2026-12-14T11:10:00.000Z",
        title: "Order extracted from Instagram DM",
        detail: "1x Hand-Glazed Ceramic Pour-Over Coffee Set (₦42,000) documented.",
        actor: "AI Assistant",
        category: "documentation",
      },
      {
        id: "ev_41",
        timestamp: "2026-12-14T11:18:00.000Z",
        title: "Payment confirmed by seller",
        detail: "Kuda Business inflow of ₦42,000 verified.",
        actor: "Seller",
        category: "payment",
      },
      {
        id: "ev_42",
        timestamp: "2026-12-14T11:45:00.000Z",
        title: "Purchase acknowledged by buyer",
        detail: "Ngozi Eze acknowledged order before transit.",
        actor: "Buyer",
        category: "acknowledgement",
      },
      {
        id: "ev_43",
        timestamp: "2026-12-16T10:15:00.000Z",
        title: "Delivery outcome logged: Received but damaged",
        detail: "Buyer reported carafe handle cracked on arrival in Port Harcourt.",
        actor: "Buyer",
        category: "delivery",
      },
    ],
  },
];
