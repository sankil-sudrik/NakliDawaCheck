import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-12 w-full rounded-input border border-line bg-surface-2 px-4 text-base text-ink placeholder:text-ink-3 focus-visible:bg-surface",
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
        "min-h-24 w-full resize-none rounded-input border border-line bg-surface-2 p-4 text-base text-ink placeholder:text-ink-3 focus-visible:bg-surface",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
