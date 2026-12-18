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

  const corner = "absolute h-8 w-8 border-white";
  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-ink shadow-card">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label={t("check.title")}
          className={cn("h-full w-full object-cover", state !== "ready" && "opacity-0")}
        />
        {state === "starting" && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-white/80">
            <Camera size={20} strokeWidth={1.75} />
            <span className="text-[15px]">{t("check.cameraStarting")}</span>
          </div>
        )}
        {state === "off" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center text-white">
            <CameraOff size={32} strokeWidth={1.5} />
            <p className="text-[15px] leading-6">{t("check.cameraOff")}</p>
          </div>
        )}
        {state === "ready" && (
          <>
            <div className="pointer-events-none absolute inset-[6%]">
              <span className={cn(corner, "left-0 top-0 rounded-tl-xl border-l-[3px] border-t-[3px]")} />
              <span className={cn(corner, "right-0 top-0 rounded-tr-xl border-r-[3px] border-t-[3px]")} />
              <span className={cn(corner, "bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]")} />
              <span className={cn(corner, "bottom-0 right-0 rounded-br-xl border-b-[3px] border-r-[3px]")} />
            </div>
            <div className="ndc-scan-line pointer-events-none" aria-hidden="true" />
            {torchOk && (
              <button
                type="button"
                onClick={toggleTorch}
                aria-label={t("check.torch")}
                aria-pressed={torchOn}
                className={cn(
                  "absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full backdrop-blur",
                  torchOn ? "bg-accent text-ink" : "bg-ink/50 text-white",
                )}
              >
                <Flashlight size={22} strokeWidth={1.75} />
              </button>
            )}
          </>
        )}
        <AnimatePresence>
          {qrFound && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-green px-3.5 py-2 text-[14px] font-semibold text-white shadow-card"
            >
              <Check size={16} strokeWidth={2.25} />
              {t("check.qrFound")}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col items-center gap-3">
        {state === "ready" && (
          <button
            type="button"
            onClick={shutter}
            aria-label={t("check.shutter")}
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] border-brand bg-surface shadow-card transition-transform active:scale-95"
          >
            <span className="h-[58px] w-[58px] rounded-full bg-brand" />
          </button>
        )}
        <Button variant={state === "off" ? "primary" : "secondary"} size="sm" onClick={() => fileRef.current?.click()}>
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
