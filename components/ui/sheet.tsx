"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

type SheetContentProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  /** "bottom" is a rounded bottom sheet; "full" covers the screen. */
  side?: "bottom" | "full";
  closeLabel?: string;
  hideClose?: boolean;
};

export const SheetContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, SheetContentProps>(
  ({ className, children, side = "bottom", closeLabel = "Close", hideClose, ...props }, ref) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="ndc-overlay fixed inset-0 z-50 bg-ink/45 backdrop-blur-md" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "ndc-sheet fixed z-50 bg-bg",
          side === "bottom" &&
            "inset-x-0 bottom-0 mx-auto max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[32px] border border-white/80 p-6 pb-8 shadow-[0_-24px_70px_-20px_rgba(11,18,32,0.4)]",
          side === "full" && "inset-0 overflow-y-auto",
          className,
        )}
        {...props}
      >
        {side === "bottom" && (
          <span aria-hidden="true" className="mx-auto mb-5 block h-1.5 w-10 rounded-full bg-line-2" />
        )}
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <X size={19} strokeWidth={1.75} />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  ),
);
SheetContent.displayName = "SheetContent";
