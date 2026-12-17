"use client";

import { ChevronRight, History as HistoryIcon, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { clearHistory, getHistory, type HistoryEntry } from "@/lib/history";
import { useI18n } from "@/lib/i18n";

const DOT = { green: "bg-green", amber: "bg-amber", red: "bg-red" } as const;

export default function HistoryPage() {
  const { t, date, month } = useI18n();
  const [items, setItems] = useState<HistoryEntry[] | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => setItems(getHistory()), []);

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[36px] leading-[1.05] text-ink">{t("history.title")}</h1>
          <p className="mt-2 text-[15px] leading-6 text-ink-2">{t("history.sub")}</p>
        </div>

        {!items && (
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-24 w-full rounded-card" />
            <Skeleton className="h-24 w-full rounded-card" />
          </div>
        )}

        {items && items.length === 0 && (
          <EmptyState icon={<HistoryIcon size={28} strokeWidth={1.5} />}>{t("history.empty")}</EmptyState>
        )}

        <div className="flex flex-col gap-3">
          {items?.map((e, i) => {
            const exp = e.expiry ? (/^\d{4}-\d{2}$/.test(e.expiry) ? month(e.expiry) : e.expiry) : undefined;
            return (
              <Link
                key={e.id}
                href={`/result/${e.id}`}
                className="ndc-rise group block"
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <Card className="flex min-h-[88px] items-center gap-3.5 p-3 transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99]">
                  {e.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.thumb} alt="" className="h-16 w-16 shrink-0 rounded-[14px] object-cover ring-1 ring-line/80" />
                  ) : (
                    <span className={`ml-1 h-16 w-2 shrink-0 rounded-full ${DOT[e.verdict]}`} aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[e.verdict]}`} aria-hidden="true" />
                      <p className="truncate text-[16px] font-semibold text-ink">{e.product ?? t("history.unknown")}</p>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[13px] text-ink-2">
                      {e.batch ?? t("history.noBatch")}{exp ? ` · ${exp}` : ""}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-3">
                      {t(`verdict.${e.verdict}.title`)} · {date(e.date)}
                      {e.sample && <Badge variant="neutral">{t("common.sample")}</Badge>}
                    </p>
                  </div>
                  <ChevronRight size={20} strokeWidth={1.75} className="mr-1 shrink-0 text-ink-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-brand" />
                </Card>
              </Link>
            );
          })}
        </div>

        {items && items.length > 0 && (
          <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
            <Trash2 size={18} strokeWidth={1.75} />
            {t("history.clear")}
          </Button>
        )}
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent closeLabel={t("common.close")}>
          <DialogHeader>
            <DialogTitle>{t("history.clear.title")}</DialogTitle>
            <DialogDescription>{t("history.clear.body")}</DialogDescription>
          </DialogHeader>
          <div className="flex gap-3">
            <DialogClose asChild>
              <Button variant="secondary" className="flex-1">{t("common.cancel")}</Button>
            </DialogClose>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                clearHistory();
                setItems([]);
                setConfirm(false);
                toast.success(t("history.cleared"));
              }}
            >
              {t("history.clear")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
