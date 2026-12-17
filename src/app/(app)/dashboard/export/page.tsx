"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ExportTransactionsCard } from "@/components/export/ExportTransactionsCard";

export const dynamic = "force-dynamic";

export default function ExportPage() {
    return (
        <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-4xl mx-auto text-foreground">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/dashboard/entries"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground-muted hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Transactions</span>
                </Link>

                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-foreground-muted px-2.5 py-1 rounded-full border border-border bg-surface">
                    <ShieldCheck className="h-3.5 w-3.5 text-positive" />
                    <span>Generated locally in browser</span>
                </span>
            </div>

            <ExportTransactionsCard />
        </div>
    );
}