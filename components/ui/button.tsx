import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn text-base font-semibold tracking-[-0.01em] transition-[transform,background-color,box-shadow,color,border-color,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.975] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "ndc-btn-sheen bg-gradient-to-b from-[#137068] via-brand to-brand-2 text-brand-ink shadow-[0_10px_24px_-10px_rgba(14,90,82,0.7),inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-[1.07] hover:shadow-[0_16px_34px_-12px_rgba(14,90,82,0.75),inset_0_1px_0_rgba(255,255,255,0.28)]",
        secondary:
          "border border-line-2/80 bg-surface/85 text-ink shadow-[0_2px_10px_rgba(11,18,32,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur hover:border-brand/25 hover:bg-surface hover:shadow-[0_10px_24px_-12px_rgba(11,18,32,0.28)]",
        ghost: "bg-transparent text-brand hover:bg-brand-soft/80",
        danger: "border border-red/30 bg-red-soft/60 text-red hover:border-red/50 hover:bg-red-soft",
      },
      size: {
        default: "h-14 px-7",
        sm: "h-12 px-5 text-[15px]",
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
