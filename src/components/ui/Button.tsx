import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "ghost"
    | "success"
    | "danger"
    | "teal";
  size?: "sm" | "md" | "lg" | "icon";
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active border border-transparent",
  secondary:
    "bg-surface text-ink-primary border border-line hover:border-line-strong hover:bg-surface-hover",
  ghost:
    "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-surface-hover border border-transparent",
  success:
    "bg-status-success-bg text-status-success-text border border-status-success-border hover:brightness-[0.97]",
  danger:
    "bg-status-error-bg text-status-error-text border border-status-error-border hover:brightness-[0.97]",
  teal: "bg-accent-teal text-white border border-transparent hover:brightness-95",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 select-none",
          "focus-visible:outline-none focus-visible:shadow-focus",
          "disabled:pointer-events-none disabled:opacity-50 disabled:text-ink-disabled",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
