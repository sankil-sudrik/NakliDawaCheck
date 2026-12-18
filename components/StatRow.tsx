"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";

interface Stats {
  checks: number;
  flaggedCount: number;
  latestMonth: string | null;
}

export function StatRow() {
  const { t, month } = useI18n();
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((s: Stats) => alive && setStats(s))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed) return null;
  if (!stats) {
    return (
      <div className="flex flex-wrap gap-2" aria-busy="true">
        <Skeleton className="h-8 w-36 rounded-full" />
        <Skeleton className="h-8 w-44 rounded-full" />
      </div>
    );
  }
  const chip = "rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-2";
  return (
    <div className="flex flex-wrap gap-2">
      <span className={chip}>{t("landing.stat.checks", { n: stats.checks.toLocaleString("en-IN") })}</span>
      <span className={chip}>{t("landing.stat.flagged", { n: stats.flaggedCount.toLocaleString("en-IN") })}</span>
      {stats.latestMonth && <span className={chip}>{t("landing.stat.latest", { month: month(stats.latestMonth) })}</span>}
    </div>
  );
}
