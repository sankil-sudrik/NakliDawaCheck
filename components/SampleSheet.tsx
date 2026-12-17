"use client";

import { ChevronRight } from "lucide-react";
import { StripArt } from "@/components/StripArt";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SAMPLES, type SampleId } from "@/lib/engine/samples";
import { useI18n } from "@/lib/i18n";

export function SampleSheet({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (id: SampleId) => void;
}) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" closeLabel={t("common.close")}>
        <SheetTitle className="pr-12 font-display text-[28px] leading-9 text-ink">{t("sample.title")}</SheetTitle>
        <SheetDescription className="mb-5 mt-1 text-[15px] leading-6 text-ink-2">{t("sample.sub")}</SheetDescription>
        <ul className="flex flex-col gap-3">
          {SAMPLES.map((s, i) => (
            <li key={s.id} className="ndc-rise" style={{ animationDelay: `${i * 55}ms` }}>
              <button
                type="button"
                onClick={() => onPick(s.id)}
                className="group flex min-h-[92px] w-full items-center gap-4 rounded-card border border-line/80 bg-surface p-3 text-left shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-brand/20 hover:shadow-lift active:scale-[0.99]"
              >
                <div className="w-28 shrink-0 rounded-xl bg-surface-2/60 p-1.5 ring-1 ring-line/60">
                  <StripArt batch={s.art.batch} exp={s.art.exp} qr={s.art.qr} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold text-ink">{t(`sample.${s.id}.title`)}</p>
                  <p className="mt-0.5 text-[14px] leading-5 text-ink-2">{t(`sample.${s.id}.desc`)}</p>
                </div>
                <span className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2/80 text-ink-3 transition-[background-color,color,transform] duration-300 group-hover:translate-x-0.5 group-hover:bg-brand-soft group-hover:text-brand">
                  <ChevronRight size={18} strokeWidth={1.9} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
