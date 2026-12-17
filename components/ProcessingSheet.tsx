"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { StripArt } from "@/components/StripArt";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STEP_KEYS = ["proc.s1", "proc.s2", "proc.s3", "proc.s4"];

interface Props {
  open: boolean;
  /** Photo preview (object/data URL). If absent, the SVG strip is shown (sample mode). */
  imageUrl?: string;
  /** Becomes true when the result is ready; remaining steps then finish quickly. */
  done: boolean;
  /** ms per step while waiting (1200 for a real check, 600 for samples). */
  stepMs?: number;
  onFinished: () => void;
  onCancel: () => void;
}

export function ProcessingSheet({ open, imageUrl, done, stepMs = 1200, onFinished, onCancel }: Props) {
  const { t } = useI18n();
  const [completed, setCompleted] = useState(0);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    if (!open) setCompleted(0);
  }, [open]);

  useEffect(() => {
    if (!open || completed >= STEP_KEYS.length) return;
    // While waiting, the last step keeps spinning until the result arrives.
    if (!done && completed >= STEP_KEYS.length - 1) return;
    const delay = done ? Math.min(150, stepMs) : stepMs;
    const id = setTimeout(() => setCompleted((c) => c + 1), delay);
    return () => clearTimeout(id);
  }, [open, completed, done, stepMs]);

  useEffect(() => {
    if (!open || !done || completed < STEP_KEYS.length) return;
    const id = setTimeout(() => onFinishedRef.current(), 250);
    return () => clearTimeout(id);
  }, [open, done, completed]);

  const pct = Math.round((completed / STEP_KEYS.length) * 100);

  return (
    <Sheet open={open}>
      <SheetContent
        side="full"
        hideClose
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        className="bg-bg"
        aria-describedby="proc-desc"
      >
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center gap-6 px-6 py-10">
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-2xl" />
            )}
            <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_0%,rgba(14,90,82,0.2),transparent_65%),linear-gradient(180deg,rgba(245,242,234,0.6),rgba(245,242,234,0.94))]" />
          </div>

          <SheetTitle className="relative z-10 text-center font-display text-[34px] leading-[1.05] text-ink">
            {t("proc.title")}
          </SheetTitle>
          <SheetDescription id="proc-desc" className="sr-only">{t("proc.powered")}</SheetDescription>

          <div className="relative z-10 w-full max-w-[300px] overflow-hidden rounded-[26px] border border-white/80 bg-surface/95 p-2.5 shadow-lift">
            <div className="relative overflow-hidden rounded-[18px]">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
              ) : (
                <StripArt scan />
              )}
              {!done && imageUrl && <div className="ndc-scan-line" aria-hidden="true" />}
            </div>
          </div>

          <div className="relative z-10 w-full">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13px] font-medium text-ink-2">{t("proc.title")}</span>
              <span className="font-mono text-[12px] tabular-nums text-ink-3">{pct}%</span>
            </div>
            <Progress value={pct} aria-label={t("proc.title")} />
            <ul className="mt-5 flex flex-col gap-2" aria-live="polite">
              {STEP_KEYS.map((k, i) => {
                const isDone = i < completed;
                const active = i === completed;
                return (
                  <li
                    key={k}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-[15.5px] transition-[background-color,border-color,color,box-shadow] duration-500",
                      active
                        ? "border-white/80 bg-surface/90 text-ink shadow-card"
                        : isDone
                          ? "border-transparent text-ink"
                          : "border-transparent text-ink-3",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-500",
                        isDone
                          ? "bg-green text-white shadow-[0_6px_14px_-6px_rgba(21,127,61,0.7)]"
                          : active
                            ? "bg-brand-soft text-brand ring-1 ring-brand/15"
                            : "bg-surface-2/80 text-ink-3",
                      )}
                    >
                      {isDone ? (
                        <Check size={15} strokeWidth={2.6} />
                      ) : active ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-ink-3/50" />
                      )}
                    </span>
                    {t(k)}
                    {active && <span className="ml-auto h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="relative z-10 mt-auto text-center text-xs leading-5 text-ink-3">{t("proc.powered")}</p>
          <Button variant="ghost" size="sm" onClick={onCancel} className="relative z-10">
            {t("common.cancel")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
