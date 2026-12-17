"use client";

import { useI18n } from "@/lib/i18n";

/** Inline SVG architecture diagram, so it works offline and in both languages. */
export function ArchitectureDiagram() {
  const { t } = useI18n();
  const box = (x: number, y: number, w: number, key: string, tint: string) => (
    <g>
      <rect x={x} y={y} width={w} height={66} rx={16} fill={tint} stroke="#d2c9ba" strokeWidth="1" />
      <rect x={x + 1} y={y + 1} width={w - 2} height={30} rx={15} fill="#ffffff" opacity="0.55" />
      <text x={x + w / 2} y={y + 29} textAnchor="middle" fontSize="13" fontWeight="600" fill="#0b1220">{t(key)}</text>
      <text x={x + w / 2} y={y + 48} textAnchor="middle" fontSize="10.5" fill="#445066">{t(`${key}.sub`)}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0e5a52" strokeWidth="1.75" markerEnd="url(#ndc-arrow)" />
  );
  const rail = (pts: string) => (
    <polyline points={pts} fill="none" stroke="#17786e" strokeWidth="1.75" className="ndc-flow" markerEnd="url(#ndc-arrow)" />
  );
  return (
    <svg viewBox="0 0 360 354" className="h-auto w-full" role="img" aria-label={t("about.arch.title")}>
      <defs>
        <marker id="ndc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#0e5a52" />
        </marker>
      </defs>
      {box(95, 6, 170, "arch.phone", "#dcefec")}
      {arrow(180, 72, 180, 100)}
      {box(60, 102, 240, "arch.amplify", "#fbefd9")}
      {arrow(120, 168, 95, 200)}
      {arrow(240, 168, 265, 200)}
      {box(14, 202, 162, "arch.textract", "#ffffff")}
      {box(184, 202, 162, "arch.bedrock", "#ffffff")}
      {rail("60,135 6,135 6,315 12,315")}
      {rail("300,135 354,135 354,315 348,315")}
      {box(14, 282, 162, "arch.dynamo", "#ffffff")}
      {box(184, 282, 162, "arch.s3", "#ffffff")}
    </svg>
  );
}
