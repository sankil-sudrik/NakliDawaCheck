"use client";

import { BadgeCheck, Camera, ShieldCheck, Sparkles, Scan } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { SampleSheet } from "@/components/SampleSheet";
import { StatRow } from "@/components/StatRow";
import { Float, StripArt } from "@/components/StripArt";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const } }),
};

export default function LandingPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [samples, setSamples] = useState(false);

  const steps = [
    { icon: Camera, title: t("landing.how1.title"), body: t("landing.how1.body") },
    { icon: Scan, title: t("landing.how2.title"), body: t("landing.how2.body") },
    { icon: ShieldCheck, title: t("landing.how3.title"), body: t("landing.how3.body") },
  ];

  return (
    <AppShell wide>
      <section className="grid items-center gap-8 py-8 md:grid-cols-2 md:gap-12 md:py-16">
        <div className="flex flex-col gap-5">
          <motion.p custom={0} variants={rise} initial="hidden" animate="show" className="text-[13px] font-semibold uppercase tracking-wide text-brand">
            {t("landing.eyebrow")}
          </motion.p>
          <motion.h1 custom={1} variants={rise} initial="hidden" animate="show" className="font-display text-[44px] leading-[1.05] text-ink md:text-[64px]">
            {t("landing.h1")}
          </motion.h1>
          <motion.p custom={2} variants={rise} initial="hidden" animate="show" className="max-w-lg text-[17px] leading-7 text-ink-2">
            {t("landing.sub")}
          </motion.p>
          <motion.div custom={3} variants={rise} initial="hidden" animate="show" className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="default" className="sm:min-w-56">
              <Link href="/check"><Camera size={20} strokeWidth={1.75} />{t("landing.cta")}</Link>
            </Button>
            <Button variant="secondary" onClick={() => setSamples(true)}>
              <Sparkles size={20} strokeWidth={1.75} />{t("landing.sample")}
            </Button>
          </motion.div>
          <motion.div custom={4} variants={rise} initial="hidden" animate="show">
            <StatRow />
          </motion.div>
        </div>
        <Float className="mx-auto w-full max-w-md">
          <div className="rounded-[28px] border border-line bg-surface p-5 shadow-card">
            <StripArt scan title={t("app.name")} />
          </div>
        </Float>
      </section>

      <section className="py-8" aria-labelledby="how">
        <h2 id="how" className="mb-5 font-display text-[32px] leading-9 text-ink">{t("landing.how.title")}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={i}>
              <Card className="h-full p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <s.icon size={22} strokeWidth={1.75} />
                  </span>
                  <span className="font-mono text-sm text-ink-3">0{i + 1}</span>
                </div>
                <h3 className="text-[18px] font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-[15px] leading-6 text-ink-2">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-6 py-8 md:grid-cols-2" aria-labelledby="why">
        <div>
          <h2 id="why" className="mb-4 font-display text-[32px] leading-9 text-ink">{t("landing.why.title")}</h2>
          <div className="flex flex-col gap-3 text-[16px] leading-7 text-ink-2">
            <p>{t("landing.why.1")}</p>
            <p>{t("landing.why.2")}</p>
            <p>{t("landing.why.3")}</p>
          </div>
        </div>
        <Card className="self-start p-6">
          <h2 className="mb-3 flex items-center gap-2 text-[20px] font-semibold text-ink">
            <BadgeCheck size={20} strokeWidth={1.75} className="text-brand" />
            {t("landing.promise.title")}
          </h2>
          <ul className="flex flex-col gap-3 text-[16px] leading-6 text-ink-2">
            {["landing.promise.1", "landing.promise.2", "landing.promise.3"].map((k) => (
              <li key={k} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {t(k)}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <SampleSheet
        open={samples}
        onOpenChange={setSamples}
        onPick={(id) => {
          setSamples(false);
          router.push(`/check?sample=${id}`);
        }}
      />
    </AppShell>
  );
}
