import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-4 tracking-[0.01em] ring-1 ring-inset",
  {
    variants: {
      variant: {
        neutral: "bg-surface-2 text-ink-2 ring-ink/5",
        brand: "bg-brand-soft text-brand ring-brand/15",
        green: "bg-green-soft text-green-ink ring-green/15",
        amber: "bg-amber-soft text-amber-ink ring-amber/20",
        red: "bg-red-soft text-red ring-red/15",
        ink: "bg-ink text-white ring-white/10",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
