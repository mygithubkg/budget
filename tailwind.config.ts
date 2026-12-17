import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // ── Unified Editorial Swiss Ledger Semantic Tokens ──
        background: "var(--background)",
        foreground: "var(--foreground)",
        "foreground-muted": "var(--foreground-muted)",
        "foreground-subtle": "var(--foreground-subtle)",

        surface: {
          DEFAULT: "var(--surface)",
          subtle: "var(--surface-subtle)",
          hover: "var(--surface-hover)",
        },
        "surface-dim": "var(--surface-subtle)",
        "surface-container-lowest": "var(--surface)",
        "surface-container-low": "var(--surface-subtle)",
        "surface-container": "var(--surface)",
        "surface-container-high": "var(--surface-subtle)",
        "surface-container-highest": "var(--surface-hover)",
        "surface-variant": "var(--border)",
        "surface-bright": "var(--surface)",
        outline: "var(--border-strong)",
        "outline-variant": "var(--border)",
        "on-surface": "var(--foreground)",
        "on-surface-variant": "var(--foreground-muted)",

        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
          soft: "var(--primary-soft)",
          container: "var(--primary-soft)",
          inverse: "var(--md-inverse-primary)",
        },
        "on-primary": "var(--primary-foreground)",
        "primary-container": "var(--primary-soft)",
        "on-primary-container": "var(--primary)",
        "inverse-primary": "var(--md-inverse-primary)",

        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
          soft: "var(--accent-soft)",
        },

        secondary: {
          DEFAULT: "var(--surface-subtle)",
          foreground: "var(--foreground)",
          container: "var(--accent-soft)",
        },
        "on-secondary": "var(--accent-foreground)",
        "secondary-container": "var(--accent-soft)",
        "on-secondary-container": "var(--md-on-secondary-container)",

        tertiary: {
          DEFAULT: "var(--positive)",
          container: "var(--positive-soft)",
        },
        "on-tertiary": "var(--md-on-tertiary)",
        "tertiary-container": "var(--positive-soft)",
        "on-tertiary-container": "var(--md-on-tertiary-container)",
        "on-tertiary-fixed": "var(--positive)",

        positive: {
          DEFAULT: "var(--positive)",
          soft: "var(--positive-soft)",
        },
        negative: {
          DEFAULT: "var(--negative)",
          soft: "var(--negative-soft)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          soft: "var(--warning-soft)",
        },
        info: {
          DEFAULT: "var(--info)",
          soft: "var(--info-soft)",
        },

        error: {
          DEFAULT: "var(--negative)",
          container: "var(--negative-soft)",
        },
        "on-error": "#FFFFFF",
        "error-container": "var(--negative-soft)",
        "on-error-container": "var(--md-on-error-container)",

        destructive: {
          DEFAULT: "var(--negative)",
          foreground: "#FFFFFF",
        },

        card: {
          DEFAULT: "var(--surface)",
          foreground: "var(--foreground)",
        },
        popover: {
          DEFAULT: "var(--surface)",
          foreground: "var(--foreground)",
        },
        muted: {
          DEFAULT: "var(--surface-subtle)",
          foreground: "var(--foreground-muted)",
        },

        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        input: "var(--border)",
        ring: "var(--ring)",

        // ── Legacy Compatibility Token Bridges ──
        "paper-bg": "var(--background)",
        "card-bg": "var(--surface)",
        "ink-text": "var(--foreground)",
        "muted-text": "var(--foreground-muted)",
        "stamp-red": "var(--negative)",
        "thrive-green": "var(--positive)",
        "fiber-line": "var(--border)",

        mobile: {
          page: "var(--background)",
          card: "var(--surface)",
          "card-elevated": "var(--surface-subtle)",
          primary: "var(--foreground)",
          secondary: "var(--foreground-muted)",
          muted: "var(--foreground-subtle)",
          green: "var(--positive)",
          red: "var(--negative)",
          border: "var(--border)",
        },

        md: {
          surface: "var(--background)",
          "surface-dim": "var(--surface-subtle)",
          "surface-container-lowest": "var(--surface)",
          "surface-container-low": "var(--surface-subtle)",
          "surface-container": "var(--surface)",
          "surface-container-high": "var(--surface-subtle)",
          "surface-container-highest": "var(--surface-hover)",
          "surface-variant": "var(--border)",
          "surface-bright": "var(--surface)",
          outline: "var(--border-strong)",
          "outline-variant": "var(--border)",
          "on-surface": "var(--foreground)",
          "on-surface-variant": "var(--foreground-muted)",
          primary: "var(--primary)",
          "on-primary": "var(--primary-foreground)",
          "primary-container": "var(--primary-soft)",
          "on-primary-container": "var(--primary)",
          "inverse-primary": "var(--md-inverse-primary)",
          secondary: "var(--accent)",
          "on-secondary": "var(--accent-foreground)",
          "secondary-container": "var(--accent-soft)",
          "on-secondary-container": "var(--md-on-secondary-container)",
          tertiary: "var(--positive)",
          "on-tertiary": "var(--md-on-tertiary)",
          "tertiary-container": "var(--positive-soft)",
          "on-tertiary-container": "var(--md-on-tertiary-container)",
          "on-tertiary-fixed": "var(--positive)",
          error: "var(--negative)",
          "on-error": "#FFFFFF",
          "error-container": "var(--negative-soft)",
          "on-error-container": "var(--md-on-error-container)",
        },

        // ── Unified 8-hue Categorical Palette ──
        category: {
          food: "#D9483B",
          groceries: "#15803D",
          travel: "#2563EB",
          rent: "#B45309",
          utilities: "#475569",
          entertainment: "#7C3AED",
          shopping: "#DB2777",
          health: "#0D9488",
        },
      },

      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        inter: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        "mono-amount": ["var(--font-mono)", "ui-monospace", "monospace"],
        "jetbrains-mono": ["var(--font-mono)", "ui-monospace", "monospace"],
      },

      borderRadius: {
        DEFAULT: "12px",
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "14px",
        "2xl": "16px",
        "3xl": "20px",
      },

      boxShadow: {
        card: "var(--card-shadow)",
        stamp: "var(--stamp-shadow)",
        xs: "0 1px 2px rgba(22, 22, 21, 0.05)",
      },

      keyframes: {
        "stamp-in": {
          "0%": { transform: "scale(1.12) rotate(var(--stamp-deg, -3deg))", opacity: "0" },
          "70%": { transform: "scale(0.97) rotate(var(--stamp-deg, -3deg))", opacity: "1" },
          "100%": { transform: "scale(1.0) rotate(var(--stamp-deg, -3deg))", opacity: "1" },
        },
        "mic-pulse": {
          "0%": { transform: "scale(1.0)", opacity: "0.75" },
          "100%": { transform: "scale(1.35)", opacity: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        stamp: "stamp-in 0.22s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "mic-pulse": "mic-pulse 1.2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite",
        "fade-up": "fade-up 0.28s ease forwards",
      },
    },
  },
  plugins: [],
};

export default config;
