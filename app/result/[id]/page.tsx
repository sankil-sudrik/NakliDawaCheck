"use client";

import { Camera, Flag, RotateCcw, Share2 } from "lucide-react";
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

export default function ResultPage() {
  const { t, date } = useI18n();
  const router = useRouter();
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
          <Skeleton className="h-64 w-full rounded-[28px]" />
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
      <div className="flex flex-col gap-4">
        <VerdictCard verdict={r.verdict} reason={reason} sample={result.sample} photoUrl={result.thumb} />

        {blurry && (
          <div role="status" className="flex items-center justify-between gap-3 rounded-input border border-amber/40 bg-amber-soft px-4 py-3 text-[15px] text-amber-ink">
            <span>{t("result.blurry")}</span>
            <Button asChild variant="secondary" size="sm">
              <Link href="/check">{t("result.retake")}</Link>
            </Button>
          </div>
        )}

        <CompareTable extracted={r.extracted} />
        <ChecksList checks={r.checks} />
        <ObservationsCard visual={r.visual} />

        <p className="px-1 text-center text-[14px] text-ink-3">
          {t("result.checkedOn", { date: dateLabel })} · {t("verdict.ask")}
        </p>

        {!result.sample && (
          <Button variant="danger" size="sm" onClick={() => setReporting(true)}>
            <Flag size={18} strokeWidth={1.75} />
            {t("result.report")}
          </Button>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-bg/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[480px] gap-3">
          <Button className="flex-1" onClick={() => router.push("/check")}>
            <Camera size={20} strokeWidth={1.75} />
            {t("result.another")}
          </Button>
          <Button variant="secondary" size="icon" aria-label={t("result.share")} onClick={onShare} className="h-14 w-14">
            <Share2 size={20} strokeWidth={1.75} />
          </Button>
          {blurry && (
            <Button variant="secondary" size="icon" aria-label={t("result.retake")} onClick={() => router.push("/check")} className="h-14 w-14">
              <RotateCcw size={20} strokeWidth={1.75} />
            </Button>
          )}
        </div>
      </div>

      <ReportDialog open={reporting} onOpenChange={setReporting} result={result} complaint={buildComplaint(t, result, dateLabel)} />
    </AppShell>
  );
}
