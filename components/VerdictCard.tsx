"use client";

import { AlertTriangle, CheckCircle2, OctagonX } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Verdict } from "@/lib/engine/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STYLE: Record<Verdict, { bg: string; ring: string; text: string; icon: typeof CheckCircle2; iconColor: string }> = {
  green: { bg: "bg-green-soft", ring: "border-green/40", text: "text-green-ink", icon: CheckCircle2, iconColor: "text-green" },
  amber: { bg: "bg-amber-soft", ring: "border-amber/40", text: "text-amber-ink", icon: AlertTriangle, iconColor: "text-amber" },
  red: { bg: "bg-red-soft", ring: "border-red/40", text: "text-red", icon: OctagonX, iconColor: "text-red" },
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
      transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn("relative overflow-hidden rounded-[28px] border-2 p-6", s.bg, s.ring)}
    >
      {sample && (
        <span className="absolute right-4 top-4 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white">
          {t("common.sample")}
        </span>
      )}
      <motion.div
        initial={reduce ? false : { scale: 0.4, rotate: -12 }}
        animate={verdict === "red" && !reduce ? { scale: [1, 1.08, 1], rotate: 0 } : { scale: 1, rotate: 0 }}
        transition={verdict === "red" && !reduce ? { duration: 1.2, repeat: 1, ease: "easeInOut" } : { type: "spring", stiffness: 260, damping: 18 }}
        className={cn("mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/70", s.iconColor)}
      >
        <Icon size={40} strokeWidth={1.75} />
      </motion.div>
      <h1 className={cn("font-display text-[36px] leading-[1.1]", s.text)}>{t(`verdict.${verdict}.title`)}</h1>
      <p className="mt-3 text-[18px] font-medium leading-7 text-ink">{reason}</p>
      <p className="mt-2 text-[15px] leading-6 text-ink-2">{t(`verdict.${verdict}.sub`)}</p>
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="mt-4 h-20 w-28 rounded-input border border-white/60 object-cover" />
      )}
    </motion.section>
  );
}
