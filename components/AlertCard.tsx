"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { FlaggedItem } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";

export function AlertCard({ item }: { item: FlaggedItem }) {
  const { t, month } = useI18n();
  const variant = item.reason === "SPURIOUS" ? "red" : item.reason === "NSQ" ? "amber" : "neutral";
  const who = item.reportedBy === "STATE" && item.state ? `${t("reporter.STATE")} · ${item.state}` : t(`reporter.${item.reportedBy}`);
  const dates = [item.mfgDate && t("alerts.mfg", { date: month(item.mfgDate) }), item.expDate && t("alerts.exp", { date: month(item.expDate) })]
    .filter(Boolean)
    .join("  ·  ");
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={variant}>{t(`badge.${item.reason}`)}</Badge>
        {item.isDemo && <Badge variant="ink">{t("common.demoData")}</Badge>}
        <span className="ml-auto text-[13px] text-ink-3">{month(item.sourceMonth)}</span>
      </div>
      <p className="mt-2 text-[17px] font-semibold leading-6 text-ink">{item.drugName}</p>
      <p className="mt-1 font-mono text-[15px] text-ink">{item.batchNo}</p>
      <p className="mt-1 text-[14px] text-ink-2">{item.manufacturer}</p>
      {dates && <p className="mt-1 text-[13px] text-ink-3">{dates}</p>}
      <p className="mt-2 text-[13px] text-ink-3">
        {t("alerts.reportedBy", { who })}
        {item.sourceUrl && (
          <>
            {" · "}
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-brand underline underline-offset-2">
              {t("common.source")}
            </a>
          </>
        )}
      </p>
    </Card>
  );
}
