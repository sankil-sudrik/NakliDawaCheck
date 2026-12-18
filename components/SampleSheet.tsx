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
        <SheetTitle className="pr-12 text-[24px] font-semibold leading-8 text-ink">{t("sample.title")}</SheetTitle>
        <SheetDescription className="mb-4 mt-1 text-[15px] leading-6 text-ink-2">{t("sample.sub")}</SheetDescription>
        <ul className="flex flex-col gap-3">
          {SAMPLES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onPick(s.id)}
                className="flex min-h-[88px] w-full items-center gap-4 rounded-card border border-line bg-surface p-3 text-left shadow-card transition-transform active:scale-[0.99]"
              >
                <div className="w-28 shrink-0">
                  <StripArt batch={s.art.batch} exp={s.art.exp} qr={s.art.qr} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold text-ink">{t(`sample.${s.id}.title`)}</p>
                  <p className="text-[14px] leading-5 text-ink-2">{t(`sample.${s.id}.desc`)}</p>
                </div>
                <ChevronRight size={20} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              </button>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
