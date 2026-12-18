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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Eye size={20} strokeWidth={1.75} className="text-brand" />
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
          <div key={`h${i}`} className="rounded-input border border-amber/40 bg-amber-soft px-4 py-3 text-[15px] leading-6 text-ink">
            {pick(o.en, o.hi)}
          </div>
        ))}
        {rest.length > 0 && (
          <div>
            <p className="mb-1 text-[13px] font-medium text-ink-3">{t("result.obs.other")}</p>
            <ul className="flex flex-col gap-1.5 text-[15px] leading-6 text-ink-2">
              {rest.map((o, i) => (
                <li key={`r${i}`}>· {pick(o.en, o.hi)}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-[13px] leading-5 text-ink-3">{t("result.obs.note")}</p>
      </CardContent>
    </Card>
  );
}
