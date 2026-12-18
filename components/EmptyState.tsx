import type { ReactNode } from "react";

export function EmptyState({ icon, title, children }: { icon: ReactNode; title?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-2 text-ink-3">{icon}</div>
      {title && <p className="text-[18px] font-semibold text-ink">{title}</p>}
      {children && <div className="max-w-xs text-[15px] leading-6 text-ink-2">{children}</div>}
    </div>
  );
}
