export type RateBucket = Map<string, number[]>;

export function allowRequest(
  bucket: RateBucket,
  key: string,
  now: number,
  limit = 5,
  windowMs = 60_000,
): boolean {
  const recent = (bucket.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    bucket.set(key, recent);
    return false;
  }
  recent.push(now);
  bucket.set(key, recent);
  return true;
}
