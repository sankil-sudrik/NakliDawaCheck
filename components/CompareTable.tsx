"use client";

import { Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { batchNorm, monthYear } from "@/lib/engine/normalize";
import type { ExtractedData } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Row {
  key: string;
  label: string;
  qr?: string;
  strip?: string;
  mono?: boolean;
  /** true = match, false = mismatch, undefined = not compared */
  match?: boolean;
}

function dateText(month: (ym: string) => string, raw?: string): string | undefined {
  if (!raw) return undefined;
  const ym = monthYear(raw);
  return ym ? month(ym) : raw;
}

export function CompareTable({ extracted }: { extracted: ExtractedData }) {
  const { t, month } = useI18n();
  const { label, qr } = extracted;

  const cmp = (a: string | undefined, b: string | undefined, norm: (s: string) => string | null): boolean | undefined => {
    if (!a || !b) return undefined;
    const na = norm(a);
    const nb = norm(b);
    if (!na || !nb) return undefined;
    return na === nb;
  };

  const rows: Row[] = [
    { key: "batch", label: t("result.row.batch"), qr: qr?.batch, strip: label.batch, mono: true, match: cmp(qr?.batch, label.batch, (s) => batchNorm(s) || null) },
    { key: "exp", label: t("result.row.expiry"), qr: dateText(month, qr?.expiry), strip: dateText(month, label.expiry), match: cmp(qr?.expiry, label.expiry, monthYear) },
    { key: "mfg", label: t("result.row.mfg"), qr: dateText(month, qr?.mfgDate), strip: dateText(month, label.mfgDate), match: cmp(qr?.mfgDate, label.mfgDate, monthYear) },
    { key: "prod", label: t("result.row.product"), qr: qr?.productName, strip: label.productName },
    { key: "mfr", label: t("result.row.manufacturer"), qr: qr?.manufacturer, strip: label.manufacturer },
  ];

  const cell = (value: string | undefined, mono?: boolean) =>
    value ? <span className={cn("break-words", mono && "font-mono text-[14px]")}>{value}</span> : <span className="text-ink-3">{t("common.dash")}</span>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("result.read.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-left text-[15px]">
            <thead>
              <tr className="text-[13px] font-medium text-ink-3">
                <th className="w-[26%] pb-2 pr-2 font-medium" />
                <th className="w-[34%] pb-2 pr-2 font-medium">{t("result.col.qr")}</th>
                <th className="pb-2 font-medium">{t("result.col.strip")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.key}
                  className={cn("border-t border-line align-top", r.match === false && "bg-red-soft", r.match === true && "bg-green-soft/50")}
                >
                  <th scope="row" className="py-3 pl-1 pr-2 text-[13px] font-medium text-ink-2">{r.label}</th>
                  <td className="py-3 pr-2">{cell(r.qr, r.mono)}</td>
                  <td className="py-3 pr-1">
                    <span className="flex items-start justify-between gap-2">
                      {cell(r.strip, r.mono)}
                      {r.match !== undefined && (
                        <span
                          role="img"
                          aria-label={r.match ? t("result.match") : t("result.mismatch")}
                          className={cn("mt-0.5 shrink-0", r.match ? "text-green" : "text-red")}
                        >
                          {r.match ? <Check size={18} strokeWidth={2.25} /> : <X size={18} strokeWidth={2.25} />}
                        </span>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!qr && <p className="mt-3 text-[14px] leading-5 text-ink-3">{t("result.noQrNote")}</p>}
      </CardContent>
    </Card>
  );
}
