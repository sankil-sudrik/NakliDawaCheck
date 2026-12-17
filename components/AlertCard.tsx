"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { FlaggedItem } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function AlertCard({ item }: { item: FlaggedItem }) {
  const { t, month } = useI18n();
  const variant = item.reason === "SPURIOUS" ? "red" : item.reason === "NSQ" ? "amber" : "neutral";
  const stripe =
    item.reason === "SPURIOUS"
      ? "bg-gradient-to-b from-red to-[#e0554a]"
      : item.reason === "NSQ"
        ? "bg-gradient-to-b from-amber to-accent"
        : "bg-line-2";
  const who = item.reportedBy === "STATE" && item.state ? `${t("reporter.STATE")} · ${item.state}` : t(`reporter.${item.reportedBy}`);
  const dates = [item.mfgDate && t("alerts.mfg", { date: month(item.mfgDate) }), item.expDate && t("alerts.exp", { date: month(item.expDate) })]
    .filter(Boolean)
    .join("  ·  ");
  return (
    <Card className="group relative overflow-hidden p-4 pl-5 transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-lift">
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-1.5", stripe)} />
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={variant}>{t(`badge.${item.reason}`)}</Badge>
        {item.isDemo && <Badge variant="ink">{t("common.demoData")}</Badge>}
        <span className="ml-auto font-mono text-[12px] text-ink-3">{month(item.sourceMonth)}</span>
      </div>
      <p className="mt-3 text-[17.5px] font-semibold leading-6 tracking-[-0.01em] text-ink">{item.drugName}</p>
      <p className="mt-1.5 inline-flex rounded-lg bg-surface-2/80 px-2 py-0.5 font-mono text-[14px] font-medium text-ink">{item.batchNo}</p>
      <p className="mt-1.5 text-[14px] leading-6 text-ink-2">{item.manufacturer}</p>
      {dates && <p className="mt-1 text-[13px] text-ink-3">{dates}</p>}
      <p className="mt-2.5 text-[13px] leading-5 text-ink-3">
        {t("alerts.reportedBy", { who })}
        {item.sourceUrl && (
          <>
            {" · "}
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand underline decoration-brand/30 underline-offset-2 transition-colors hover:decoration-brand"
            >
              {t("common.source")}
            </a>
          </>
        )}
      </p>
    </Card>
  );
}
