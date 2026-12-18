"use client";

import { useI18n } from "@/lib/i18n";

/** Inline SVG architecture diagram, so it works offline and in both languages. */
export function ArchitectureDiagram() {
  const { t } = useI18n();
  const box = (x: number, y: number, w: number, key: string, tint: string) => (
    <g>
      <rect x={x} y={y} width={w} height={64} rx={14} fill={tint} stroke="#cfd6dd" />
      <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize="13" fontWeight="600" fill="#0e1726">{t(key)}</text>
      <text x={x + w / 2} y={y + 47} textAnchor="middle" fontSize="10.5" fill="#4a5568">{t(`${key}.sub`)}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f5e57" strokeWidth="1.75" markerEnd="url(#ndc-arrow)" />
  );
  const rail = (pts: string) => (
    <polyline points={pts} fill="none" stroke="#0f5e57" strokeWidth="1.75" markerEnd="url(#ndc-arrow)" />
  );
  return (
    <svg viewBox="0 0 360 354" className="h-auto w-full" role="img" aria-label={t("about.arch.title")}>
      <defs>
        <marker id="ndc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#0f5e57" />
        </marker>
      </defs>
      {box(95, 6, 170, "arch.phone", "#dcefec")}
      {arrow(180, 70, 180, 100)}
      {box(60, 102, 240, "arch.amplify", "#fcefd9")}
      {arrow(120, 166, 95, 200)}
      {arrow(240, 166, 265, 200)}
      {box(14, 202, 162, "arch.textract", "#ffffff")}
      {box(184, 202, 162, "arch.bedrock", "#ffffff")}
      {rail("60,134 6,134 6,314 12,314")}
      {rail("300,134 354,134 354,314 348,314")}
      {box(14, 282, 162, "arch.dynamo", "#ffffff")}
      {box(184, 282, 162, "arch.s3", "#ffffff")}
    </svg>
  );
}
