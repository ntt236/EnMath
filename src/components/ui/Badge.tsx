import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "teal" | "success" | "error" | "warning" | "info";
}

const badgeVariants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-surface-subtle text-ink-secondary border-line",
  primary: "bg-primary-soft text-primary border-primary/20",
  teal: "bg-accent-teal/10 text-accent-teal border-accent-teal/20",
  success: "bg-status-success-bg text-status-success-text border-status-success-border",
  error: "bg-status-error-bg text-status-error-text border-status-error-border",
  warning: "bg-status-warning-bg text-status-warning-text border-status-warning-border",
  info: "bg-status-info-bg text-status-info-text border-status-info-border",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
