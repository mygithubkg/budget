export type TxNature = "spend" | "transfer" | "income";

export interface NatureClassifiableTx {
  type: "expense" | "income";
  nature?: TxNature;
  category?: string;
  description?: string;
  amount?: number;
  date?: unknown;
}

/**
 * Classifies transaction nature as spend, transfer, or income.
 * Uses explicit field or fallback heuristics for older/unclassified transactions.
 */
export function classifyTxNature(tx: NatureClassifiableTx): TxNature {
  if (tx.nature) return tx.nature;
  if (tx.type === "income") return "income";

  const text = `${tx.description || ""} ${tx.category || ""}`.toLowerCase();
  const isTransfer =
    /savings|emergency fund|transfer|minimum balance|fixed deposit|\bfd\b|recurring deposit|\brd\b|invested in|mutual fund|\bsip\b|self transfer|to savings|bank minimum/i.test(
      text
    ) || /savings|transfers|investment/i.test(tx.category || "");

  if (isTransfer) return "transfer";
  return "spend";
}
