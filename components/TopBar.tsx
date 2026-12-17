"use client";

import { Camera, History } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LangToggle } from "@/components/LangToggle";
import { LogoMark } from "@/components/StripArt";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function TopBar({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const pathname = usePathname() ?? "/";
  const links = [
    { href: "/alerts", label: t("footer.alerts") },
    { href: "/about", label: t("footer.about") },
  ];
  const iconBtn =
    "flex h-11 w-11 items-center justify-center rounded-full border border-line/80 bg-surface/75 text-ink-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur transition-[color,background-color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-surface hover:text-brand";

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-bg/75 backdrop-blur-xl">
      <div className={cn("mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3", compact ? "px-5" : "px-5 sm:px-8")}>
        <Link href="/" className="group flex min-h-12 shrink-0 items-center gap-2.5" aria-label={t("nav.home")}>
          <span className="shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-2 group-hover:scale-105">
            <LogoMark size={compact ? 34 : 36} />
          </span>
          <span className={cn("whitespace-nowrap font-display leading-none tracking-[-0.01em] text-ink", compact ? "text-[20px]" : "text-[22px]")}>{t("app.name")}</span>
        </Link>

        <div className={cn("flex shrink-0 items-center", compact ? "gap-1.5" : "gap-2")}>
          <nav className={cn("items-center gap-1", compact ? "hidden" : "hidden md:flex")}>
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors duration-300",
                    active ? "bg-brand-soft text-brand" : "text-ink-2 hover:bg-surface-2/70 hover:text-ink",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          {!compact && <span aria-hidden="true" className="mx-0.5 hidden h-6 w-px bg-line md:block" />}
          <LangToggle />
          <Link
            href="/history"
            aria-label={t("nav.history")}
            className={cn(iconBtn, pathname === "/history" && "border-brand/25 bg-brand-soft text-brand")}
          >
            <History size={20} strokeWidth={1.75} />
          </Link>
          {!compact && pathname !== "/check" && (
            <Link
              href="/check"
              className="hidden h-11 items-center gap-1.5 rounded-full bg-gradient-to-b from-brand-3 to-brand px-4 text-[14px] font-semibold text-brand-ink shadow-[0_8px_20px_-8px_rgba(14,90,82,0.7),inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-300 hover:-translate-y-0.5 hover:brightness-110 lg:inline-flex"
            >
              <Camera size={16} strokeWidth={1.9} />
              {t("landing.cta")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
