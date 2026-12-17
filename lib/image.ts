// Client-side image helpers. Re-encoding through a canvas also strips EXIF/GPS metadata.
export const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;

interface Drawable {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function toDrawable(blob: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
    } catch {
      /* fall back to <img> */
    }
  }
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
}

function canvasToBlob(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", quality),
  );
}

async function render(d: Drawable, maxEdge: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxEdge / Math.max(d.width, d.height));
  const w = Math.max(1, Math.round(d.width * scale));
  const h = Math.max(1, Math.round(d.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(d.source, 0, 0, w, h);
  return canvasToBlob(canvas, quality);
}

/** Longest edge <= maxEdge, JPEG, and under the upload limit (retries smaller if needed). */
export async function resizeToJpeg(blob: Blob, maxEdge = 1600, quality = 0.85): Promise<Blob> {
  const d = await toDrawable(blob);
  try {
    let edge = maxEdge;
    let q = quality;
    for (let i = 0; i < 4; i++) {
      const out = await render(d, edge, q);
      if (out.size <= MAX_UPLOAD_BYTES) return out;
      edge = Math.round(edge * 0.8);
      q = Math.max(0.6, q - 0.08);
    }
    throw new Error("image too large");
  } finally {
    d.release();
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error("read failed"));
    r.readAsDataURL(blob);
  });
}

/** Base64 without the data: prefix, as the API expects. */
export async function blobToBase64(blob: Blob): Promise<string> {
  const url = await blobToDataUrl(blob);
  return url.slice(url.indexOf(",") + 1);
}

/** Small data URL for history thumbnails and the report photo. */
export async function makeDataUrl(blob: Blob, maxEdge: number, quality: number): Promise<string> {
  const d = await toDrawable(blob);
  try {
    return await blobToDataUrl(await render(d, maxEdge, quality));
  } finally {
    d.release();
  }
}
