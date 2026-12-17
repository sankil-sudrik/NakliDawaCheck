// QR / barcode decoding in the browser (ZXing). Imported lazily so it never runs on the server.
export interface ScannedCode {
  raw: string;
  format: string;
}

export async function loadZxing() {
  const [browser, lib] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const { BarcodeFormat, DecodeHintType } = lib;
  const hints = new Map<import("@zxing/library").DecodeHintType, unknown>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.QR_CODE,
    BarcodeFormat.DATA_MATRIX,
    BarcodeFormat.EAN_13,
    BarcodeFormat.CODE_128,
    BarcodeFormat.UPC_A,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return { BrowserMultiFormatReader: browser.BrowserMultiFormatReader, BarcodeFormat, hints };
}

/** Looks for a code inside a still photo. Returns null if none is found. */
export async function decodeImageBlob(blob: Blob): Promise<ScannedCode | null> {
  const url = URL.createObjectURL(blob);
  try {
    const { BrowserMultiFormatReader, BarcodeFormat, hints } = await loadZxing();
    const reader = new BrowserMultiFormatReader(hints);
    const result = await reader.decodeFromImageUrl(url);
    return { raw: result.getText(), format: BarcodeFormat[result.getBarcodeFormat()] };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
