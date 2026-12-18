import { INITIAL_DEMO_TRANSACTIONS } from "../data/demoTransactions";
import { TransactionRecord } from "../types/transaction";

const STORAGE_KEY = "eritrail_demo_transactions_v1";

export function loadTransactions(): TransactionRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_TRANSACTIONS));
      return INITIAL_DEMO_TRANSACTIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_DEMO_TRANSACTIONS;
  } catch {
    return INITIAL_DEMO_TRANSACTIONS;
  }
}

export function saveTransactions(records: TransactionRecord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoTransactions(): TransactionRecord[] {
  saveTransactions(INITIAL_DEMO_TRANSACTIONS);
  return INITIAL_DEMO_TRANSACTIONS;
}
