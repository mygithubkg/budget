"use client";

import React, { useMemo } from "react";
import { formatCurrency } from "@/lib/currency";

interface LogStampProps {
  amount: number;
  category: string;
  type?: "expense" | "income";
  currency?: string;
  delayMs?: number;
  rotationDeg?: number;
}

export const LogStamp: React.FC<LogStampProps> = ({
  amount,
  category,
  type = "expense",
  currency = "INR",
  delayMs = 0,
  rotationDeg,
}) => {
  const deg = useMemo(() => {
    if (typeof rotationDeg === "number") return rotationDeg;
    const hash = (category.length * 7 + Math.floor(amount)) % 4;
    return -2 - hash;
  }, [rotationDeg, amount, category]);

  const isExpense = type === "expense";
  const formattedAmt = formatCurrency(amount, currency);

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-bold tracking-wider uppercase border-2 rounded-xl shadow-xs select-none animate-stamp motion-reduce:animate-none"
      style={
        {
          "--stamp-deg": `${deg}deg`,
          animationDelay: `${delayMs}ms`,
          color: isExpense ? "var(--negative)" : "var(--positive)",
          borderColor: isExpense ? "var(--negative)" : "var(--positive)",
          backgroundColor: isExpense ? "var(--negative-soft)" : "var(--positive-soft)",
        } as React.CSSProperties
      }
    >
      <span className="opacity-90">SAVED</span>
      <span className="opacity-50">·</span>
      <span>{formattedAmt}</span>
      <span className="opacity-50">·</span>
      <span className="max-w-[140px] truncate">{category}</span>
    </div>
  );
};

export const MultiLogStamps: React.FC<{
  items: Array<{ amount: number; category: string; type?: "expense" | "income" }>;
  currency?: string;
}> = ({ items, currency = "INR" }) => {
  return (
    <div className="flex flex-wrap gap-2.5 my-2">
      {items.map((item, idx) => (
        <LogStamp
          key={idx}
          amount={item.amount}
          category={item.category}
          type={item.type || "expense"}
          currency={currency}
          delayMs={idx * 85}
          rotationDeg={-2 - (idx % 3)}
        />
      ))}
    </div>
  );
};
