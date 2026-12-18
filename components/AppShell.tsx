"use client";

import type { ReactNode } from "react";
import { Disclaimer } from "@/components/Disclaimer";
import { TopBar } from "@/components/TopBar";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Phone-first column. On a laptop the column sits in a rounded "phone" frame;
 * `wide` (the landing page) uses a full-width layout instead.
 */
export function AppShell({ children, wide = false, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  const { t } = useI18n();
  const repo = process.env.NEXT_PUBLIC_REPO_URL;
  const footer = (
    <footer className="relative z-10 border-t border-line/70">
      {repo && (
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 pt-3 text-[15px]">
          <a href={repo} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center text-ink-2 hover:text-brand">
            {t("footer.github")}
          </a>
        </nav>
      )}
      <p className="px-4 text-center text-xs text-ink-3">{t("footer.built")}</p>
      <Disclaimer />
    </footer>
  );

  if (wide) {
    return (
      <div className="relative z-10 flex min-h-dvh flex-col">
        <TopBar />
        <main id="main" className={cn("mx-auto w-full max-w-6xl flex-1 px-4", className)}>{children}</main>
        {footer}
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-dvh md:bg-[#ebe7dd] md:py-8">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg md:min-h-[820px] md:overflow-clip md:rounded-[36px] md:border md:border-line md:shadow-card">
        <TopBar />
        <main id="main" className={cn("flex-1 px-4 pb-6 pt-5", className)}>{children}</main>
        {footer}
      </div>
    </div>
  );
}
