import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:
          "bg-brand-primary text-brand-ink font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-brand-hover active:scale-[0.98]",
        destructive:
          "border border-red-500/35 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/55 active:scale-[0.98]",
        outline:
          "border border-border-default bg-surface-card text-text-primary hover:border-border-hover hover:bg-surface-hover active:scale-[0.98]",
        secondary:
          "bg-surface-card text-text-secondary border border-border-subtle hover:bg-surface-hover hover:text-text-primary active:scale-[0.98]",
        ghost:
          "text-text-muted hover:bg-surface-card hover:text-text-primary",
        link:
          "text-text-accent underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3 text-[13px]",
        lg: "h-11 rounded-lg px-6 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
