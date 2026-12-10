export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";

export function decodeBase64(value: string): Uint8Array {
  const payload = value.includes(",") ? (value.split(",").pop() ?? "") : value;
  const buffer = Buffer.from(payload, "base64");
  if (buffer.byteLength === 0) {
    throw new Error("empty");
  }
  return new Uint8Array(buffer);
}

export function sniffImage(bytes: Uint8Array): ImageMediaType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function seedFromBytes(bytes: Uint8Array): number {
  return (bytes[0] ?? 0) + (bytes[1] ?? 0) * 17 + (bytes[2] ?? 0) * 31;
}
