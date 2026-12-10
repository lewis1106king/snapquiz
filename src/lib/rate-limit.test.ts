import { describe, expect, it } from "vitest";
import { allowRequest } from "@/lib/rate-limit";
import { sniffImage } from "@/lib/bytes";
import { varianceOfLaplacian } from "@/lib/sharpness";
import { clampCrop, moveCrop } from "@/lib/crop";

describe("allowRequest", () => {
  it("같은 키는 1분에 5번까지만 허용해요", () => {
    const bucket = new Map<string, number[]>();
    for (let index = 0; index < 5; index += 1) {
      expect(allowRequest(bucket, "1.1.1.1", 1_000 + index)).toBe(true);
    }
    expect(allowRequest(bucket, "1.1.1.1", 2_000)).toBe(false);
    expect(allowRequest(bucket, "1.1.1.1", 62_000)).toBe(true);
  });
});

describe("sniffImage", () => {
  it("PNG 시그니처를 알아봐요", () => {
    const bytes = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      ),
    );
    expect(sniffImage(bytes)).toBe("image/png");
    expect(sniffImage(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    expect(sniffImage(Uint8Array.from([1, 2, 3]))).toBeNull();
  });
});

describe("sharpness", () => {
  it("밋밋한 면보다 윤곽이 있는 면의 점수가 높아요", () => {
    const flat = new Uint8Array(32 * 32).fill(40);
    const edges = new Uint8Array(32 * 32);
    for (let index = 0; index < edges.length; index += 1) {
      edges[index] = index % 2 === 0 ? 0 : 255;
    }
    expect(varianceOfLaplacian(edges, 32, 32)).toBeGreaterThan(varianceOfLaplacian(flat, 32, 32));
  });
});

describe("crop", () => {
  it("화면 밖과 너무 작은 영역으로 나가지 않아요", () => {
    expect(clampCrop({ x: -0.2, y: 0.9, w: 0.05, h: 2 })).toEqual({
      x: 0,
      y: 0,
      w: 0.18,
      h: 1,
    });
    const moved = moveCrop({ x: 0.2, y: 0.2, w: 0.4, h: 0.4 }, "se", 0.1, 0.1);
    expect(moved.w).toBeCloseTo(0.5);
    expect(moved.h).toBeCloseTo(0.5);
  });
});
