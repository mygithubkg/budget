"use client";

import React, { useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useCategories } from "@/hooks/useCategories";
import { useQueryClient } from "@tanstack/react-query";
import {
  UploadCloud,
  FileSpreadsheet,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Search,
  CheckSquare,
  Square,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Check,
  Sparkles,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { toast } from "sonner";
import { ImportParseResult, ImportPreviewItem } from "@/types";

export const dynamic = "force-dynamic";

export default function ImportPage() {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const currency = userProfile?.currency || "INR";

  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [mode, setMode] = useState<"upload" | "review">("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [parseResult, setParseResult] = useState<ImportParseResult | null>(null);
  const [items, setItems] = useState<ImportPreviewItem[]>([]);

  // Filtering & Pagination
  const [filterTab, setFilterTab] = useState<
    "all" | "selected" | "duplicates" | "expense" | "income"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [bulkCategory, setBulkCategory] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const categoryNames = useMemo(() => {
    const defaultList = [
      "Food & Dining",
      "Groceries",
      "Transport",
      "Utilities",
      "Shopping",
      "Entertainment",
      "Healthcare",
      "Salary",
      "Investment",
      "General",
    ];
    if (!categories || categories.length === 0) return defaultList;
    const names = categories.map((c) => c.name);
    return Array.from(new Set([...names, ...defaultList]));
  }, [categories]);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["xlsx", "xls", "csv", "docx"].includes(ext || "")) {
      toast.error(
        "Unsupported format. Please upload an Excel (.xlsx, .xls), CSV (.csv), or Word (.docx) file."
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File is too large. Maximum size is 10MB.");
      return;
    }

    setIsProcessing(true);
    setProcessingStage("Uploading & reading file...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const token = user ? await user.getIdToken() : "";

      setProcessingStage(
        ext === "docx"
          ? "Reading Word document & extracting expenses..."
          : "Detecting columns & categorizing transactions..."
      );

      const res = await fetch("/api/import/parse", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to process import file");
      }

      setParseResult(data);
      setItems(data.items || []);
      setMode("review");
      setPage(1);

      toast.success(
        `Found ${data.totalRowsFound} transactions (${data.duplicatesCount} possible duplicates flagged)`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to process file");
    } finally {
      setIsProcessing(false);
      setProcessingStage("");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Row Updates
  const toggleItemSelect = (tempId: string) => {
    setItems((prev) =>
      prev.map((i) => (i.tempId === tempId ? { ...i, selected: !i.selected } : i))
    );
  };

  const updateItemCategory = (tempId: string, category: string) => {
    setItems((prev) =>
      prev.map((i) => (i.tempId === tempId ? { ...i, category } : i))
    );
  };

  const updateItemDescription = (tempId: string, description: string) => {
    setItems((prev) =>
      prev.map((i) => (i.tempId === tempId ? { ...i, description } : i))
    );
  };

  const updateItemDate = (tempId: string, date: string) => {
    setItems((prev) =>
      prev.map((i) => (i.tempId === tempId ? { ...i, date } : i))
    );
  };

  // Bulk actions
  const selectAll = () => {
    setItems((prev) => prev.map((i) => ({ ...i, selected: true })));
  };

  const deselectAll = () => {
    setItems((prev) => prev.map((i) => ({ ...i, selected: false })));
  };

  const selectNonDuplicatesOnly = () => {
    setItems((prev) => prev.map((i) => ({ ...i, selected: !i.isDuplicate })));
    toast.success("Deselected all possible duplicates.");
  };

  const applyBulkCategory = () => {
    if (!bulkCategory) {
      toast.error("Please select a category to apply.");
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.selected ? { ...i, category: bulkCategory } : i))
    );
    toast.success(`Updated category for selected transactions.`);
  };

  // Filtered & Paginated items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTab === "selected" && !item.selected) return false;
      if (filterTab === "duplicates" && !item.isDuplicate) return false;
      if (filterTab === "expense" && item.type !== "expense") return false;
      if (filterTab === "income" && item.type !== "income") return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const descMatch = item.description.toLowerCase().includes(q);
        const catMatch = item.category.toLowerCase().includes(q);
        const amtMatch = String(item.amount).includes(q);
        const dateMatch = item.date.includes(q);
        if (!descMatch && !catMatch && !amtMatch && !dateMatch) return false;
      }

      return true;
    });
  }, [items, filterTab, searchQuery]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, pageSize]);

  const selectedItems = useMemo(() => items.filter((i) => i.selected), [items]);
  const totalSelectedExpense = useMemo(
    () =>
      selectedItems
        .filter((i) => i.type === "expense")
        .reduce((sum, i) => sum + i.amount, 0),
    [selectedItems]
  );
  const totalSelectedIncome = useMemo(
    () =>
      selectedItems
        .filter((i) => i.type === "income")
        .reduce((sum, i) => sum + i.amount, 0),
    [selectedItems]
  );

  // Commit Import
  const handleConfirmImport = async () => {
    if (selectedItems.length === 0) {
      toast.error("No transactions are selected to import.");
      return;
    }

    setIsImporting(true);
    try {
      const token = user ? await user.getIdToken() : "";
      const res = await fetch("/api/import/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: selectedItems,
          fileName: parseResult?.fileName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save imported transactions");
      }

      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      await queryClient.invalidateQueries({ queryKey: ["analysis"] });
      await queryClient.invalidateQueries({ queryKey: ["friends"] });

      toast.success(
        `Saved ${data.importedCount} transactions to your account!`
      );
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.message || "Failed to save imported transactions");
      setIsImporting(false);
    }
  };

  const handleResetUpload = () => {
    setMode("upload");
    setParseResult(null);
    setItems([]);
  };

  const activeStep = isImporting ? 3 : mode === "review" ? 2 : 1;

  return (
    <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 pb-24 max-w-6xl mx-auto text-foreground">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-accent/25 bg-accent-soft text-accent font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Import Tool</span>
          </span>
          <span className="text-[11px] font-mono text-foreground-muted">
            Smart File Import
          </span>
        </div>

        {mode === "review" && (
          <button
            type="button"
            onClick={handleResetUpload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-3.5 h-9 text-xs font-mono font-semibold text-foreground transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Upload Another File</span>
          </button>
        )}
      </div>

      {/* 3-Step Guided Progress Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { step: 1, title: "1. Upload File", subtitle: "Excel, CSV, or Word" },
          { step: 2, title: "2. Review Rows", subtitle: "Edit & skip duplicates" },
          { step: 3, title: "3. Save", subtitle: "Add to transactions" },
        ].map((s) => {
          const isCurrent = activeStep === s.step;
          const isDone = activeStep > s.step;
          return (
            <div
              key={s.step}
              className={`tab-card-3d px-3.5 py-2.5 ${
                isCurrent ? "tab-card-3d-active" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                  {s.title}
                </span>
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-positive shrink-0" />}
              </div>
              <p className="text-[11px] text-foreground-muted truncate mt-0.5">
                {s.subtitle}
              </p>
            </div>
          );
        })}
      </div>

      {/* Step 1: Upload State */}
      {mode === "upload" && (
        <div className="space-y-5">
          {isProcessing ? (
            <div className="rounded-2xl border border-border bg-surface p-10 sm:p-12 text-center space-y-4 card-shadow">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-medium text-foreground">
                  Reading Your File
                </h3>
                <p className="text-xs font-mono text-accent">{processingStage}</p>
              </div>
              <p className="text-xs text-foreground-muted max-w-md mx-auto">
                Detecting columns, matching categories, and checking for duplicates. Your uploaded file is processed securely in memory and not stored.
              </p>
            </div>
          ) : (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative rounded-2xl border-2 border-dashed transition-all p-7 sm:p-12 text-center bg-surface card-shadow ${
                dragActive
                  ? "border-accent bg-accent-soft/40"
                  : "border-border hover:border-accent/50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.docx"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent mb-4">
                <UploadCloud className="h-7 w-7" />
              </div>

              <h2 className="font-display text-lg font-medium text-foreground mb-1.5">
                Drag and drop your bank statement or notes file
              </h2>
              <p className="text-xs text-foreground-muted mb-6 max-w-md mx-auto leading-relaxed">
                Supports Excel (<strong className="text-foreground">.xlsx, .xls</strong>), CSV (<strong className="text-foreground">.csv</strong>), and Word expense notes (<strong className="text-foreground">.docx</strong>) up to 10MB.
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 h-11 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs transition-all cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Choose File from Device</span>
              </button>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-6 border-t border-border text-left">
                <div className="rounded-xl border border-border p-4 bg-surface-subtle/50 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <FileSpreadsheet className="h-4 w-4 text-positive shrink-0" />
                    <span>Spreadsheets (.xlsx, .xls, .csv)</span>
                  </div>
                  <p className="text-[11px] text-foreground-muted leading-relaxed">
                    Automatically finds date, description, and debit/credit columns and assigns spending categories.
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4 bg-surface-subtle/50 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <FileText className="h-4 w-4 text-accent shrink-0" />
                    <span>Word Notes (.docx)</span>
                  </div>
                  <p className="text-[11px] text-foreground-muted leading-relaxed">
                    Extracts written expenses from notes or diaries—including shared friend splits.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Review State */}
      {mode === "review" && parseResult && (
        <div className="space-y-5">
          {/* Duplicate Warning Banner */}
          {parseResult.duplicatesCount > 0 && (
            <div className="rounded-2xl border border-warning/35 bg-warning-soft/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">
                    {parseResult.duplicatesCount} possible duplicate{parseResult.duplicatesCount > 1 ? "s" : ""} found
                  </p>
                  <p className="text-foreground-muted mt-0.5">
                    Matching date and amount transactions already exist in your account. Review or skip all duplicates in one click.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={selectNonDuplicatesOnly}
                className="shrink-0 px-3.5 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                Skip All Duplicates
              </button>
            </div>
          )}

          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
                Rows Found
              </span>
              <p className="font-mono text-xl font-bold text-foreground">
                {parseResult.totalRowsFound}
              </p>
              <span className="text-[11px] font-mono text-foreground-muted truncate block">
                {parseResult.fileName}
              </span>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
                Ready to Save
              </span>
              <p className="font-mono text-xl font-bold text-positive">
                {selectedItems.length}
              </p>
              <span className="text-[11px] font-mono text-foreground-muted">
                {((selectedItems.length / (items.length || 1)) * 100).toFixed(0)}% selected
              </span>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
                Duplicates
              </span>
              <p
                className={`font-mono text-xl font-bold ${
                  parseResult.duplicatesCount > 0 ? "text-warning" : "text-foreground"
                }`}
              >
                {parseResult.duplicatesCount}
              </p>
              <span className="text-[11px] font-mono text-foreground-muted">
                Unchecked by default
              </span>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
                Selected Total
              </span>
              <p className="font-mono text-xl font-bold text-negative truncate">
                {formatCurrency(totalSelectedExpense, currency)}
              </p>
              <span className="text-[11px] font-mono text-positive block truncate">
                Income: {formatCurrency(totalSelectedIncome, currency)}
              </span>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="rounded-2xl border border-border bg-surface p-4 card-shadow space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-subtle rounded-xl border border-border text-xs font-mono">
                {[
                  { id: "all" as const, label: `All (${items.length})` },
                  { id: "selected" as const, label: `Selected (${selectedItems.length})` },
                  ...(parseResult.duplicatesCount > 0
                    ? [{ id: "duplicates" as const, label: `Duplicates (${parseResult.duplicatesCount})` }]
                    : []),
                  { id: "expense" as const, label: "Expenses" },
                  { id: "income" as const, label: "Income" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setFilterTab(t.id);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      filterTab === t.id
                        ? "bg-surface text-foreground font-semibold shadow-xs"
                        : "text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Search Box */}
              <div className="relative min-w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-subtle" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search description, category..."
                  className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-subtle focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Selection Shortcuts & Bulk Category */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-border text-xs font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-border bg-surface-subtle/60 text-foreground hover:bg-surface-subtle cursor-pointer"
                >
                  <CheckSquare className="h-3.5 w-3.5 text-accent" />
                  <span>Select All</span>
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-border bg-surface-subtle/60 text-foreground hover:bg-surface-subtle cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 text-foreground-muted" />
                  <span>Deselect All</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-foreground-muted text-[11px]">Set Category:</span>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="h-8 rounded-lg border border-border bg-surface-subtle/60 px-2.5 text-xs font-mono text-foreground focus:border-accent focus:outline-none"
                >
                  <option value="">Choose category...</option>
                  {categoryNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={applyBulkCategory}
                  disabled={!bulkCategory || selectedItems.length === 0}
                  className="h-8 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40 cursor-pointer"
                >
                  Apply to {selectedItems.length}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Card List (<md) */}
          <div className="md:hidden space-y-2.5">
            {paginatedItems.length === 0 ? (
              <div className="rounded-2xl border border-border bg-surface p-8 text-center text-xs font-mono text-foreground-muted">
                No transactions match this filter.
              </div>
            ) : (
              paginatedItems.map((item) => (
                <div
                  key={item.tempId}
                  className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                    item.selected
                      ? "border-border bg-surface"
                      : "border-border/60 bg-surface-subtle/50 opacity-70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => toggleItemSelect(item.tempId)}
                        className="mt-1 h-4 w-4 rounded border-border accent-accent"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItemDescription(item.tempId, e.target.value)}
                          className="w-full bg-transparent text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-accent rounded px-1 -ml-1"
                        />
                        <div className="flex items-center gap-2 text-[11px] font-mono text-foreground-muted">
                          <span>{item.date}</span>
                          {item.isDuplicate && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-warning-soft text-warning font-semibold">
                              <AlertTriangle className="h-3 w-3" />
                              Duplicate
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                    <span
                      className={`font-mono text-sm font-bold shrink-0 tabular-nums ${
                        item.type === "income" ? "text-positive" : "text-foreground"
                      }`}
                    >
                      {item.type === "income" ? "+" : "-"}
                      {formatCurrency(item.amount, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <select
                      value={item.category}
                      onChange={(e) => updateItemCategory(item.tempId, e.target.value)}
                      className="flex-1 h-8 rounded-lg border border-border bg-surface-subtle/60 px-2.5 text-xs font-mono text-foreground focus:outline-none"
                    >
                      {categoryNames.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <span
                      className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold uppercase ${
                        item.type === "income"
                          ? "bg-positive-soft text-positive"
                          : "bg-negative-soft text-negative"
                      }`}
                    >
                      {item.type}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Transactions Table (>=md) */}
          <div className="hidden md:block rounded-2xl border border-border bg-surface card-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-[11px] font-mono uppercase tracking-wider text-foreground-muted">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          paginatedItems.length > 0 &&
                          paginatedItems.every((i) => i.selected)
                        }
                        onChange={(e) => {
                          const check = e.target.checked;
                          const ids = new Set(paginatedItems.map((p) => p.tempId));
                          setItems((prev) =>
                            prev.map((i) =>
                              ids.has(i.tempId) ? { ...i, selected: check } : i
                            )
                          );
                        }}
                        className="rounded border-border accent-accent cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 w-32">Date</th>
                    <th className="py-3 px-3">Description</th>
                    <th className="py-3 px-3 w-24">Type</th>
                    <th className="py-3 px-3 w-44">Category</th>
                    <th className="py-3 px-3 w-28 text-right">Amount</th>
                    <th className="py-3 px-3 w-28">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs">
                  {paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-foreground-muted font-mono text-xs">
                        No transactions match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((item) => (
                      <tr
                        key={item.tempId}
                        className={`transition-colors ${
                          item.selected
                            ? "bg-surface hover:bg-surface-subtle/50"
                            : "bg-surface-subtle/30 opacity-60 hover:opacity-100"
                        } ${item.isDuplicate ? "bg-warning-soft/20" : ""}`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() => toggleItemSelect(item.tempId)}
                            className="rounded border-border accent-accent cursor-pointer"
                          />
                        </td>

                        <td className="py-2.5 px-3 font-mono text-[11px] text-foreground whitespace-nowrap">
                          <input
                            type="date"
                            value={item.date}
                            onChange={(e) => updateItemDate(item.tempId, e.target.value)}
                            className="bg-transparent border-0 font-mono text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-accent rounded px-1 -ml-1"
                          />
                        </td>

                        <td className="py-2.5 px-3 font-medium text-foreground max-w-xs sm:max-w-md">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) =>
                              updateItemDescription(item.tempId, e.target.value)
                            }
                            className="w-full bg-transparent border-0 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent rounded px-1 -ml-1 truncate"
                          />
                          {item.splits && item.splits.length > 0 && (
                            <span className="block text-[10px] font-mono text-accent mt-0.5">
                              Split with: {item.splits.map((s) => s.friendName).join(", ")}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                              item.type === "income"
                                ? "bg-positive-soft text-positive"
                                : "bg-negative-soft text-negative"
                            }`}
                          >
                            {item.type}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              updateItemCategory(item.tempId, e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-surface-subtle/60 px-2 py-1 text-xs font-mono text-foreground focus:border-accent focus:outline-none"
                          >
                            {categoryNames.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap tabular-nums ${
                            item.type === "income" ? "text-positive" : "text-foreground"
                          }`}
                        >
                          {item.type === "income" ? "+" : "-"}
                          {formatCurrency(item.amount, currency)}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {item.isDuplicate ? (
                            <span
                              title={item.duplicateReason}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-soft text-warning font-mono text-[10px] font-semibold cursor-help"
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>Duplicate</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-foreground-muted">
                              <Check className="h-3 w-3 text-positive" />
                              <span>New</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Footer */}
          <div className="rounded-2xl border border-border bg-surface flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 text-xs font-mono text-foreground-muted">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-border bg-surface-subtle px-2 py-1 text-xs font-mono text-foreground"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span>
                Showing {filteredItems.length === 0 ? 0 : (page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, filteredItems.length)} of{" "}
                {filteredItems.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-border bg-surface-subtle text-foreground disabled:opacity-40 hover:bg-surface cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-border bg-surface-subtle text-foreground disabled:opacity-40 hover:bg-surface cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="sticky bottom-4 z-20 rounded-2xl border border-border bg-surface/95 backdrop-blur-md p-4 card-shadow flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-foreground-muted">Ready to save:</span>
              <strong className="text-foreground font-semibold">
                {selectedItems.length} transactions
              </strong>
              <span className="text-foreground-muted">
                (Expenses: {formatCurrency(totalSelectedExpense, currency)})
              </span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleResetUpload}
                disabled={isImporting}
                className="h-10 px-4 rounded-xl border border-border bg-surface-subtle text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50 cursor-pointer"
              >
                Discard
              </button>

              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={selectedItems.length === 0 || isImporting}
                className="h-10 inline-flex items-center gap-2 rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs disabled:opacity-50 transition-all cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving Transactions...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Save {selectedItems.length} Transactions</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
