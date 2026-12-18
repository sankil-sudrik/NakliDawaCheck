"use client";

import { ExternalLink } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";

export default function AboutPage() {
  const { t } = useI18n();
  const repo = process.env.NEXT_PUBLIC_REPO_URL;
  const section = "flex flex-col gap-2";
  const h2 = "font-display text-[28px] leading-8 text-ink";
  const p = "text-[16px] leading-7 text-ink-2";
  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <h1 className="font-display text-[36px] leading-10 text-ink">{t("about.title")}</h1>

        <section className={section}>
          <h2 className={h2}>{t("about.what.title")}</h2>
          <p className={p}>{t("about.what.body")}</p>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.who.title")}</h2>
          <p className={p}>{t("about.who.body")}</p>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.checks.title")}</h2>
          <ol className="flex flex-col gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <li key={n} className="flex gap-3 text-[16px] leading-6 text-ink-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft font-mono text-[13px] text-brand">{n}</span>
                {t(`about.check.${n}`)}
              </li>
            ))}
          </ol>
        </section>

        <Card className="border-brand/30 bg-brand-soft/60">
          <CardHeader><CardTitle>{t("about.rule.title")}</CardTitle></CardHeader>
          <CardContent><p className="text-[16px] leading-7 text-ink-2">{t("about.rule.body")}</p></CardContent>
        </Card>

        <section className={section}>
          <h2 className={h2}>{t("about.arch.title")}</h2>
          <Card className="p-4"><ArchitectureDiagram /></Card>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.cant.title")}</h2>
          <ul className="flex flex-col gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n} className="flex gap-3 text-[16px] leading-6 text-ink-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {t(`about.cant.${n}`)}
              </li>
            ))}
          </ul>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.data.title")}</h2>
          <p className={p}>{t("about.data.body")}</p>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.privacy.title")}</h2>
          <p className={p}>{t("about.privacy.body")}</p>
        </section>

        <section className={section}>
          <h2 className={h2}>{t("about.credits.title")}</h2>
          <p className={p}>{t("about.credits.body")}</p>
          {repo && (
            <a href={repo} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-12 items-center gap-2 text-[16px] font-medium text-brand underline underline-offset-4">
              <ExternalLink size={18} strokeWidth={1.75} />
              {t("about.repo")}
            </a>
          )}
        </section>
      </div>
    </AppShell>
  );
}
