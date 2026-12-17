"use client";

import React from "react";

/**
 * Low-overhead Editorial Swiss Ledger canvas background.
 * Replaces multi-orb blurred GPU layers with subtle paper/obsidian sheen.
 */
export function AmbientBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Light Mode: Warm Ivory Paper Canvas */}
      <div className="absolute inset-0 block dark:hidden bg-background ledger-canvas-light" />

      {/* Dark Mode: Obsidian Slate Canvas */}
      <div className="absolute inset-0 hidden dark:block bg-background ledger-canvas-dark" />

      {/* Subtle Ruled Grid Texture */}
      <div className="absolute inset-0 ledger-grid-subtle opacity-40 dark:opacity-30 pointer-events-none" />
    </div>
  );
}
