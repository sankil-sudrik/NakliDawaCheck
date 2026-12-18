"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function QrModules({ x, y, size, seed }: { x: number; y: number; size: number; seed: string }) {
  const N = 11;
  const cell = size / N;
  const rects = useMemo(() => {
    const rnd = seeded(seed);
    const out: { cx: number; cy: number }[] = [];
    const inFinder = (r: number, c: number) =>
      (r < 4 && c < 4) || (r < 4 && c >= N - 4) || (r >= N - 4 && c < 4);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!inFinder(r, c) && rnd() > 0.5) out.push({ cx: c, cy: r });
    return out;
  }, [seed]);
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={x + fx * cell} y={y + fy * cell} width={cell * 3.4} height={cell * 3.4} fill="#0e1726" />
      <rect x={x + fx * cell + cell * 0.6} y={y + fy * cell + cell * 0.6} width={cell * 2.2} height={cell * 2.2} fill="#fff" />
      <rect x={x + fx * cell + cell * 1.1} y={y + fy * cell + cell * 1.1} width={cell * 1.2} height={cell * 1.2} fill="#0e1726" />
    </g>
  );
  return (
    <g>
      <rect x={x - 3} y={y - 3} width={size + 6} height={size + 6} rx={4} fill="#fff" />
      {rects.map((m, i) => (
        <rect key={i} x={x + m.cx * cell} y={y + m.cy * cell} width={cell} height={cell} fill="#0e1726" />
      ))}
      {finder(0, 0)}
      {finder(N - 3.4, 0)}
      {finder(0, N - 3.4)}
    </g>
  );
}

interface StripArtProps {
  className?: string;
  /** Sweeps a teal scan line across the strip. */
  scan?: boolean;
  batch?: string;
  exp?: string;
  qr?: boolean;
  title?: string;
}

/** Hand-drawn SVG blister strip: used on the landing page, sample cards and the processing screen. */
export function StripArt({ className, scan = false, batch = "DPC2411", exp = "10/2027", qr = true, title }: StripArtProps) {
  const reduce = useReducedMotion();
  const cols = [0, 1, 2, 3, 4];
  const rows = [74, 132];
  return (
    <svg
      viewBox="0 0 360 200"
      className={cn("h-auto w-full", className)}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id="ndc-foil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f6f8" />
          <stop offset="0.5" stopColor="#dfe4e9" />
          <stop offset="1" stopColor="#eef1f4" />
        </linearGradient>
      </defs>
      <rect x="10" y="18" width="340" height="164" rx="22" fill="url(#ndc-foil)" stroke="#b7c0c9" strokeWidth="1.5" />
      {rows.map((cy) =>
        cols.map((i) => {
          const cx = 142 + i * 41;
          return (
            <g key={`${cy}-${i}`}>
              <rect x={cx - 16} y={cy - 24} width={32} height={48} rx={16} fill="#d3dae1" stroke="#a9b4bf" strokeWidth="1" />
              <rect x={cx - 9} y={cy - 17} width={18} height={34} rx={9} fill="#ffffff" opacity="0.92" />
              <rect x={cx - 9} y={cy - 2} width={18} height={2} fill="#cbd3da" />
            </g>
          );
        }),
      )}
      {qr && <QrModules x={28} y={34} size={58} seed={batch} />}
      <g fontFamily="var(--font-jetbrains), ui-monospace, monospace" fontSize="9.5" fill="#4a5568">
        <text x="26" y="124">B.No.</text>
        <text x="26" y="137" fontWeight="600" fill="#0e1726">{batch}</text>
        <text x="26" y="156">EXP.</text>
        <text x="26" y="169" fontWeight="600" fill="#0e1726">{exp}</text>
      </g>
      {scan && !reduce && (
        <motion.rect
          y="14"
          width="5"
          height="172"
          rx="2.5"
          fill="#0f5e57"
          opacity="0.75"
          initial={{ x: 14 }}
          animate={{ x: [14, 336, 14] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          style={{ filter: "drop-shadow(0 0 6px rgba(15,94,87,.8))" }}
        />
      )}
    </svg>
  );
}

/** Small brand mark: teal tile with a mini strip. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0f5e57" />
      <rect x="9" y="19" width="46" height="26" rx="5" fill="#e4e8ec" stroke="#b7c0c9" />
      <rect x="13" y="23" width="10" height="10" rx="1.5" fill="#0e1726" />
      <rect x="15.5" y="25.5" width="5" height="5" fill="#fff" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={28 + i * 9} y="22" width="6" height="8" rx="3" fill="#cfd6dd" />
          <rect x={28 + i * 9} y="33" width="6" height="8" rx="3" fill="#cfd6dd" />
        </g>
      ))}
      <rect x="13" y="37" width="10" height="2" fill="#4a5568" />
      <rect x="40" y="13" width="2.5" height="38" rx="1.2" fill="#e8a33d" />
    </svg>
  );
}

/** Wrapper that gently floats its child (disabled for reduced motion). */
export function Float({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduce ? undefined : { y: [0, -10, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}
