import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn text-base font-semibold transition-[transform,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-brand-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] hover:bg-[#0c4f49]",
        secondary: "border border-line bg-surface text-ink hover:bg-surface-2",
        ghost: "bg-transparent text-brand hover:bg-brand-soft",
        danger: "border border-red bg-surface text-red hover:bg-red-soft",
      },
      size: {
        default: "h-14 px-6",
        sm: "h-12 px-4 text-[15px]",
        icon: "h-12 w-12 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : (type ?? "button")}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
