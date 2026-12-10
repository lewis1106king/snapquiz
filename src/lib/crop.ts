export type RelCrop = { x: number; y: number; w: number; h: number };

export type CropHandle = "move" | "nw" | "ne" | "sw" | "se";

export const DEFAULT_CROP: RelCrop = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };

export function clampCrop(crop: RelCrop, min = 0.18): RelCrop {
  const w = Math.min(1, Math.max(min, crop.w));
  const h = Math.min(1, Math.max(min, crop.h));
  const x = Math.min(Math.max(0, crop.x), 1 - w);
  const y = Math.min(Math.max(0, crop.y), 1 - h);
  return { x, y, w, h };
}

export function moveCrop(start: RelCrop, handle: CropHandle, dx: number, dy: number): RelCrop {
  if (handle === "move") {
    return clampCrop({ ...start, x: start.x + dx, y: start.y + dy });
  }
  if (handle === "nw") {
    return clampCrop({
      x: start.x + dx,
      y: start.y + dy,
      w: start.w - dx,
      h: start.h - dy,
    });
  }
  if (handle === "ne") {
    return clampCrop({
      x: start.x,
      y: start.y + dy,
      w: start.w + dx,
      h: start.h - dy,
    });
  }
  if (handle === "sw") {
    return clampCrop({
      x: start.x + dx,
      y: start.y,
      w: start.w - dx,
      h: start.h + dy,
    });
  }
  return clampCrop({
    x: start.x,
    y: start.y,
    w: start.w + dx,
    h: start.h + dy,
  });
}
