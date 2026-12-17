"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useMemo, type ReactNode } from "react";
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
      <rect x={x + fx * cell} y={y + fy * cell} width={cell * 3.4} height={cell * 3.4} rx={1.2} fill="#0b1220" />
      <rect x={x + fx * cell + cell * 0.6} y={y + fy * cell + cell * 0.6} width={cell * 2.2} height={cell * 2.2} rx={0.8} fill="#fff" />
      <rect x={x + fx * cell + cell * 1.1} y={y + fy * cell + cell * 1.1} width={cell * 1.2} height={cell * 1.2} rx={0.6} fill="#0b1220" />
    </g>
  );
  return (
    <g>
      <rect x={x - 4} y={y - 4} width={size + 8} height={size + 8} rx={7} fill="#fff" />
      <rect x={x - 4} y={y - 4} width={size + 8} height={size + 8} rx={7} fill="none" stroke="#d2c9ba" strokeWidth="0.8" />
      {rects.map((m, i) => (
        <rect
          key={i}
          x={x + m.cx * cell + 0.4}
          y={y + m.cy * cell + 0.4}
          width={cell - 0.8}
          height={cell - 0.8}
          rx={1}
          fill="#0b1220"
        />
      ))}
      {finder(0, 0)}
      {finder(N - 3.4, 0)}
      {finder(0, N - 3.4)}
    </g>
  );
}

interface StripArtProps {
  className?: string;
  /** Sweeps a teal scan beam across the strip. */
  scan?: boolean;
  batch?: string;
  exp?: string;
  qr?: boolean;
  title?: string;
}

/** Hand-drawn SVG blister strip: used on the landing page, sample cards and the processing screen. */
export function StripArt({ className, scan = false, batch = "DPC2411", exp = "10/2027", qr = true, title }: StripArtProps) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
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
        <linearGradient id={`foil-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.34" stopColor="#eef2f5" />
          <stop offset="0.62" stopColor="#dfe5ea" />
          <stop offset="1" stopColor="#f6f8fa" />
        </linearGradient>
        <linearGradient id={`pill-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e5ebef" />
          <stop offset="1" stopColor="#c8d2da" />
        </linearGradient>
        <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#17786e" stopOpacity="0" />
          <stop offset="0.5" stopColor="#17786e" stopOpacity="0.9" />
          <stop offset="1" stopColor="#e7a23a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="10" y="18" width="340" height="164" rx="24" fill={`url(#foil-${uid})`} stroke="#c3ccd4" strokeWidth="1.5" />
      <rect x="12" y="20" width="336" height="160" rx="22" fill="none" stroke="#ffffff" strokeOpacity="0.75" />
      {rows.map((cy) =>
        cols.map((i) => {
          const cx = 142 + i * 41;
          return (
            <g key={`${cy}-${i}`}>
              <rect x={cx - 16} y={cy - 24} width={32} height={48} rx={16} fill={`url(#pill-${uid})`} stroke="#a9b4bf" strokeWidth="1" />
              <rect x={cx - 9} y={cy - 17} width={18} height={34} rx={9} fill="#ffffff" opacity="0.95" />
              <rect x={cx - 9} y={cy - 2} width={18} height={2} fill="#d3dae1" />
            </g>
          );
        }),
      )}
      {qr && <QrModules x={28} y={36} size={56} seed={batch} />}
      <g fontFamily="var(--font-jetbrains), ui-monospace, monospace" fontSize="9.5" fill="#5c6778">
        <text x="26" y="116">B.No.</text>
        <text x="26" y="129" fontWeight="600" fill="#0b1220">{batch}</text>
        <text x="26" y="148">EXP.</text>
        <text x="26" y="161" fontWeight="600" fill="#0b1220">{exp}</text>
      </g>
      <rect x="335" y="38" width="4" height="124" rx="2" fill="#e7a23a" opacity="0.9" />
      {scan && !reduce && (
        <motion.rect
          y="22"
          width="26"
          height="156"
          rx="13"
          fill={`url(#beam-${uid})`}
          opacity="0.85"
          initial={{ x: 16 }}
          animate={{ x: [16, 316, 16] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
          style={{ filter: "drop-shadow(0 0 8px rgba(23,120,110,.55))" }}
        />
      )}
    </svg>
  );
}

/** Small brand mark: teal tile with a mini strip. */
export function LogoMark({ size = 36 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`logo-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#17786e" />
          <stop offset="0.55" stopColor="#0e5a52" />
          <stop offset="1" stopColor="#0a423d" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#logo-${uid})`} />
      <rect x="1" y="1" width="62" height="62" rx="17" fill="none" stroke="#ffffff" strokeOpacity="0.18" />
      <rect x="9" y="19" width="46" height="26" rx="6" fill="#eef2f5" stroke="#b7c0c9" />
      <rect x="13" y="23" width="10" height="10" rx="2" fill="#0b1220" />
      <rect x="15.5" y="25.5" width="5" height="5" rx="0.8" fill="#fff" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={28 + i * 9} y="22" width="6" height="8" rx="3" fill="#cfd6dd" />
          <rect x={28 + i * 9} y="33" width="6" height="8" rx="3" fill="#cfd6dd" />
        </g>
      ))}
      <rect x="13" y="37" width="10" height="2" rx="1" fill="#4a5568" />
      <rect x="40" y="13" width="2.5" height="38" rx="1.2" fill="#e7a23a" />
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
