import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
        ipa: [
          "var(--font-ipa)",
          "var(--font-inter)",
          "Segoe UI",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        canvas: "rgb(var(--bg-canvas) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--bg-surface) / <alpha-value>)",
          subtle: "rgb(var(--bg-surface-subtle) / <alpha-value>)",
          hover: "rgb(var(--bg-surface-hover) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
          active: "rgb(var(--color-primary-active) / <alpha-value>)",
          foreground: "rgb(var(--color-primary-foreground) / <alpha-value>)",
          soft: "rgb(var(--color-primary-soft) / <alpha-value>)",
        },
        accent: {
          teal: "rgb(var(--color-accent-teal) / <alpha-value>)",
        },
        ink: {
          primary: "rgb(var(--text-primary) / <alpha-value>)",
          secondary: "rgb(var(--text-secondary) / <alpha-value>)",
          muted: "rgb(var(--text-muted) / <alpha-value>)",
          disabled: "rgb(var(--text-disabled) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--border-default) / <alpha-value>)",
          strong: "rgb(var(--border-strong) / <alpha-value>)",
          active: "rgb(var(--border-active) / <alpha-value>)",
        },
        status: {
          success: {
            bg: "rgb(var(--status-success-bg) / <alpha-value>)",
            border: "rgb(var(--status-success-border) / <alpha-value>)",
            text: "rgb(var(--status-success-text) / <alpha-value>)",
          },
          error: {
            bg: "rgb(var(--status-error-bg) / <alpha-value>)",
            border: "rgb(var(--status-error-border) / <alpha-value>)",
            text: "rgb(var(--status-error-text) / <alpha-value>)",
          },
          warning: {
            bg: "rgb(var(--status-warning-bg) / <alpha-value>)",
            border: "rgb(var(--status-warning-border) / <alpha-value>)",
            text: "rgb(var(--status-warning-text) / <alpha-value>)",
          },
          info: {
            bg: "rgb(var(--status-info-bg) / <alpha-value>)",
            border: "rgb(var(--status-info-border) / <alpha-value>)",
            text: "rgb(var(--status-info-text) / <alpha-value>)",
          },
        },
      },
      boxShadow: {
        card: "var(--shadow-card)",
        focus: "0 0 0 3px var(--ring-focus)",
      },
      borderRadius: {
        card: "12px",
        flashcard: "16px",
      },
    },
  },
  plugins: [],
};

export default config;
