"use client";

import { AlertTriangle, Check, Minus, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Check as CheckT, CheckStatus } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ORDER: Record<CheckStatus, number> = { fail: 0, warn: 1, pass: 2, skip: 3 };
const ICON = { pass: Check, warn: AlertTriangle, fail: X, skip: Minus };
const TONE: Record<CheckStatus, string> = {
  pass: "bg-green-soft text-green-ink ring-green/15",
  warn: "bg-amber-soft text-amber-ink ring-amber/20",
  fail: "bg-red-soft text-red ring-red/15",
  skip: "bg-surface-2 text-ink-3 ring-ink/5",
};
const LABEL: Record<CheckStatus, string> = { pass: "pass", warn: "warn", fail: "fail", skip: "skip" };

export function ChecksList({ checks }: { checks: CheckT[] }) {
  const { t, month } = useI18n();
  const count = (s: CheckStatus) => checks.filter((c) => c.status === s).length;
  const parts: string[] = [];
  if (count("pass")) parts.push(t("result.checks.pass", { n: count("pass") }));
  if (count("warn")) parts.push(t(count("warn") === 1 ? "result.checks.warn" : "result.checks.warns", { n: count("warn") }));
  if (count("fail")) parts.push(t("result.checks.fail", { n: count("fail") }));
  if (count("skip")) parts.push(t("result.checks.skip", { n: count("skip") }));

  const sorted = [...checks].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const open = sorted.filter((c) => c.status === "fail" || c.status === "warn").map((c) => c.id);

  const evidenceText = (c: CheckT): string | null => {
    if (!c.evidence) return null;
    const fmt = (v: string) => (/^\d{4}-\d{2}$/.test(v) ? month(v) : v);
    return `${t("result.col.qr")}: ${fmt(c.evidence.left)}  ·  ${t("result.col.strip")}: ${fmt(c.evidence.right)}`;
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>{t("result.checks.title")}</CardTitle>
        <p className="text-[14px] text-ink-3">{parts.join(" · ")}</p>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" defaultValue={open}>
          {sorted.map((c) => {
            const Icon = ICON[c.status];
            const ev = c.status === "fail" || c.status === "warn" ? evidenceText(c) : null;
            return (
              <AccordionItem key={c.id} value={c.id}>
                <AccordionTrigger>
                  <span
                    className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset", TONE[c.status])}
                    aria-label={LABEL[c.status]}
                  >
                    <Icon size={15} strokeWidth={2.25} />
                  </span>
                  <span className={cn(c.status === "skip" && "text-ink-3")}>{t(c.titleKey)}</span>
                </AccordionTrigger>
                <AccordionContent>
                  <p>{t(c.detailKey, c.params)}</p>
                  {ev && (
                    <p className="mt-2.5 rounded-xl border border-line/80 bg-surface-2/70 px-3 py-2 font-mono text-[13px] leading-5 text-ink">
                      {ev}
                    </p>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
