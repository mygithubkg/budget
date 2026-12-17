"use client";

import React from "react";
import { Mic, MicOff } from "lucide-react";

interface VoiceInputButtonProps {
  isSupported: boolean;
  isListening: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function VoiceInputButton({
  isSupported,
  isListening,
  onToggle,
  disabled = false,
}: VoiceInputButtonProps) {
  if (!isSupported) {
    return null;
  }

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {isListening && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-xl border-2 border-accent bg-accent-soft animate-mic-pulse motion-reduce:hidden pointer-events-none"
        />
      )}

      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-label={isListening ? "Stop voice input" : "Start voice input"}
        title={isListening ? "Stop listening" : "Voice input"}
        className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition-colors transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
          isListening
            ? "border-accent bg-accent-soft text-accent shadow-xs"
            : "border-border bg-surface-subtle/60 text-foreground-muted hover:text-foreground hover:bg-surface-subtle hover:border-border-strong active:scale-95"
        }`}
      >
        {isListening ? (
          <MicOff className="h-4 w-4 text-accent animate-pulse motion-reduce:animate-none" />
        ) : (
          <Mic className="h-4 w-4 transition-transform hover:scale-105 motion-reduce:hover:scale-100" />
        )}
      </button>
    </div>
  );
}
