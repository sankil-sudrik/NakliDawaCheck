"use client";

import type { IScannerControls } from "@zxing/browser";
import { AnimatePresence, motion } from "motion/react";
import { Camera, CameraOff, Check, Flashlight, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { loadZxing, type ScannedCode } from "@/lib/scan";
import { cn } from "@/lib/utils";

interface Props {
  onCapture: (blob: Blob) => void;
  onUpload: (file: File) => void;
  onCode: (code: ScannedCode) => void;
  qrFound: boolean;
}

type CamState = "starting" | "ready" | "off";

export function Viewfinder({ onCapture, onUpload, onCode, qrFound }: Props) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;
  const [state, setState] = useState<CamState>("starting");
  const [torchOn, setTorchOn] = useState(false);
  const [torchOk, setTorchOk] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let controls: IScannerControls | undefined;

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
        setState("off");
        return;
      }
      try {
        const { BrowserMultiFormatReader, BarcodeFormat, hints } = await loadZxing();
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 250 });
        const c = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
          videoRef.current,
          (result) => {
            if (result) {
              onCodeRef.current({ raw: result.getText(), format: BarcodeFormat[result.getBarcodeFormat()] });
            }
          },
        );
        if (cancelled) {
          c.stop();
          return;
        }
        controls = c;
        setState("ready");
        const stream = videoRef.current?.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setTorchOk(Boolean(caps?.torch));
      } catch {
        if (!cancelled) setState("off");
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, []);

  const toggleTorch = useCallback(async () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as unknown as MediaTrackConstraintSet] });
      setTorchOn(next);
    } catch {
      setTorchOk(false);
    }
  }, [torchOn]);

  const shutter = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    canvas.toBlob((b) => b && onCapture(b), "image/jpeg", 0.92);
  }, [onCapture]);

  const corner = "absolute h-9 w-9 border-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]";
  return (
    <div className="flex flex-col gap-5">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-ink shadow-[0_26px_60px_-22px_rgba(11,18,32,0.6)] ring-1 ring-ink/15">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label={t("check.title")}
          className={cn("h-full w-full object-cover transition-opacity duration-500", state !== "ready" && "opacity-0")}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_95%_at_50%_12%,transparent_52%,rgba(4,9,17,0.6)_100%)]"
        />
        {state === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(120%_110%_at_50%_0%,#1a2a3a_0%,#0b1220_70%)] text-white/85">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <Camera size={22} strokeWidth={1.75} />
            </span>
            <span className="flex items-center gap-2 text-[15px]">
              <span className="flex gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              </span>
              {t("check.cameraStarting")}
            </span>
          </div>
        )}
        {state === "off" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(120%_110%_at_50%_0%,#1a2a3a_0%,#0b1220_70%)] px-8 text-center text-white">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <CameraOff size={28} strokeWidth={1.5} />
            </span>
            <p className="max-w-[260px] text-[15px] leading-6 text-white/85">{t("check.cameraOff")}</p>
          </div>
        )}
        {state === "ready" && (
          <>
            <div className="pointer-events-none absolute inset-[6%]">
              <span className={cn(corner, "left-0 top-0 rounded-tl-2xl border-l-[3px] border-t-[3px]")} />
              <span className={cn(corner, "right-0 top-0 rounded-tr-2xl border-r-[3px] border-t-[3px]")} />
              <span className={cn(corner, "bottom-0 left-0 rounded-bl-2xl border-b-[3px] border-l-[3px]")} />
              <span className={cn(corner, "bottom-0 right-0 rounded-br-2xl border-b-[3px] border-r-[3px]")} />
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/45" />
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-9 -translate-x-1/2 -translate-y-1/2 bg-white/40" />
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-9 w-px -translate-x-1/2 -translate-y-1/2 bg-white/40" />
            </div>
            <div className="ndc-scan-line pointer-events-none" aria-hidden="true" />
            {torchOk && (
              <button
                type="button"
                onClick={toggleTorch}
                aria-label={t("check.torch")}
                aria-pressed={torchOn}
                className={cn(
                  "absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,color,transform] duration-300 active:scale-95",
                  torchOn
                    ? "border-accent/70 bg-accent text-ink shadow-[0_0_20px_rgba(231,162,58,0.5)]"
                    : "border-white/20 bg-ink/40 text-white hover:bg-ink/60",
                )}
              >
                <Flashlight size={20} strokeWidth={1.75} />
              </button>
            )}
          </>
        )}
        <AnimatePresence>
          {qrFound && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-green px-3.5 py-2 text-[14px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(21,127,61,0.8)]"
            >
              <Check size={16} strokeWidth={2.5} />
              {t("check.qrFound")}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col items-center gap-4">
        {state === "ready" && (
          <button
            type="button"
            onClick={shutter}
            aria-label={t("check.shutter")}
            className="group relative flex h-[86px] w-[86px] items-center justify-center rounded-full bg-gradient-to-br from-brand-3 via-brand to-accent p-[3px] shadow-glow transition-transform duration-300 active:scale-95"
          >
            <span className="flex h-full w-full items-center justify-center rounded-full bg-bg/95">
              <span className="h-[58px] w-[58px] rounded-full bg-gradient-to-br from-brand-3 to-brand shadow-[inset_0_2px_6px_rgba(255,255,255,0.28),0_6px_14px_-4px_rgba(14,90,82,0.7)] transition-transform duration-300 group-hover:scale-105" />
            </span>
          </button>
        )}
        <Button variant={state === "off" ? "primary" : "secondary"} size="sm" onClick={() => fileRef.current?.click()} className="w-full max-w-xs">
          <Upload size={18} strokeWidth={1.75} />
          {t("check.upload")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onUpload(f);
          }}
        />
      </div>
    </div>
  );
}
