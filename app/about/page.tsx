"use client";

import { Database, ExternalLink, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";

export default function AboutPage() {
  const { t } = useI18n();
  const repo = process.env.NEXT_PUBLIC_REPO_URL;
  const h2 = "font-display text-[27px] leading-8 text-ink md:text-[31px]";
  const p = "text-[16px] leading-8 text-ink-2";
  const tile = "mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand ring-1 ring-brand/10";

  return (
    <AppShell>
      <div className="flex flex-col gap-10">
        <h1 className="font-display text-[38px] leading-[1.05] text-ink md:text-[44px]">{t("about.title")}</h1>

        <section className="grid gap-4 sm:grid-cols-2">
          <Card className="p-6">
            <h2 className={h2}>{t("about.what.title")}</h2>
            <p className={`mt-3 ${p}`}>{t("about.what.body")}</p>
          </Card>
          <Card className="p-6">
            <h2 className={h2}>{t("about.who.title")}</h2>
            <p className={`mt-3 ${p}`}>{t("about.who.body")}</p>
          </Card>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className={h2}>{t("about.checks.title")}</h2>
          <Card className="p-2">
            <ol className="flex flex-col">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <li key={n} className="flex items-center gap-3.5 border-b border-line/70 px-3 py-3.5 last:border-b-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-3 to-brand font-mono text-[12px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(14,90,82,0.7)]">
                    {n}
                  </span>
                  <span className="text-[15.5px] leading-6 text-ink-2">{t(`about.check.${n}`)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </section>

        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-2 via-brand to-[#12736a] p-6 text-white shadow-glow md:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-[radial-gradient(circle_at_center,rgba(231,162,58,0.38),transparent_65%)]"
          />
          <div className="relative">
            <h2 className="flex items-center gap-2.5 font-display text-[26px] leading-tight text-white md:text-[30px]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <ShieldCheck size={20} strokeWidth={1.9} className="text-accent" />
              </span>
              {t("about.rule.title")}
            </h2>
            <p className="mt-4 text-[16px] leading-8 text-white/85">{t("about.rule.body")}</p>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className={h2}>{t("about.arch.title")}</h2>
          <Card className="bg-surface-2/50 p-4"><ArchitectureDiagram /></Card>
        </section>

        <section>
          <Card className="p-6">
            <h2 className={h2}>{t("about.cant.title")}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <li key={n} className="flex gap-3 text-[16px] leading-7 text-ink-2">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {t(`about.cant.${n}`)}
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <Card className="p-6">
            <span className={tile}><Database size={19} strokeWidth={1.9} /></span>
            <h2 className="text-[18px] font-semibold leading-6 text-ink">{t("about.data.title")}</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-2">{t("about.data.body")}</p>
          </Card>
          <Card className="p-6">
            <span className={tile}><ShieldCheck size={19} strokeWidth={1.9} /></span>
            <h2 className="text-[18px] font-semibold leading-6 text-ink">{t("about.privacy.title")}</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-2">{t("about.privacy.body")}</p>
          </Card>
          <Card className="p-6 sm:col-span-2">
            <span className={tile}><Sparkles size={19} strokeWidth={1.9} /></span>
            <h2 className="text-[18px] font-semibold leading-6 text-ink">{t("about.credits.title")}</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-2">{t("about.credits.body")}</p>
            {repo && (
              <a
                href={repo}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-brand underline decoration-brand/30 underline-offset-4 transition-colors hover:decoration-brand"
              >
                <ExternalLink size={17} strokeWidth={1.9} />
                {t("about.repo")}
              </a>
            )}
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
