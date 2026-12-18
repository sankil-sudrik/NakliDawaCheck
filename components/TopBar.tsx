"use client";

import Link from "next/link";
import { LogoMark } from "@/components/StripArt";
import { useI18n } from "@/lib/i18n";

export function TopBar() {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="flex min-h-12 items-center gap-2.5" aria-label={t("nav.home")}>
          <LogoMark size={34} />
          <span className="font-display text-[22px] leading-none text-ink">{t("app.name")}</span>
        </Link>
      </div>
    </header>
  );
}
