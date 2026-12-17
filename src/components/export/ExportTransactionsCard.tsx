"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { format, startOfMonth, subDays, subMonths, endOfMonth } from "date-fns";
import {
  Download,
  FileText,
  FileSpreadsheet,
  FileType,
  Loader2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchEarliestTransactionDate,
  fetchAllUserTransactions,
  prepareExportData,
} from "@/lib/export/exportData";
import {
  exportToCSV,
  exportToExcel,
  exportToPDF,
} from "@/lib/export/exportGenerators";

type ExportFormat = "csv" | "xlsx" | "pdf";

export function ExportTransactionsCard() {
  const { user, userProfile } = useAuth();
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const [fromDate, setFromDate] = useState<string>(
    format(startOfMonth(new Date()), "yyyy-MM-dd")
  );
  const [toDate, setToDate] = useState<string>(todayStr);
  const [minSelectableDate, setMinSelectableDate] = useState<string>("2020-01-01");
  const [formatType, setFormatType] = useState<ExportFormat>("csv");

  const [isLoadingEarliest, setIsLoadingEarliest] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Initialize earliest transaction date for optimal "From" bounding
  useEffect(() => {
    let isMounted = true;
    async function loadBounds() {
      if (!user?.uid) return;
      try {
        setIsLoadingEarliest(true);
        const earliest = await fetchEarliestTransactionDate(user.uid);
        if (earliest && isMounted) {
          const earliestStr = format(earliest, "yyyy-MM-dd");
          setMinSelectableDate(earliestStr);
          setFromDate(earliestStr);
        }
      } catch (err) {
        console.warn("Could not retrieve earliest date:", err);
      } finally {
        if (isMounted) setIsLoadingEarliest(false);
      }
    }
    loadBounds();
    return () => {
      isMounted = false;
    };
  }, [user?.uid]);

  // Validation rules
  const isFromAfterTo = Boolean(fromDate && toDate && fromDate > toDate);
  const isFutureTo = Boolean(toDate && toDate > todayStr);
  const isFutureFrom = Boolean(fromDate && fromDate > todayStr);
  const isRangeInvalid = isFromAfterTo || isFutureTo || isFutureFrom || !fromDate || !toDate;

  const handleExport = async () => {
    if (!user?.uid) {
      toast.error("Please sign in to export transactions.");
      return;
    }

    if (isRangeInvalid) {
      if (isFromAfterTo) {
        toast.error("'From' date cannot be after 'To' date.");
      } else if (isFutureTo || isFutureFrom) {
        toast.error("Future dates cannot be exported.");
      }
      return;
    }

    try {
      setIsExporting(true);

      const allTx = await fetchAllUserTransactions(user.uid);
      const currency = userProfile?.currency || "INR";
      const fromObj = new Date(`${fromDate}T00:00:00`);
      const toObj = new Date(`${toDate}T23:59:59.999`);

      const exportData = prepareExportData(allTx, fromObj, toObj, currency);

      if (exportData.csvExcelRows.length === 0) {
        toast.info("No transactions found for this range.");
        return;
      }

      if (formatType === "csv") {
        exportToCSV(
          exportData.csvExcelRows,
          exportData.fromDateStr,
          exportData.toDateStr
        );
        toast.success(
          `Exported ${exportData.csvExcelRows.length} transactions as CSV`
        );
      } else if (formatType === "xlsx") {
        exportToExcel(
          exportData.csvExcelRows,
          exportData.fromDateStr,
          exportData.toDateStr
        );
        toast.success(
          `Exported ${exportData.csvExcelRows.length} transactions as Excel (.xlsx)`
        );
      } else if (formatType === "pdf") {
        exportToPDF(exportData);
        toast.success(
          `Exported ${exportData.csvExcelRows.length} transactions as Landscape PDF Statement`
        );
      }
    } catch (err: any) {
      console.error("Export failed:", err);
      toast.error("Failed to generate export. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const applyDatePreset = (preset: "thisMonth" | "lastMonth" | "90d" | "all") => {
    const now = new Date();
    if (preset === "thisMonth") {
      const startStr = format(startOfMonth(now), "yyyy-MM-dd");
      setFromDate(startStr < minSelectableDate ? minSelectableDate : startStr);
      setToDate(todayStr);
    } else if (preset === "lastMonth") {
      const prev = subMonths(now, 1);
      const startStr = format(startOfMonth(prev), "yyyy-MM-dd");
      const endStr = format(endOfMonth(prev), "yyyy-MM-dd");
      setFromDate(startStr < minSelectableDate ? minSelectableDate : startStr);
      setToDate(endStr > todayStr ? todayStr : endStr);
    } else if (preset === "90d") {
      const startStr = format(subDays(now, 89), "yyyy-MM-dd");
      setFromDate(startStr < minSelectableDate ? minSelectableDate : startStr);
      setToDate(todayStr);
    } else {
      setFromDate(minSelectableDate);
      setToDate(todayStr);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Download className="h-4 w-4 text-accent" />
          <h2 className="font-display text-lg font-medium text-foreground">
            Download Transactions
          </h2>
        </div>
        <span className="text-[11px] font-mono text-foreground-muted px-2.5 py-1 border border-border rounded-full bg-surface-subtle">
          Created privately on your device
        </span>
      </div>

      <p className="text-xs text-foreground-muted leading-relaxed">
        Export any date range as a CSV spreadsheet, Excel (.xlsx) workbook, or printable PDF statement with your running balance included.
      </p>

      {/* Quick Date Range Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-mono text-foreground-muted mr-1">Quick range:</span>
        {[
          { id: "thisMonth" as const, label: "This Month" },
          { id: "lastMonth" as const, label: "Last Month" },
          { id: "90d" as const, label: "90 Days" },
          { id: "all" as const, label: "All Time" },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={isExporting}
            onClick={() => applyDatePreset(p.id)}
            className="px-3 py-1.5 rounded-lg border border-border bg-surface-subtle/60 hover:bg-surface-subtle hover:border-accent/40 text-xs font-mono text-foreground transition-colors cursor-pointer disabled:opacity-50"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Date Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* From Date */}
        <div className="space-y-1">
          <label className="text-xs font-mono font-semibold text-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-foreground-muted" />
            <span>From Date</span>
            {isLoadingEarliest && (
              <Loader2 className="h-3 w-3 animate-spin text-accent" />
            )}
          </label>
          <input
            type="date"
            value={fromDate}
            min={minSelectableDate}
            max={todayStr}
            onChange={(e) => setFromDate(e.target.value)}
            disabled={isExporting}
            className="w-full h-10 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none transition-colors"
          />
          <span className="text-[10px] font-mono text-foreground-muted block">
            Earliest transaction: {minSelectableDate}
          </span>
        </div>

        {/* To Date */}
        <div className="space-y-1">
          <label className="text-xs font-mono font-semibold text-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-foreground-muted" />
            <span>To Date</span>
          </label>
          <input
            type="date"
            value={toDate}
            min={minSelectableDate}
            max={todayStr}
            onChange={(e) => setToDate(e.target.value)}
            disabled={isExporting}
            className="w-full h-10 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none transition-colors"
          />
          <span className="text-[10px] font-mono text-foreground-muted block">
            Up to today ({todayStr})
          </span>
        </div>
      </div>

      {/* Range Validation Warnings */}
      {isFromAfterTo && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-negative-soft border border-negative/30 text-negative text-xs font-mono">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Invalid date range: &quot;From&quot; date cannot be later than &quot;To&quot; date.</span>
        </div>
      )}

      {isFutureTo && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-negative-soft border border-negative/30 text-negative text-xs font-mono">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Future dates cannot be included in exports.</span>
        </div>
      )}

      {/* Format Selector (3D Cards) */}
      <div className="space-y-2 pt-1">
        <label className="text-xs font-mono font-semibold text-foreground block">
          File Format
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* CSV */}
          <button
            type="button"
            onClick={() => setFormatType("csv")}
            disabled={isExporting}
            className={`tab-card-3d flex flex-col items-start p-3.5 text-left cursor-pointer ${
              formatType === "csv" ? "tab-card-3d-active" : ""
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1.5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                <span className="font-semibold text-xs text-foreground">
                  CSV (.csv)
                </span>
              </div>
              {formatType === "csv" && (
                <CheckCircle2 className="h-4 w-4 text-accent" />
              )}
            </div>
            <p className="text-[11px] text-foreground-muted leading-snug">
              Universal table format for Google Sheets, Numbers, or backups.
            </p>
          </button>

          {/* Excel */}
          <button
            type="button"
            onClick={() => setFormatType("xlsx")}
            disabled={isExporting}
            className={`tab-card-3d flex flex-col items-start p-3.5 text-left cursor-pointer ${
              formatType === "xlsx" ? "tab-card-3d-active" : ""
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1.5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-positive" />
                <span className="font-semibold text-xs text-foreground">
                  Excel (.xlsx)
                </span>
              </div>
              {formatType === "xlsx" && (
                <CheckCircle2 className="h-4 w-4 text-accent" />
              )}
            </div>
            <p className="text-[11px] text-foreground-muted leading-snug">
              Formatted Microsoft Excel workbook ready to edit and filter.
            </p>
          </button>

          {/* PDF */}
          <button
            type="button"
            onClick={() => setFormatType("pdf")}
            disabled={isExporting}
            className={`tab-card-3d flex flex-col items-start p-3.5 text-left cursor-pointer ${
              formatType === "pdf" ? "tab-card-3d-active" : ""
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1.5">
              <div className="flex items-center gap-2">
                <FileType className="h-4 w-4 text-negative" />
                <span className="font-semibold text-xs text-foreground">
                  PDF Statement
                </span>
              </div>
              {formatType === "pdf" && (
                <CheckCircle2 className="h-4 w-4 text-accent" />
              )}
            </div>
            <p className="text-[11px] text-foreground-muted leading-snug">
              Clean printable report with totals summary and running balance.
            </p>
          </button>
        </div>
      </div>

      {/* Export Action Button */}
      <div className="pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-border">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-foreground-muted">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Includes opening and running balance before your start date.</span>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={isRangeInvalid || isExporting}
          className="w-full sm:w-auto h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Preparing File...</span>
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>Download {formatType.toUpperCase()}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
