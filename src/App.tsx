import { useEffect, useState } from "react";
import { AIOrderAssistant } from "./components/AIOrderAssistant";
import { BuyerAcknowledgementPage } from "./components/BuyerAcknowledgementPage";
import { BuyerDeliveryPage } from "./components/BuyerDeliveryPage";
import { DigitalReceiptView } from "./components/DigitalReceiptView";
import { LandingPage } from "./components/LandingPage";
import { SellerDashboard } from "./components/SellerDashboard";
import { TransactionDetails } from "./components/TransactionDetails";
import { WorkspaceShell } from "./components/WorkspaceShell";
import { DEMO_SELLER } from "./data/demoTransactions";
import {
  AppView,
  DeliveryOutcome,
  PurchaseAckStatus,
  TransactionRecord,
} from "./types/transaction";
import { deliveryOutcomeLabel, generateId } from "./utils/formatters";
import {
  loadTransactions,
  resetDemoTransactions,
  saveTransactions,
} from "./utils/storage";

interface RouteState {
  view: AppView;
  txId: string | null;
}

function parseHashRoute(): RouteState {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw || raw === "/") {
    return { view: "landing", txId: null };
  }
  if (raw === "/dashboard") return { view: "dashboard", txId: null };
  if (raw === "/assistant") return { view: "assistant", txId: null };
  if (raw === "/transactions") return { view: "transactions", txId: null };

  const txMatch = raw.match(/^\/tx\/([^/]+)$/);
  if (txMatch) return { view: "transaction", txId: txMatch[1] };

  const ackMatch = raw.match(/^\/ack\/([^/]+)$/);
  if (ackMatch) return { view: "buyer-ack", txId: ackMatch[1] };

  const delMatch = raw.match(/^\/delivery\/([^/]+)$/);
  if (delMatch) return { view: "buyer-delivery", txId: delMatch[1] };

  const recMatch = raw.match(/^\/receipt\/([^/]+)$/);
  if (recMatch) return { view: "receipt", txId: recMatch[1] };

  return { view: "landing", txId: null };
}

