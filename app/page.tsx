"use client";

import { BadgeCheck, Camera, Check, Scan, ShieldCheck, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { SampleSheet } from "@/components/SampleSheet";
import { StatRow } from "@/components/StatRow";
import { Float, StripArt } from "@/components/StripArt";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.65, ease: EASE } }),
};

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function LandingPage() {
  const { t } = useI18n();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [samples, setSamples] = useState(false);

  const steps = [
    { icon: Camera, title: t("landing.how1.title"), body: t("landing.how1.body") },
    { icon: Scan, title: t("landing.how2.title"), body: t("landing.how2.body") },
    { icon: ShieldCheck, title: t("landing.how3.title"), body: t("landing.how3.body") },
  ];

  return (
    <AppShell wide>
      <section className="relative grid items-center gap-10 pb-10 pt-6 md:grid-cols-[1.04fr_0.96fr] md:gap-8 md:pb-16 md:pt-14">
        <div
          aria-hidden="true"
          className="ndc-drift pointer-events-none absolute -right-16 top-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,rgba(231,162,58,0.24),transparent_62%)]"
        />
        <motion.div initial="hidden" animate="show" className="relative flex flex-col gap-6">
          <motion.div
            custom={0}
            variants={rise}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/70 bg-surface/70 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.13em] text-brand shadow-card backdrop-blur"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-2" />
            </span>
            {t("landing.eyebrow")}
          </motion.div>
          <motion.h1
            custom={1}
            variants={rise}
            className="ndc-text-gradient max-w-[13ch] font-display text-[46px] leading-[0.98] tracking-[-0.025em] md:text-[80px]"
          >
            {t("landing.h1")}
          </motion.h1>
          <motion.p custom={2} variants={rise} className="max-w-xl text-[17px] leading-8 text-ink-2 md:text-[18px]">
            {t("landing.sub")}
          </motion.p>
          <motion.div custom={3} variants={rise} className="flex flex-col gap-3 sm:flex-row">
            <Button asChild className="sm:min-w-56">
              <Link href="/check"><Camera size={20} strokeWidth={1.8} />{t("landing.cta")}</Link>
            </Button>
            <Button variant="secondary" onClick={() => setSamples(true)}>
              <Sparkles size={20} strokeWidth={1.8} />{t("landing.sample")}
            </Button>
          </motion.div>
          <motion.div custom={4} variants={rise}>
            <StatRow />
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
          className="relative mx-auto w-full max-w-[460px]"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-[44px] bg-[radial-gradient(circle_at_50%_40%,rgba(14,90,82,0.18),transparent_65%)]"
          />
          <Float className="relative">
            <div className="relative rounded-[34px] border border-white/80 bg-[linear-gradient(155deg,rgba(255,255,255,0.96),rgba(245,241,233,0.88))] p-4 shadow-lift backdrop-blur md:p-5">
              <div className="rounded-[24px] bg-white/70 p-2.5 ring-1 ring-line/60">
                <StripArt scan title={t("app.name")} />
              </div>
              <div className="flex items-center justify-between px-2 pb-1 pt-4">
                <span className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-3 to-brand-2 text-white shadow-glow">
                    <Scan size={14} strokeWidth={2} />
                  </span>
                  {t("landing.promise.1")}
                </span>
                <span className="hidden font-mono text-[11px] text-ink-3 sm:block">10s</span>
              </div>
            </div>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.5, ease: EASE }}
              className="ndc-glass absolute -right-3 top-7 hidden items-center gap-2 rounded-2xl px-3.5 py-2.5 shadow-card sm:flex"
            >
              <ShieldCheck size={18} strokeWidth={1.9} className="text-brand" />
              <span className="text-[13px] font-semibold text-ink">9</span>
              <span className="text-[12px] text-ink-2">{t("result.checks.title")}</span>
            </motion.div>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.5, ease: EASE }}
              className="ndc-glass absolute -left-3 bottom-16 hidden items-center gap-2 rounded-2xl px-3.5 py-2.5 shadow-card sm:flex"
            >
              <BadgeCheck size={18} strokeWidth={1.9} className="text-brand" />
              <span className="text-[12px] font-medium text-ink-2">{t("landing.how3.title")}</span>
            </motion.div>
          </Float>
        </motion.div>
      </section>

      <section className="relative py-10 md:py-16" aria-labelledby="how">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-[12px] font-medium tracking-[0.18em] text-brand">01</p>
            <h2 id="how" className="font-display text-[34px] leading-[1.05] text-ink md:text-[46px]">
              {t("landing.how.title")}
            </h2>
          </div>
          <span className="hidden h-px flex-1 bg-gradient-to-r from-line-2 via-line to-transparent sm:block" aria-hidden="true" />
        </Reveal>
        <ol className="grid gap-4 md:grid-cols-3 md:gap-5">
          {steps.map((s, i) => (
            <li key={i} className="h-full">
              <Reveal delay={i * 0.08} className="h-full">
                <Card className="group relative h-full overflow-hidden p-6 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-lift">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-brand via-brand-3 to-accent transition-transform duration-500 group-hover:scale-x-100"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 top-1 font-display text-[84px] leading-none text-ink/[0.05] transition-colors duration-500 group-hover:text-brand/10"
                  >
                    0{i + 1}
                  </span>
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-3 to-brand-2 text-white shadow-glow ring-1 ring-white/20">
                    <s.icon size={22} strokeWidth={1.8} />
                  </span>
                  <h3 className="relative mt-6 text-[19px] font-semibold tracking-[-0.01em] text-ink">{s.title}</h3>
                  <p className="relative mt-1.5 text-[15px] leading-7 text-ink-2">{s.body}</p>
                </Card>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="grid gap-8 py-10 md:grid-cols-[1.05fr_0.95fr] md:items-center md:gap-12 md:py-16"
        aria-labelledby="why"
      >
        <Reveal>
          <p className="mb-2 font-mono text-[12px] font-medium tracking-[0.18em] text-brand">02</p>
          <h2 id="why" className="mb-6 font-display text-[34px] leading-[1.05] text-ink md:text-[46px]">
            {t("landing.why.title")}
          </h2>
          <div className="flex flex-col gap-4 text-[16px] leading-8 text-ink-2">
            <p className="border-l-2 border-accent/80 pl-4 text-[17px] font-medium leading-8 text-ink">{t("landing.why.1")}</p>
            <p>{t("landing.why.2")}</p>
            <p>{t("landing.why.3")}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-2 via-brand to-[#12736a] p-7 text-white shadow-glow md:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(231,162,58,0.4),transparent_65%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-14 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.16),transparent_65%)]"
            />
            <div className="relative">
              <h2 className="flex items-center gap-2.5 font-display text-[28px] leading-tight text-white md:text-[32px]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                  <BadgeCheck size={21} strokeWidth={1.9} className="text-accent" />
                </span>
                {t("landing.promise.title")}
              </h2>
              <ul className="mt-7 flex flex-col gap-4">
                {["landing.promise.1", "landing.promise.2", "landing.promise.3"].map((k) => (
                  <li key={k} className="flex items-start gap-3 text-[15.5px] leading-7 text-white/85">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent ring-1 ring-white/20">
                      <Check size={13} strokeWidth={2.6} />
                    </span>
                    {t(k)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="pb-6 pt-6 md:pb-12 md:pt-10">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-br from-brand-2 via-brand to-[#146e65] px-6 py-12 text-center text-white shadow-glow md:px-14 md:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_50%_0%,rgba(231,162,58,0.22),transparent_60%)]"
            />
            <div className="relative">
              <p className="mb-3 font-mono text-[12px] font-medium tracking-[0.2em] text-white/65">03</p>
              <h2 className="mx-auto max-w-2xl font-display text-[32px] leading-[1.08] text-white md:text-[46px]">
                {t("app.tagline")}
              </h2>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Button
                  asChild
                  variant="secondary"
                  className="border-white/25 bg-white text-brand shadow-[0_14px_30px_-12px_rgba(0,0,0,0.45)] hover:border-white/40 hover:bg-white/90"
                >
                  <Link href="/check"><Camera size={20} strokeWidth={1.8} />{t("landing.cta")}</Link>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setSamples(true)}
                  className="border border-white/25 text-white hover:bg-white/10"
                >
                  <Sparkles size={20} strokeWidth={1.8} />{t("landing.sample")}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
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
