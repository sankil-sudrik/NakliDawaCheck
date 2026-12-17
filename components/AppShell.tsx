"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Disclaimer } from "@/components/Disclaimer";
import { LogoMark } from "@/components/StripArt";
import { TopBar } from "@/components/TopBar";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Phone-first column. On a laptop the column sits in a rounded "phone" frame;
 * `wide` (the landing page) uses a full-width layout instead.
 */
export function AppShell({ children, wide = false, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  const { t } = useI18n();
  const pathname = usePathname() ?? "/";
  const repo = process.env.NEXT_PUBLIC_REPO_URL;

  const backdrop = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="ndc-grid-overlay absolute inset-0 opacity-60" />
      <div className="ndc-drift absolute -left-48 top-[-12%] h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle_at_center,rgba(14,90,82,0.16),transparent_64%)]" />
      <div className="ndc-drift absolute -right-56 top-[22%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle_at_center,rgba(231,162,58,0.16),transparent_64%)] [animation-delay:-7s]" />
    </div>
  );

  const footer = (
    <footer className="relative z-10 mt-6 border-t border-line/70">
      <div className="mx-auto w-full max-w-6xl px-5 pt-8">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <Link href="/" className="flex items-center gap-2 text-ink transition-opacity duration-300 hover:opacity-75">
            <LogoMark size={28} />
            <span className="font-display text-[19px] leading-none">{t("app.name")}</span>
          </Link>
          <nav className="flex flex-wrap items-center justify-center gap-x-6 text-[15px]">
            <Link href="/alerts" className="flex min-h-11 items-center text-ink-2 transition-colors duration-300 hover:text-brand">{t("footer.alerts")}</Link>
            <Link href="/about" className="flex min-h-11 items-center text-ink-2 transition-colors duration-300 hover:text-brand">{t("footer.about")}</Link>
            {repo && (
              <a href={repo} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-ink-2 transition-colors duration-300 hover:text-brand">
                {t("footer.github")}
              </a>
            )}
          </nav>
          <p className="text-xs text-ink-3">{t("footer.built")}</p>
        </div>
        <Disclaimer />
      </div>
    </footer>
  );

  const page = (
    <div key={pathname} className="ndc-page-enter">
      {children}
    </div>
  );

  if (wide) {
    return (
      <div className="relative z-10 flex min-h-dvh flex-col">
        {backdrop}
        <TopBar />
        <main id="main" className={cn("relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8", className)}>{page}</main>
        {footer}
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-dvh md:py-8">
      {backdrop}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg md:min-h-[840px] md:overflow-clip md:rounded-[40px] md:border md:border-white/70 md:shadow-[0_44px_90px_-32px_rgba(11,18,32,0.42),0_0_0_1px_rgba(11,18,32,0.05),inset_0_1px_0_rgba(255,255,255,0.9)]">
        <TopBar compact />
        <main id="main" className={cn("relative z-10 flex-1 px-5 pb-6 pt-6", className)}>{page}</main>
        {footer}
      </div>
    </div>
  );
}