function writeHashRoute(view: AppView, txId: string | null) {
  let target = "#/";
  switch (view) {
    case "landing":
      target = "#/";
      break;
    case "dashboard":
      target = "#/dashboard";
      break;
    case "assistant":
      target = "#/assistant";
      break;
    case "transactions":
      target = "#/transactions";
      break;
    case "transaction":
      target = txId ? `#/tx/${txId}` : "#/transactions";
      break;
    case "buyer-ack":
      target = txId ? `#/ack/${txId}` : "#/dashboard";
      break;
    case "buyer-delivery":
      target = txId ? `#/delivery/${txId}` : "#/dashboard";
      break;
    case "receipt":
      target = txId ? `#/receipt/${txId}` : "#/dashboard";
      break;
  }
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export default function App() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>(() =>
    loadTransactions()
  );
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (view: AppView, txId: string | null = null) => {
    setRoute({ view, txId });
    writeHashRoute(view, txId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeTransaction =
    (route.txId && transactions.find((t) => t.id === route.txId)) ||
    transactions[0];

  const handleResetDemo = () => {
    const restored = resetDemoTransactions();
    setTransactions(restored);
  };

  const handleApproveTransaction = (newRecord: TransactionRecord) => {
    setTransactions((prev) => [newRecord, ...prev]);
    navigate("transaction", newRecord.id);
  };

  const handleConfirmPayment = (txId: string, referenceNote: string) => {
    const now = new Date().toISOString();
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== txId) return tx;
        return {
          ...tx,
          payment: {
            ...tx.payment,
            status: "confirmed_by_seller",
            confirmedAt: now,
            confirmedBy: DEMO_SELLER.ownerName,
            referenceNote,
          },
          events: [
            ...tx.events,
            {
              id: generateId("ev"),
              timestamp: now,
              title: "Payment confirmed by seller",
              detail: referenceNote,
              actor: "Seller",
              category: "payment",
            },
          ],
        };
      })
    );
  };

  const handleSubmitAcknowledgement = (
    txId: string,
    status: Exclude<PurchaseAckStatus, "pending">,
    buyerName: string,
    buyerNote: string
  ) => {
    const now = new Date().toISOString();
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== txId) return tx;
        return {
          ...tx,
          purchaseAcknowledgement: {
            status,
            acknowledgedAt: now,
            confirmedByName: buyerName,
            buyerNote: buyerNote || undefined,
          },
          events: [
            ...tx.events,
            {
              id: generateId("ev"),
              timestamp: now,
              title:
                status === "acknowledged"
                  ? "Purchase acknowledged by buyer"
                  : "Buyer flagged discrepancy before delivery",
              detail:
                buyerNote ||
                `${buyerName} ${
                  status === "acknowledged"
                    ? "confirmed items, amount, and destination prior to delivery."
                    : "requested correction before dispatch."
                }`,
              actor: "Buyer",
              category: "acknowledgement",
            },
          ],
        };
      })
    );
  };

  const handleSubmitDelivery = (
    txId: string,
    outcome: Exclude<DeliveryOutcome, "pending">,
    buyerName: string,
    buyerNote: string
  ) => {
    const now = new Date().toISOString();
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== txId) return tx;
        return {
          ...tx,
          deliveryConfirmation: {
            outcome,
            confirmedAt: now,
            confirmedByName: buyerName,
            buyerNote: buyerNote || undefined,
          },
          events: [
            ...tx.events,
            {
              id: generateId("ev"),
              timestamp: now,
              title: `Delivery outcome logged: ${deliveryOutcomeLabel(outcome)}`,
              detail:
                buyerNote ||
                `${buyerName} marked delivery as "${deliveryOutcomeLabel(outcome)}".`,
              actor: "Buyer",
              category: "delivery",
            },
          ],
        };
      })
    );
  };

  if (route.view === "landing") {
    return (
      <LandingPage
        sampleTransaction={transactions[0]}
        onGetStarted={() => navigate("assistant")}
        onViewDemo={() => navigate("dashboard")}
        onOpenTransaction={(txId) => navigate("transaction", txId)}
        onOpenBuyerAck={(txId) => navigate("buyer-ack", txId)}
        onOpenReceipt={(txId) => navigate("receipt", txId)}
      />
    );
  }

  if (route.view === "buyer-ack" && activeTransaction) {
    return (
      <BuyerAcknowledgementPage
        transaction={activeTransaction}
        onSubmitAcknowledgement={handleSubmitAcknowledgement}
        onBackToSeller={() => navigate("transaction", activeTransaction.id)}
        onOpenDeliveryPage={() => navigate("buyer-delivery", activeTransaction.id)}
        onOpenReceipt={() => navigate("receipt", activeTransaction.id)}
      />
    );
  }

  if (route.view === "buyer-delivery" && activeTransaction) {
    return (
      <BuyerDeliveryPage
        transaction={activeTransaction}
        onSubmitDelivery={handleSubmitDelivery}
        onBackToSeller={() => navigate("transaction", activeTransaction.id)}
        onOpenReceipt={() => navigate("receipt", activeTransaction.id)}
      />
    );
  }

  if (route.view === "receipt" && activeTransaction) {
    return (
      <DigitalReceiptView
        transaction={activeTransaction}
        onBack={() => navigate("transaction", activeTransaction.id)}
      />
    );
  }

  return (
    <WorkspaceShell
      activeView={route.view}
      onNavigate={(view) => navigate(view)}
      onResetDemo={handleResetDemo}
    >
      {route.view === "assistant" && (
        <AIOrderAssistant
          onApproveTransaction={handleApproveTransaction}
          onCancel={() => navigate("dashboard")}
        />
      )}

      {(route.view === "dashboard" || route.view === "transactions") && (
        <SellerDashboard
          transactions={transactions}
          mode={route.view === "dashboard" ? "overview" : "ledger"}
          onCreateNew={() => navigate("assistant")}
          onSelectTransaction={(txId) => navigate("transaction", txId)}
          onOpenBuyerAck={(txId) => navigate("buyer-ack", txId)}
          onOpenBuyerDelivery={(txId) => navigate("buyer-delivery", txId)}
          onOpenReceipt={(txId) => navigate("receipt", txId)}
        />
      )}

      {route.view === "transaction" && activeTransaction && (
        <TransactionDetails
          transaction={activeTransaction}
          onConfirmPayment={handleConfirmPayment}
          onOpenBuyerAck={(txId) => navigate("buyer-ack", txId)}
          onOpenBuyerDelivery={(txId) => navigate("buyer-delivery", txId)}
          onOpenReceipt={(txId) => navigate("receipt", txId)}
          onBack={() => navigate("transactions")}
        />
      )}
    </WorkspaceShell>
  );
}
