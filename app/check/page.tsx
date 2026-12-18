"use client";

import { AlertTriangle, ArrowLeft, Check, ImagePlus, RotateCcw, ScanLine, Sparkles } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ProcessingSheet } from "@/components/ProcessingSheet";
import { SampleSheet } from "@/components/SampleSheet";
import { Viewfinder } from "@/components/Viewfinder";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CheckResponse } from "@/lib/engine/types";
import { getSample, runSample, type SampleId } from "@/lib/engine/samples";
import { useI18n } from "@/lib/i18n";
import { blobToBase64, makeDataUrl, resizeToJpeg } from "@/lib/image";
import { decodeImageBlob, type ScannedCode } from "@/lib/scan";
import { newId, saveResult } from "@/lib/session";

type Phase = "capture" | "preview" | "processing" | "error";
type ErrorKind = "ocr" | "tooLarge" | "network";

interface Photo {
  blob: Blob;
  url: string;
}

function CheckFlow() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const sampleParam = params.get("sample");

  const [phase, setPhase] = useState<Phase>("capture");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [code, setCode] = useState<ScannedCode | null>(null);
  const [secondTried, setSecondTried] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [response, setResponse] = useState<CheckResponse | null>(null);
  const [done, setDone] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind>("network");
  const [samples, setSamples] = useState(false);
  const [sampleMode, setSampleMode] = useState<SampleId | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const secondRef = useRef<HTMLInputElement>(null);
  const sampleStarted = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => () => {
    abortRef.current?.abort();
    clearTimers();
  }, []);

  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo.url);
    };
  }, [photo]);

  const onCode = useCallback((c: ScannedCode) => setCode((prev) => prev ?? c), []);

  const handlePhoto = useCallback(
    async (original: Blob) => {
      setPreparing(true);
      try {
        const resized = await resizeToJpeg(original);
        // Try the original (higher resolution) first for QR decoding, then the resized copy.
        const found = code ?? (await decodeImageBlob(original)) ?? (await decodeImageBlob(resized));
        if (found) setCode(found);
        setPhoto({ blob: resized, url: URL.createObjectURL(resized) });
        setSecondTried(false);
        setPhase("preview");
      } catch {
        toast.error(t("check.photoError"));
      } finally {
        setPreparing(false);
      }
    },
    [code, t],
  );

  const handleSecond = useCallback(
    async (file: File) => {
      setPreparing(true);
      try {
        const found = (await decodeImageBlob(file)) ?? (await decodeImageBlob(await resizeToJpeg(file)));
        if (found) setCode(found);
        setSecondTried(true);
      } catch {
        toast.error(t("check.photoError"));
      } finally {
        setPreparing(false);
      }
    },
    [t],
  );

  const retake = () => {
    setPhoto(null);
    setCode(null);
    setSecondTried(false);
    setPhase("capture");
  };

  const finish = useCallback(
    async (res: CheckResponse, opts: { sample?: SampleId; image?: Blob }) => {
      const id = newId();
      let thumb: string | undefined;
      let reportImage: string | undefined;
      if (opts.image) {
        try {
          thumb = await makeDataUrl(opts.image, 160, 0.7);
          reportImage = await makeDataUrl(opts.image, 1000, 0.7);
        } catch {
          /* optional */
        }
      }
      saveResult({
        id,
        createdAt: new Date().toISOString(),
        lang,
        sample: Boolean(opts.sample),
        sampleId: opts.sample,
        response: res,
        thumb,
        reportImage,
      });
      router.push(`/result/${id}`);
    },
    [lang, router],
  );

  const start = useCallback(async () => {
    if (!photo) return;
    setPhase("processing");
    setDone(false);
    setResponse(null);
    setSampleMode(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const image = await blobToBase64(photo.blob);
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, code: code ? { raw: code.raw, format: code.format } : null, lang }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const c = body?.error?.code as string | undefined;
        setErrorKind(c === "OCR_FAILED" ? "ocr" : res.status === 413 || c === "TOO_LARGE" ? "tooLarge" : "network");
        setPhase("error");
        return;
      }
      setResponse((await res.json()) as CheckResponse);
      setDone(true);
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setErrorKind("network");
      setPhase("error");
    }
  }, [photo, code, lang]);

  const startSample = useCallback((id: SampleId) => {
    const fixture = getSample(id);
    if (!fixture) return;
    clearTimers();
    setSampleMode(id);
    setPhoto(null);
    setPhase("processing");
    setDone(false);
    setResponse(runSample(fixture));
    // Four steps at 600 ms each, then the result.
    timers.current.push(setTimeout(() => setDone(true), 3 * 600));
  }, []);

  // /check?sample=S1 starts that sample once.
  useEffect(() => {
    if (sampleParam && sampleStarted.current !== sampleParam) {
      sampleStarted.current = sampleParam;
      startSample(sampleParam as SampleId);
    }
  }, [sampleParam, startSample]);

  const onFinished = useCallback(() => {
    if (!response) return;
    void finish(response, sampleMode ? { sample: sampleMode } : { image: photo?.blob });
  }, [response, finish, sampleMode, photo]);

  const cancel = () => {
    abortRef.current?.abort();
    clearTimers();
    setDone(false);
    setResponse(null);
    if (sampleMode) {
      setSampleMode(null);
      router.replace("/check");
      setPhase("capture");
    } else {
      setPhase(photo ? "preview" : "capture");
    }
  };

  return (
    <AppShell>
      {phase === "capture" && (
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="font-display text-[34px] leading-10 text-ink">{t("check.title")}</h1>
            <p className="mt-1 text-[16px] leading-6 text-ink-2">{t("check.sub")}</p>
          </div>
          <Viewfinder onCapture={handlePhoto} onUpload={handlePhoto} onCode={onCode} qrFound={Boolean(code)} />
          {preparing && <p role="status" className="text-center text-[15px] text-ink-2">{t("check.preparing")}</p>}
          <Card className="p-4">
            <p className="mb-2 text-[14px] font-semibold text-ink">{t("check.tips")}</p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-[14px] text-ink-2">
              {["check.tip.light", "check.tip.glare", "check.tip.steady", "check.tip.frame"].map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <Check size={14} strokeWidth={2.25} className="shrink-0 text-green" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </Card>
          <Button variant="ghost" size="sm" onClick={() => setSamples(true)} className="self-center">
            <Sparkles size={18} strokeWidth={1.75} />
            {t("check.sampleOpen")}
          </Button>
        </div>
      )}

      {phase === "preview" && photo && (
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-[34px] leading-10 text-ink">{t("check.preview.title")}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" className="w-full rounded-[24px] border border-line object-cover shadow-card" />
          <div
            role="status"
            className={
              code
                ? "flex items-center gap-2 rounded-input bg-green-soft px-4 py-3 text-[15px] font-medium text-green-ink"
                : "flex items-center gap-2 rounded-input bg-surface-2 px-4 py-3 text-[15px] text-ink-2"
            }
          >
            {code ? <Check size={18} strokeWidth={2.25} /> : <ScanLine size={18} strokeWidth={1.75} />}
            {code ? (secondTried ? t("check.preview.secondFound") : t("check.preview.qr")) : secondTried ? t("check.preview.secondNone") : t("check.preview.noQr")}
          </div>
          {!code && (
            <>
              <Button variant="secondary" size="sm" disabled={preparing} onClick={() => secondRef.current?.click()}>
                <ImagePlus size={18} strokeWidth={1.75} />
                {preparing ? t("check.preparing") : t("check.preview.second")}
              </Button>
              <input
                ref={secondRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void handleSecond(f);
                }}
              />
            </>
          )}
          <Button onClick={start} disabled={preparing}>{t("check.preview.go")}</Button>
          <Button variant="ghost" size="sm" onClick={retake}>
            <RotateCcw size={18} strokeWidth={1.75} />
            {t("check.preview.retake")}
          </Button>
        </div>
      )}

      {phase === "error" && (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-soft text-amber">
            <AlertTriangle size={30} strokeWidth={1.75} />
          </span>
          <p className="text-[20px] font-semibold text-ink">
            {errorKind === "ocr" ? t("err.ocr") : errorKind === "tooLarge" ? t("err.tooLarge") : t("err.network")}
          </p>
          {errorKind === "ocr" && <p className="max-w-xs text-[15px] leading-6 text-ink-2">{t("err.ocr.tips")}</p>}
          <div className="mt-2 flex w-full flex-col gap-3">
            {errorKind === "network" && photo && <Button onClick={start}>{t("common.retry")}</Button>}
            <Button variant={errorKind === "network" && photo ? "secondary" : "primary"} onClick={retake}>
              <ArrowLeft size={18} strokeWidth={1.75} />
              {t("check.preview.retake")}
            </Button>
          </div>
        </div>
      )}

      <ProcessingSheet
        open={phase === "processing"}
        imageUrl={photo?.url}
        done={done}
        stepMs={sampleMode ? 600 : 1200}
        onFinished={onFinished}
        onCancel={cancel}
      />

      <SampleSheet
        open={samples}
        onOpenChange={setSamples}
        onPick={(id) => {
          setSamples(false);
          startSample(id);
        }}
      />
    </AppShell>
  );
}

export default function CheckPage() {
  return (
    <Suspense fallback={null}>
      <CheckFlow />
    </Suspense>
  );
}
