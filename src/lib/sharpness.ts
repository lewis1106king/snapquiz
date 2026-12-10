/** 값이 낮으면 흐린 사진으로 본다. 글자 윤곽이 있는 노트는 보통 이보다 훨씬 높다. */
export const BLUR_THRESHOLD = 80;

export function varianceOfLaplacian(
  gray: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): number {
  if (width < 3 || height < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const value =
        gray[index - width]! +
        gray[index - 1]! +
        gray[index + 1]! +
        gray[index + width]! -
        4 * gray[index]!;
      sum += value;
      sumSq += value * value;
      count += 1;
    }
  }
  if (count === 0) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

export function isBlurry(score: number): boolean {
  return score < BLUR_THRESHOLD;
}
