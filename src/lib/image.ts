import type { RelCrop } from "@/lib/crop";
import { isBlurry, varianceOfLaplacian } from "@/lib/sharpness";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export class ImagePrepareError extends Error {
  readonly code: "unsupported" | "decode";

  constructor(code: "unsupported" | "decode") {
    super(code);
    this.code = code;
  }
}

export async function inspectImage(file: File): Promise<{
  previewUrl: string;
  width: number;
  height: number;
  blurry: boolean;
}> {
  if (file.type && !ALLOWED.has(file.type)) {
    throw new ImagePrepareError("unsupported");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImagePrepareError("decode");
  }

  const sampleWidth = Math.min(256, bitmap.width);
  const sampleHeight = Math.max(1, Math.round((bitmap.height / bitmap.width) * sampleWidth));
  const canvas = document.createElement("canvas");
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    bitmap.close();
    throw new ImagePrepareError("decode");
  }
  context.drawImage(bitmap, 0, 0, sampleWidth, sampleHeight);
  const pixels = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const gray = new Uint8ClampedArray(sampleWidth * sampleHeight);
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4;
    gray[index] =
      ((pixels[offset] ?? 0) * 0.299 +
        (pixels[offset + 1] ?? 0) * 0.587 +
        (pixels[offset + 2] ?? 0) * 0.114) |
      0;
  }
  const blurry = isBlurry(varianceOfLaplacian(gray, sampleWidth, sampleHeight));
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return { previewUrl: URL.createObjectURL(file), ...size, blurry };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ImagePrepareError("decode"));
    reader.readAsDataURL(blob);
  });
}

export async function encodeImage(
  file: File,
  crop: RelCrop,
): Promise<{ base64: string; mediaType: "image/jpeg" | "image/webp"; dataUrl: string }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImagePrepareError("decode");
  }

  const sx = crop.x * bitmap.width;
  const sy = crop.y * bitmap.height;
  const sw = Math.max(1, crop.w * bitmap.width);
  const sh = Math.max(1, crop.h * bitmap.height);
  let edge = 1536;
  let quality = 0.85;
  let encoded: { base64: string; mediaType: "image/jpeg" | "image/webp"; dataUrl: string } | null =
    null;

  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const scale = Math.min(1, edge / Math.max(sw, sh));
      const width = Math.max(1, Math.round(sw * scale));
      const height = Math.max(1, Math.round(sh * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new ImagePrepareError("decode");
      context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height);

      let blob = await canvasToBlob(canvas, "image/webp", quality);
      let mediaType: "image/jpeg" | "image/webp" = "image/webp";
      if (!blob) {
        blob = await canvasToBlob(canvas, "image/jpeg", quality);
        mediaType = "image/jpeg";
      }
      if (!blob) throw new ImagePrepareError("decode");
      const dataUrl = await blobToDataUrl(blob);
      const base64 = dataUrl.split(",")[1] ?? "";
      encoded = { base64, mediaType, dataUrl };
      if (base64.length <= 3_200_000) break;
      quality = Math.max(0.55, quality - 0.15);
      edge = Math.round(edge * 0.8);
    }
  } finally {
    bitmap.close();
  }

  if (!encoded) throw new ImagePrepareError("decode");
  return encoded;
}
