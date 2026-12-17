import type { ReactNode } from "react";

export function EmptyState({ icon, title, children }: { icon: ReactNode; title?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line-2/80 bg-surface/50 px-6 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-surface-2 to-surface-3 text-ink-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ring-1 ring-line/70">
        {icon}
      </div>
      {title && <p className="text-[18px] font-semibold text-ink">{title}</p>}
      {children && <div className="max-w-xs text-[15px] leading-6 text-ink-2">{children}</div>}
    </div>
  );
}
