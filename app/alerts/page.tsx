"use client";

import { Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AlertCard } from "@/components/AlertCard";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { batchNorm, textNorm } from "@/lib/engine/normalize";
import type { FlaggedItem } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";

const PAGE = 30;
type Filter = "all" | "SPURIOUS" | "NSQ";

interface AlertsResponse {
  items: FlaggedItem[];
  total: number;
  latestMonth: string | null;
}

export default function AlertsPage() {
  const { t, month } = useI18n();
  const [data, setData] = useState<AlertsResponse | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);

  const load = () => {
    setError(false);
    setData(null);
    fetch("/api/alerts?limit=2000")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((d: AlertsResponse) => setData(d))
      .catch(() => setError(true));
  };
  useEffect(load, []);
  useEffect(() => setShown(PAGE), [q, filter]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const nq = textNorm(q);
    const bq = batchNorm(q);
    return data.items.filter((i) => {
      if (filter !== "all" && i.reason !== filter) return false;
      if (!q.trim()) return true;
      return (
        (nq && (textNorm(i.drugName).includes(nq) || textNorm(i.manufacturer).includes(nq))) ||
        (bq.length >= 2 && i.batchNorm.includes(bq))
      );
    });
  }, [data, q, filter]);

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[36px] leading-[1.05] text-ink">{t("alerts.title")}</h1>
          {data && (
            <p className="mt-2 text-[15px] leading-6 text-ink-2">
              {t("alerts.sub", { month: data.latestMonth ? month(data.latestMonth) : t("common.dash"), count: data.total })}
            </p>
          )}
        </div>

        <div className="sticky top-[68px] z-20 -mx-1 rounded-[22px] border border-white/70 bg-bg/85 p-3 shadow-card backdrop-blur-xl">
          <div className="relative">
            <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("alerts.search")}
              aria-label={t("alerts.search")}
              className="pl-10"
            />
          </div>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="mt-2.5 block">
            <TabsList aria-label="Filter">
              <TabsTrigger value="all">{t("alerts.filter.all")}</TabsTrigger>
              <TabsTrigger value="SPURIOUS">{t("alerts.filter.spurious")}</TabsTrigger>
              <TabsTrigger value="NSQ">{t("alerts.filter.nsq")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {error && (
          <EmptyState icon={<ShieldCheck size={28} strokeWidth={1.5} />} title={t("err.alerts")}>
            <Button variant="secondary" size="sm" onClick={load} className="mt-2">{t("common.retry")}</Button>
          </EmptyState>
        )}

        {!error && !data && (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-card" />)}
          </div>
        )}

        {data && data.total === 0 && (
          <EmptyState icon={<ShieldCheck size={28} strokeWidth={1.5} />}>{t("alerts.none")}</EmptyState>
        )}

        {data && data.total > 0 && filtered.length === 0 && (
          <EmptyState icon={<ShieldCheck size={28} strokeWidth={1.5} />}>{t("alerts.empty")}</EmptyState>
        )}

        <div className="flex flex-col gap-3">
          {filtered.slice(0, shown).map((item, i) => (
            <div
              key={`${item.sourceMonth}-${item.batchNorm}-${item.drugName}`}
              className="ndc-rise"
              style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
            >
              <AlertCard item={item} />
            </div>
          ))}
        </div>

        {filtered.length > shown && (
          <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>{t("common.showMore")}</Button>
        )}
      </div>
    </AppShell>
  );
}
