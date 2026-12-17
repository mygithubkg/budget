"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Cpu,
  Key,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { BYOK_MODEL_OPTIONS } from "@/lib/ai/constants";

export function AIProviderCard() {
  const { getIdToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSet, setIsSet] = useState(false);
  const [currentProvider, setCurrentProvider] = useState<string | null>(null);
  const [currentModel, setCurrentModel] = useState<string | null>(null);
  const [last4, setLast4] = useState<string | null>(null);

  // Form state
  const [mode, setMode] = useState<"default" | "custom">("default");
  const [selectedProvider, setSelectedProvider] = useState<"groq" | "gemini" | "claude">("groq");
  const [selectedModel, setSelectedModel] = useState<string>("llama-3.3-70b-versatile");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      try {
        setLoading(true);
        const token = await getIdToken();
        if (!token) return;

        const res = await fetch("/api/settings/ai-provider", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setIsSet(!!data.isSet);
          if (data.isSet) {
            setCurrentProvider(data.provider);
            setCurrentModel(data.model);
            setLast4(data.last4);
            setMode("custom");
            setSelectedProvider(data.provider || "groq");
            setSelectedModel(data.model || BYOK_MODEL_OPTIONS.groq[0].id);
          } else {
            setMode("default");
          }
        }
      } catch (err) {
        console.error("Failed to load AI config:", err);
      } finally {
        setLoading(false);
      }
    }

    loadConfig();
  }, [getIdToken]);

  const handleProviderChange = (prov: "groq" | "gemini" | "claude") => {
    setSelectedProvider(prov);
    const defaultModel = BYOK_MODEL_OPTIONS[prov].find((m) => m.recommended)?.id || BYOK_MODEL_OPTIONS[prov][0].id;
    setSelectedModel(defaultModel);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "custom" && !apiKey.trim() && !isSet) {
      toast.error("Please enter a valid API key");
      return;
    }

    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) {
        toast.error("Authentication required");
        return;
      }

      const payload =
        mode === "default"
          ? { mode: "default" }
          : {
              mode: "custom",
              provider: selectedProvider,
              model: selectedModel,
              apiKey: apiKey.trim(),
            };

      const res = await fetch("/api/settings/ai-provider", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save AI configuration");
      }

      if (mode === "default") {
        setIsSet(false);
        setCurrentProvider(null);
        setCurrentModel(null);
        setLast4(null);
        setIsEditing(false);
        setApiKey("");
        toast.success("Switched to FinChat's default AI");
      } else {
        setIsSet(true);
        setCurrentProvider(data.provider);
        setCurrentModel(data.model);
        setLast4(data.last4);
        setIsEditing(false);
        setApiKey("");
        toast.success("Personal AI key saved and encrypted securely");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update AI settings");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) return;

      const res = await fetch("/api/settings/ai-provider", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mode: "default" }),
      });

      if (res.ok) {
        setIsSet(false);
        setCurrentProvider(null);
        setCurrentModel(null);
        setLast4(null);
        setMode("default");
        setIsEditing(false);
        setApiKey("");
        toast.success("Custom key removed. Reverted to FinChat default.");
      }
    } catch (err: any) {
      toast.error("Failed to remove key");
    } finally {
      setSaving(false);
    }
  };

  const getProviderPortalUrl = (prov: string) => {
    switch (prov) {
      case "groq":
        return "https://console.groq.com/keys";
      case "gemini":
        return "https://aistudio.google.com/app/apikey";
      case "claude":
        return "https://console.anthropic.com/settings/keys";
      default:
        return "#";
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-accent" />
          <h2 className="font-display text-lg font-medium text-foreground">
            AI Provider (Own API Key)
          </h2>
        </div>
        {isSet ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-positive border border-positive/30 bg-positive-soft px-2.5 py-0.5 rounded-full">
            <CheckCircle2 className="h-3.5 w-3.5" /> Custom Key Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-foreground-muted border border-border bg-surface-subtle px-2.5 py-0.5 rounded-full">
            FinChat Default
          </span>
        )}
      </div>

      <p className="text-xs text-foreground-muted leading-relaxed">
        Use your own API key from Groq, Google Gemini, or Anthropic Claude for AI Chat.
        Your key is encrypted on the server with AES-256-GCM and never shared.
      </p>

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs font-mono text-foreground-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          Loading AI settings...
        </div>
      ) : isSet && !isEditing ? (
        /* Configured State View */
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase font-mono text-foreground">
                  {currentProvider === "groq"
                    ? "Groq"
                    : currentProvider === "gemini"
                    ? "Google Gemini"
                    : "Anthropic Claude"}
                </span>
                <span className="text-[11px] font-mono text-foreground-muted px-2 py-0.5 border border-border rounded-md bg-surface">
                  {currentModel}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-foreground-muted">
                <Key className="h-3 w-3" />
                <span>••••••••••••{last4}</span>
                <span className="text-[11px] text-positive flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Encrypted
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-3.5 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                Change Key
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={saving}
                className="h-9 px-3 rounded-xl border border-negative/30 hover:border-negative text-negative hover:bg-negative-soft text-xs transition-colors cursor-pointer"
                title="Switch back to FinChat default"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Edit / Setup Form */
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* 3D Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode("default")}
              className={`tab-card-3d p-3.5 text-left cursor-pointer ${
                mode === "default" ? "tab-card-3d-active" : ""
              }`}
            >
              <div className="text-sm font-semibold text-foreground">FinChat Default</div>
              <div className="text-xs text-foreground-muted mt-0.5">
                Zero setup required. Ready out of the box.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("custom")}
              className={`tab-card-3d p-3.5 text-left cursor-pointer ${
                mode === "custom" ? "tab-card-3d-active" : ""
              }`}
            >
              <div className="text-sm font-semibold text-foreground">Custom API Key</div>
              <div className="text-xs text-foreground-muted mt-0.5">
                Use your own Groq, Gemini, or Claude key.
              </div>
            </button>
          </div>

          {mode === "custom" && (
            <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/50 p-4">
              {/* Provider Selection */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-foreground-muted block">
                  Choose Provider
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["groq", "gemini", "claude"] as const).map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => handleProviderChange(prov)}
                      className={`h-10 px-2.5 rounded-xl border text-xs font-mono font-semibold text-center transition-all cursor-pointer ${
                        selectedProvider === prov
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-surface text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      {prov === "gemini" ? "Google Gemini" : prov === "claude" ? "Claude" : "Groq"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Selection */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-foreground-muted block">
                  Select Model
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-surface px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none"
                >
                  {BYOK_MODEL_OPTIONS[selectedProvider].map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.recommended ? "(Recommended)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* API Key Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-mono uppercase text-foreground-muted">
                    API Key
                  </label>
                  <a
                    href={getProviderPortalUrl(selectedProvider)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-mono text-accent hover:underline flex items-center gap-1"
                  >
                    Get {selectedProvider.toUpperCase()} key <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showKey ? "text" : "password"}
                    placeholder={
                      selectedProvider === "groq"
                        ? "gsk_..."
                        : selectedProvider === "claude"
                        ? "sk-ant-..."
                        : "AIzaSy..."
                    }
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-surface px-3 pr-10 text-xs font-mono text-foreground placeholder:text-foreground-subtle focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground cursor-pointer"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-foreground-muted bg-surface p-3 rounded-xl border border-border">
                <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <span>
                  FinChat encrypts your key with AES-256-GCM before saving and uses it only when handling your AI requests.
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setMode(isSet ? "custom" : "default");
                }}
                className="px-4 h-10 rounded-xl border border-border bg-surface-subtle text-xs font-semibold text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 h-10 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {mode === "default" ? "Save & Use Default" : "Save Encrypted Key"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
