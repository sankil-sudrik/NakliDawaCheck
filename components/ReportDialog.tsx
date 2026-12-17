"use client";

import { Copy, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import type { StoredResult } from "@/lib/session";

export function ReportDialog({
  open,
  onOpenChange,
  result,
  complaint,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  result: StoredResult;
  complaint: string;
}) {
  const { t } = useI18n();
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const hasImage = Boolean(result.reportImage) && !result.sample;

  const submit = async () => {
    if (!result.reportImage) return;
    setSending(true);
    try {
      const image = result.reportImage.slice(result.reportImage.indexOf(",") + 1);
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          checks: result.response.checks,
          extracted: result.response.extracted,
          verdict: result.response.verdict,
          note: note.trim() || undefined,
        }),
      });
      if (res.status === 429) {
        toast.error(t("err.rate"));
      } else if (!res.ok) {
        toast.error(t("err.generic"));
      } else {
        setSent(true);
        toast.success(t("report.done"));
      }
    } catch {
      toast.error(t("err.network"));
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(complaint);
      toast.success(t("report.copied"));
    } catch {
      toast.error(t("err.generic"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("common.close")}>
        <DialogHeader>
          <DialogTitle>{t("report.title")}</DialogTitle>
          <DialogDescription>{t("report.body")}</DialogDescription>
        </DialogHeader>
        {hasImage ? (
          <div className="flex flex-col gap-3">
            <label htmlFor="report-note" className="text-[14px] font-medium text-ink-2">{t("report.note")}</label>
            <Textarea
              id="report-note"
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("report.notePh")}
              disabled={sent}
            />
            <Button onClick={submit} disabled={sending || sent}>
              <Send size={18} strokeWidth={1.75} />
              {sent ? t("report.done") : sending ? t("report.sending") : t("report.confirm")}
            </Button>
          </div>
        ) : (
          <p className="rounded-input bg-surface-2 px-4 py-3 text-[15px] leading-6 text-ink-2">{t("report.noImage")}</p>
        )}
        <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={copy}>
          <Copy size={18} strokeWidth={1.75} />
          {t("report.copy")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
