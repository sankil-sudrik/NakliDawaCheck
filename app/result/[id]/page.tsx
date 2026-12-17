"use client";

import { Camera, Flag, RotateCcw, Share2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ChecksList } from "@/components/ChecksList";
import { CompareTable } from "@/components/CompareTable";
import { ObservationsCard } from "@/components/ObservationsCard";
import { ReportDialog } from "@/components/ReportDialog";
import { VerdictCard } from "@/components/VerdictCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { loadResult, type StoredResult } from "@/lib/session";
import { buildComplaint, buildShareText, shareText } from "@/lib/share";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ResultPage() {
  const { t, date } = useI18n();
  const router = useRouter();
  const reduce = useReducedMotion();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [result, setResult] = useState<StoredResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const r = loadResult(id);
    setResult(r);
    setLoaded(true);
    if (!r) router.replace("/check");
  }, [id, router]);

  if (!loaded || !result) {
    return (
      <AppShell>
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-64 w-full rounded-[32px]" />
          <Skeleton className="h-48 w-full rounded-card" />
        </div>
      </AppShell>
    );
  }

  const r = result.response;
  const dateLabel = date(result.createdAt);
  const reason = t(r.reasonKey, r.params);
  const blurry = r.visual.available && r.visual.photoQuality === "poor";

  const onShare = async () => {
    const ok = await shareText(buildShareText(t, result, dateLabel));
    if (!ok) toast.message(t("common.cancel"));
  };

  return (
    <AppShell className="pb-28">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="flex flex-col gap-4"
      >
        <VerdictCard verdict={r.verdict} reason={reason} sample={result.sample} photoUrl={result.thumb} />

        {blurry && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber/30 bg-amber-soft/80 px-4 py-3 text-[15px] text-amber-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
          >
            <span className="leading-6">{t("result.blurry")}</span>
            <Button asChild variant="secondary" size="sm" className="shrink-0">
              <Link href="/check">{t("result.retake")}</Link>
            </Button>
          </div>
        )}

        <CompareTable extracted={r.extracted} />
        <ChecksList checks={r.checks} />
        <ObservationsCard visual={r.visual} />

        <p className="px-1 pt-1 text-center text-[14px] leading-6 text-ink-3">
          {t("result.checkedOn", { date: dateLabel })} · {t("verdict.ask")}
        </p>

        {!result.sample && (
          <Button variant="danger" size="sm" onClick={() => setReporting(true)}>
            <Flag size={18} strokeWidth={1.75} />
            {t("result.report")}
          </Button>
        )}
      </motion.div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto mx-auto flex w-full max-w-[456px] gap-2 rounded-[24px] border border-white/70 bg-surface/90 p-2 shadow-lift backdrop-blur-xl">
          <Button className="flex-1" onClick={() => router.push("/check")}>
            <Camera size={20} strokeWidth={1.8} />
            {t("result.another")}
          </Button>
          <Button variant="secondary" size="icon" aria-label={t("result.share")} onClick={onShare} className="h-14 w-14 shrink-0">
            <Share2 size={20} strokeWidth={1.8} />
          </Button>
          {blurry && (
            <Button variant="secondary" size="icon" aria-label={t("result.retake")} onClick={() => router.push("/check")} className="h-14 w-14 shrink-0">
              <RotateCcw size={20} strokeWidth={1.8} />
            </Button>
          )}
        </div>
      </div>

      <ReportDialog open={reporting} onOpenChange={setReporting} result={result} complaint={buildComplaint(t, result, dateLabel)} />
    </AppShell>
  );
}
