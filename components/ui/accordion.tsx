"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Accordion = AccordionPrimitive.Root;

export const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item ref={ref} className={cn("border-b border-line/80 last:border-b-0", className)} {...props} />
));
AccordionItem.displayName = "AccordionItem";

export const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        "group flex min-h-14 flex-1 items-center gap-3 rounded-xl px-2 py-3 text-left text-[16px] font-medium text-ink transition-colors duration-300 hover:bg-surface-2/60 hover:text-brand",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDown
        size={18}
        strokeWidth={1.75}
        className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2/80 p-1.5 text-ink-3 transition-transform duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:bg-brand-soft group-data-[state=open]:text-brand"
      />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
));
AccordionTrigger.displayName = "AccordionTrigger";

export const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content ref={ref} className="ndc-accordion overflow-hidden" {...props}>
    <div className={cn("pb-4 pl-11 pr-2 text-[15px] leading-6 text-ink-2", className)}>{children}</div>
  </AccordionPrimitive.Content>
));
AccordionContent.displayName = "AccordionContent";
