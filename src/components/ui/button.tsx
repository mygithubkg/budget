import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        destructive:
          "bg-negative text-white shadow-xs hover:bg-negative/90",
        outline:
          "border border-border bg-surface text-foreground hover:bg-surface-subtle hover:border-border-strong",
        secondary:
          "bg-surface-subtle text-foreground border border-border hover:bg-surface-hover",
        ghost: "text-foreground-muted hover:bg-surface-subtle hover:text-foreground",
        link: "text-foreground underline-offset-4 hover:underline",
        income:
          "bg-positive text-white shadow-xs hover:bg-positive/90 font-semibold",
        expense:
          "bg-negative text-white shadow-xs hover:bg-negative/90 font-semibold",
        accent:
          "bg-accent text-accent-foreground shadow-xs hover:bg-accent/90 font-semibold",
        gradient:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 font-semibold",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-6 text-sm font-semibold",
        icon: "h-10 w-10",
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
