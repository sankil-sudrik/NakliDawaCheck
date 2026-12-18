"use client";

import { useI18n, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangToggle() {
  const { lang, setLang, t } = useI18n();
  const opts: { id: Lang; label: string; aria: string }[] = [
    { id: "en", label: "EN", aria: "English" },
    { id: "hi", label: "हिं", aria: "हिन्दी" },
  ];
  return (
    <div role="radiogroup" aria-label={t("nav.language")} className="flex rounded-full border border-line bg-surface p-1">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={lang === o.id}
          aria-label={o.aria}
          onClick={() => setLang(o.id)}
          className={cn(
            "h-10 min-w-12 rounded-full px-3 text-sm font-semibold transition-colors",
            lang === o.id ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-surface-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
