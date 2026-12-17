"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn("inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-line/80 bg-surface-2/70 p-1 shadow-[inset_0_1px_2px_rgba(11,18,32,0.04)]", className)}
    {...props}
  />
));
TabsList.displayName = "TabsList";

/** Styled as a pill inside the segmented control. */
export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex h-10 items-center justify-center rounded-full px-4 text-[14px] font-semibold text-ink-2 transition-[background-color,color,box-shadow] duration-300 hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-brand data-[state=active]:shadow-[0_2px_8px_-2px_rgba(11,18,32,0.2),inset_0_1px_0_rgba(255,255,255,0.9)]",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = TabsPrimitive.Content;
