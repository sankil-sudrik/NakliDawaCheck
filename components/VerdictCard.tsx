"use client";

import { AlertTriangle, CheckCircle2, OctagonX } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Verdict } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STYLE: Record<
  Verdict,
  { bg: string; ring: string; text: string; icon: typeof CheckCircle2; iconColor: string; bar: string; glow: string }
> = {
  green: {
    bg: "from-[#e9f7ee] via-[#f4fbf6] to-[#ffffff]",
    ring: "border-green/25",
    text: "text-green-ink",
    icon: CheckCircle2,
    iconColor: "text-green",
    bar: "from-green via-[#3aa565] to-[#8fd3a8]",
    glow: "bg-[radial-gradient(circle_at_center,rgba(21,127,61,0.22),transparent_65%)]",
  },
  amber: {
    bg: "from-[#fdf2df] via-[#fffaf1] to-[#ffffff]",
    ring: "border-amber/30",
    text: "text-amber-ink",
    icon: AlertTriangle,
    iconColor: "text-amber",
    bar: "from-amber via-accent to-[#f3cf8c]",
    glow: "bg-[radial-gradient(circle_at_center,rgba(180,99,10,0.2),transparent_65%)]",
  },
  red: {
    bg: "from-[#fdeae7] via-[#fff6f4] to-[#ffffff]",
    ring: "border-red/30",
    text: "text-red",
    icon: OctagonX,
    iconColor: "text-red",
    bar: "from-red via-[#d9483c] to-[#f0a49c]",
    glow: "bg-[radial-gradient(circle_at_center,rgba(180,35,24,0.2),transparent_65%)]",
  },
};

export function VerdictCard({
  verdict,
  reason,
  sample,
  photoUrl,
}: {
  verdict: Verdict;
  reason: string;
  sample?: boolean;
  photoUrl?: string;
}) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const s = STYLE[verdict];
  const Icon = s.icon;
  return (
    <motion.section
      role="status"
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative overflow-hidden rounded-[32px] border-2 bg-gradient-to-br p-6 shadow-card md:p-7", s.bg, s.ring)}
    >
      <span aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", s.bar)} />
      <div aria-hidden="true" className={cn("pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full", s.glow)} />
      <Icon
        aria-hidden="true"
        size={260}
        strokeWidth={0.6}
        className={cn("pointer-events-none absolute -bottom-16 -right-12 opacity-[0.06]", s.iconColor)}
      />
      <div className="relative">
        <div className="mb-5 flex items-start justify-between gap-3">
          <motion.div
            initial={reduce ? false : { scale: 0.4, rotate: -12 }}
            animate={verdict === "red" && !reduce ? { scale: [1, 1.08, 1], rotate: 0 } : { scale: 1, rotate: 0 }}
            transition={
              verdict === "red" && !reduce
                ? { duration: 1.2, repeat: 1, ease: "easeInOut" }
                : { type: "spring", stiffness: 260, damping: 18 }
            }
            className={cn(
              "flex h-[72px] w-[72px] items-center justify-center rounded-[24px] bg-white/85 shadow-[0_14px_30px_-14px_rgba(11,18,32,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-black/5",
              s.iconColor,
              verdict === "red" && !reduce && "ndc-halo",
            )}
          >
            <Icon size={42} strokeWidth={1.75} />
          </motion.div>
          {sample && (
            <span className="rounded-full border border-ink/10 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-ink shadow-[0_2px_8px_rgba(11,18,32,0.06)] backdrop-blur">
              {t("common.sample")}
            </span>
          )}
        </div>
        <h1 className={cn("font-display text-[38px] leading-[1.1] md:text-[42px]", s.text)}>
          {t(`verdict.${verdict}.title`)}
        </h1>
        <p className="mt-3 text-[18px] font-medium leading-7 text-ink">{reason}</p>
        <p className="mt-2 text-[15px] leading-6 text-ink-2">{t(`verdict.${verdict}.sub`)}</p>
        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt=""
            className="mt-5 h-24 w-32 rounded-2xl border-2 border-white object-cover shadow-card ring-1 ring-ink/5"
          />
        )}
      </div>
    </motion.section>
  );
}
