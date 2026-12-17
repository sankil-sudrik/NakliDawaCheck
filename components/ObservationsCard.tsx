"use client";

import { Eye, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { VisualResult } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";

export function ObservationsCard({ visual }: { visual: VisualResult }) {
  const { t, lang } = useI18n();
  const pick = (en?: string, hi?: string) => (lang === "hi" ? hi || en : en || hi);
  const high = visual.observations.filter((o) => o.confidence === "high");
  const rest = visual.observations.filter((o) => o.confidence !== "high");

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand ring-1 ring-brand/10">
              <Eye size={17} strokeWidth={1.9} />
            </span>
            {t("result.obs.title")}
          </CardTitle>
          <Badge variant="brand"><Sparkles size={12} strokeWidth={2} />{t("result.obs.badge")}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!visual.available && <p className="text-[15px] leading-6 text-ink-2">{t("result.obs.unavailable")}</p>}
        {visual.available && visual.observations.length === 0 && (
          <p className="text-[15px] leading-6 text-ink-2">{pick(visual.summaryEn, visual.summaryHi) ?? t("result.obs.none")}</p>
        )}
        {high.map((o, i) => (
          <div
            key={`h${i}`}
            className="rounded-2xl border border-amber/30 bg-gradient-to-r from-amber-soft to-accent-soft/50 px-4 py-3 text-[15px] leading-6 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
          >
            {pick(o.en, o.hi)}
          </div>
        ))}
        {rest.length > 0 && (
          <div>
            <p className="mb-1.5 text-[12px] font-semibold tracking-[0.04em] text-ink-3">{t("result.obs.other")}</p>
            <ul className="flex flex-col gap-1.5 text-[15px] leading-6 text-ink-2">
              {rest.map((o, i) => (
                <li key={`r${i}`} className="flex gap-2.5">
                  <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-ink-3" aria-hidden="true" />
                  {pick(o.en, o.hi)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="rounded-xl bg-surface-2/60 px-3 py-2 text-[13px] leading-5 text-ink-3">{t("result.obs.note")}</p>
      </CardContent>
    </Card>
  );
}
