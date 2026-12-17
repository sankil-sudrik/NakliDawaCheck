"use client";

import { motion, useReducedMotion } from "motion/react";
import { useI18n, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangToggle() {
  const { lang, setLang, t } = useI18n();
  const reduce = useReducedMotion();
  const opts: { id: Lang; label: string; aria: string }[] = [
    { id: "en", label: "EN", aria: "English" },
    { id: "hi", label: "हिं", aria: "हिन्दी" },
  ];
  return (
    <div role="radiogroup" aria-label={t("nav.language")} className="relative flex rounded-full border border-line/80 bg-surface/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={lang === o.id}
          aria-label={o.aria}
          onClick={() => setLang(o.id)}
          className={cn(
            "relative h-9 min-w-11 rounded-full px-3 text-[13px] font-semibold transition-colors duration-300",
            lang === o.id ? "text-brand-ink" : "text-ink-2 hover:text-ink",
          )}
        >
          {lang === o.id && (
            <motion.span
              layoutId={reduce ? undefined : "ndc-lang-pill"}
              className="absolute inset-0 rounded-full bg-gradient-to-b from-brand-3 to-brand shadow-[0_3px_10px_-3px_rgba(14,90,82,0.7),inset_0_1px_0_rgba(255,255,255,0.2)]"
              transition={{ type: "spring", stiffness: 460, damping: 34 }}
            />
          )}
          <span className="relative z-10">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
