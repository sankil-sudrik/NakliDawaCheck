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
  const finishedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    if (!open) {
      setCompleted(0);
      finishedRef.current = false;
    }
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
    if (open && done && completed >= STEP_KEYS.length && !finishedRef.current) {
      finishedRef.current = true;
      const id = setTimeout(() => onFinishedRef.current(), 250);
      return () => clearTimeout(id);
    }
  }, [open, done, completed]);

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
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl" />
          )}
          <SheetTitle className="relative z-10 font-display text-[32px] leading-9 text-ink">{t("proc.title")}</SheetTitle>
          <SheetDescription id="proc-desc" className="sr-only">{t("proc.powered")}</SheetDescription>

          <div className="relative z-10 w-full max-w-xs overflow-hidden rounded-[22px] border border-line bg-surface p-3 shadow-card">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="aspect-[4/3] w-full rounded-[14px] object-cover" />
            ) : (
              <StripArt scan />
            )}
          </div>

          <div className="relative z-10 w-full">
            <Progress value={(completed / STEP_KEYS.length) * 100} aria-label={t("proc.title")} />
            <ul className="mt-5 flex flex-col gap-3" aria-live="polite">
              {STEP_KEYS.map((k, i) => {
                const isDone = i < completed;
                const active = i === completed;
                return (
                  <li key={k} className={cn("flex items-center gap-3 text-[16px]", isDone || active ? "text-ink" : "text-ink-3")}>
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full",
                        isDone ? "bg-green text-white" : active ? "bg-brand-soft text-brand" : "bg-surface-2",
                      )}
                    >
                      {isDone ? <Check size={16} strokeWidth={2.5} /> : active ? <Loader2 size={16} className="animate-spin" /> : null}
                    </span>
                    {t(k)}
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="relative z-10 mt-auto text-center text-xs text-ink-3">{t("proc.powered")}</p>
          <Button variant="ghost" size="sm" onClick={onCancel} className="relative z-10">
            {t("common.cancel")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
