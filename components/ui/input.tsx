import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-12 w-full rounded-input border border-line bg-surface/80 px-4 text-base text-ink shadow-[inset_0_1px_2px_rgba(11,18,32,0.04)] transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink-3 hover:border-line-2 focus-visible:border-brand/50 focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full resize-none rounded-input border border-line bg-surface-2/70 p-4 text-base text-ink shadow-[inset_0_1px_2px_rgba(11,18,32,0.04)] transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink-3 hover:border-line-2 focus-visible:border-brand/50 focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
